// 管理商圈(只有站長)：清單、新增、改名、移動中心、調範圍、刪除(ZONE_SPEC 3.6)。
// 調整時用一整個畫面：上面(電腦在右邊)地圖，下面名稱與範圍，一邊拉一邊看圈到幾個。
import { deleteRow, insertRow, updateRow } from './data-more';
import { between, formatDistance, type LatLng } from './geo';
import { showDraft } from './map';
import { closeSheets, confirmSheet, openSheet, toast } from './sheet';
import { daysOf, isLodging, render, rowsOf, spotById, spotsOf, state, trip, trips, zoneById, zonesHere, zonesOfCountry, type ZoneDraft } from './store';
import type { Spot, Zone } from './types';
import { $, actions, empty, esc, icon } from './ui';
import type { Frame } from './view-spots';
import { mixText } from './view-zone';
import { MAX_RADIUS, MIN_RADIUS, spotPoint, zoneBook, zonePoint } from './zone';
import { offlineBlocked, runWrite } from './write';

const DRAFT = 'draft'; // 試算時代表正在調整的這一區

// ---- 清單 ----

actions.zones = () => {
  const country = state.data.countries.find((c) => String(c.id) === String(trip()?.country_id));
  if (!state.identity.isAdmin) return;
  openSheet({
    live: true,
    view: () => {
      const book = zonesHere();
      const zones = [...zonesOfCountry(country?.id)].sort((a, b) => book.spots(b.id).length - book.spots(a.id).length);
      return {
        title: country ? `${country.name}的商圈` : '商圈',
        body: !country
          ? empty('circle-dashed', '這趟還沒選國家', '先到行程設定選國家，才能新增商圈。')
          : zones
              .map((z) => {
                const spots = book.spots(z.id);
                return `<div class="ta-line"><button type="button" data-a="zone" data-v="${esc(z.id)}"><span class="ta-nm">${esc(z.name)}</span><small>${spots.length ? `${spots.length} 個，${mixText(spots) || '其他'}` : '這趟沒有景點在裡面'}・${formatDistance(z.radius_m)}</small></button><span class="ta-acts"><button type="button" data-a="zone-edit" data-v="${esc(z.id)}" aria-label="調整 ${esc(z.name)}">${icon('pencil')}</button></span></div>`;
              })
              .join('') || empty('circle-dashed', '還沒有商圈', '選一個中心點和範圍，裡面的景點會自動歸進來。'),
        footer: country ? `<button type="button" class="ta-main" data-a="zone-new">${icon('plus')}新的商圈</button>` : undefined,
      };
    },
  });
};

// ---- 調整 ----

let draftKey = 0; // 每次打開都重建表單、重設地圖視野

function startDraft(draft: ZoneDraft) {
  closeSheets();
  draftKey++;
  if (state.tab !== 'plan') state.zoneFrom = state.tab;
  state.tab = 'plan';
  state.picking = false;
  state.draft = draft;
  render();
}

actions['zone-new'] = () => {
  const countryId = trip()?.country_id;
  if (!state.identity.isAdmin || !countryId || offlineBlocked()) return;
  startDraft({ id: null, countryId: String(countryId), name: '', at: null, radius: 800, dirty: false });
};
actions['zone-edit'] = (id) => {
  const zone = zoneById(id);
  if (!state.identity.isAdmin || !zone || offlineBlocked()) return;
  startDraft({ id, countryId: String(zone.country_id), name: zone.name, at: zonePoint(zone), radius: zone.radius_m, dirty: false });
};

function endDraft() {
  state.draft = null;
  if (!state.zoneId) {
    state.tab = state.zoneFrom;
    state.zoneFrom = 'plan';
  }
  render();
}

// 返回鍵與左上角箭頭共用
export function leaveDraft() {
  if (!state.draft?.dirty) return endDraft();
  confirmSheet({ title: '放棄剛才的調整？', message: '還沒有儲存，離開就不會保留。', confirm: '放棄', cancel: '繼續調整', run: endDraft });
}
actions['draft-close'] = leaveDraft;

const candidates = () => spotsOf(state.tripId).filter((s) => spotPoint(s) && !isLodging(s) && !s.is_private);

// 存下去之後會歸在這一區的景點；重疊的地方，離別區中心比較近的算別區
function preview(d: ZoneDraft): { mine: Spot[]; others: number } {
  if (!d.at) return { mine: [], others: 0 };
  const zone: Zone = { id: d.id ?? DRAFT, country_id: d.countryId, name: d.name, ...d.at, radius_m: d.radius };
  const spots = candidates();
  const mine = zoneBook(spots, [...zonesOfCountry(d.countryId).filter((z) => String(z.id) !== d.id), zone], () => false).spots(zone.id);
  const inside = spots.filter((s) => between(spotPoint(s)!, d.at!) <= d.radius).length;
  return { mine, others: inside - mine.length };
}

export function renderDraft(frame: Frame, d: ZoneDraft) {
  frame.view.dataset.mode = 'draft';
  frame.view.dataset.map = 'on';
  frame.float.innerHTML = '';
  // 表單只在打開時建立一次，之後只更新數字與地圖，打字和拖滑桿才不會被打斷
  if (frame.panel.querySelector<HTMLElement>('[data-draft]')?.dataset.draft !== String(draftKey)) build(frame, d);
  update(d);
}

function build(frame: Frame, d: ZoneDraft) {
  frame.bar.innerHTML = `<div class="ta-zbar"><button type="button" class="ta-bk" data-a="draft-close" aria-label="返回">${icon('arrow-left')}</button><div><h2>${d.id ? '調整商圈' : '新的商圈'}</h2><p>點地圖決定中心，再拉範圍</p></div></div>`;
  frame.mapui.innerHTML = `<div class="ta-mapbtns"><button type="button" data-a="fit" aria-label="顯示整區">${icon('focus-centered')}</button><button type="button" data-a="zoom-in" aria-label="放大">${icon('plus')}</button><button type="button" data-a="zoom-out" aria-label="縮小">${icon('minus')}</button></div>`;
  const spots = candidates().sort((a, b) => a.name.localeCompare(b.name, 'zh-Hant'));
  frame.panel.innerHTML = `<div class="ta-pad" data-draft="${draftKey}">
<label class="ta-fld"><span>名稱（必填）</span><input id="ta-z-name" maxlength="40" value="${esc(d.name)}" placeholder="例如 谷根千" autocomplete="off"></label>
<label class="ta-fld"><span>範圍 <b data-role="radius"></b></span><input type="range" id="ta-z-radius" min="${MIN_RADIUS}" max="${Math.max(MAX_RADIUS, d.radius)}" step="100" value="${d.radius}"></label>
<p class="ta-hint ta-flat" role="status" data-role="count"></p>
<label class="ta-fld"><span>中心改用存過的景點</span><select id="ta-z-center"><option value="">在地圖上點，或從這裡選</option>${spots.map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('')}</select></label>
<div class="ta-go">${d.id ? `<button type="button" class="ta-ghost" data-a="zone-delete" data-v="${esc(d.id)}">${icon('trash')}刪除</button>` : ''}<button type="button" class="ta-main" data-a="zone-save">${d.id ? '儲存' : '建立'}</button></div></div>`;
  frame.panel.scrollTop = 0;
  const change = (selector: string, event: string, apply: (value: string, draft: ZoneDraft) => void) =>
    $<HTMLInputElement>(selector, frame.panel)!.addEventListener(event, (e) => {
      const draft = state.draft;
      if (!draft) return;
      draft.dirty = true;
      apply((e.target as HTMLInputElement).value, draft);
      update(draft);
    });
  change('#ta-z-name', 'input', (value, draft) => (draft.name = value));
  change('#ta-z-radius', 'input', (value, draft) => (draft.radius = Number(value)));
  change('#ta-z-center', 'change', (value, draft) => (draft.at = spotPoint(spotById(value)) ?? draft.at));
}

function update(d: ZoneDraft) {
  const { mine, others } = preview(d);
  const root = $('[data-draft]');
  if (root) {
    $('[data-role="radius"]', root)!.textContent = formatDistance(d.radius);
    const names = mine.slice(0, 4).map((s) => s.name).join('、');
    $('[data-role="count"]', root)!.textContent = !d.at
      ? '先點地圖，或選一個存過的景點當中心。'
      : `圈到 ${mine.length} 個${mine.length ? `：${names}${mine.length > 4 ? '…' : ''}` : ''}${others ? `。另外 ${others} 個離別的商圈比較近，歸在那邊` : ''}`;
  }
  const inside = new Set(mine.map((s) => String(s.id)));
  showDraft(
    candidates().map((s) => ({ ...spotPoint(s)!, id: `z${s.id}`, name: s.name, label: '', dot: true, color: inside.has(String(s.id)) ? '#B8412A' : '#A89B8A' })),
    d.at && { ...d.at, radius: d.radius },
    `draft:${draftKey}`
  );
}

// 地圖上點了一處，或點了某個景點的圓點
export function moveCenter(at: LatLng) {
  const d = state.draft;
  if (!d) return;
  d.at = at;
  d.dirty = true;
  const select = $<HTMLSelectElement>('#ta-z-center');
  if (select) select.value = '';
  update(d);
}

actions['zone-save'] = (_value, el) => {
  const d = state.draft;
  if (!d) return;
  const root = $('[data-draft]')!;
  root.querySelectorAll('.ta-err').forEach((n) => n.remove());
  const name = d.name.trim();
  const taken = zonesOfCountry(d.countryId).some((z) => z.name === name && String(z.id) !== d.id);
  if (!name || taken) {
    const input = $('#ta-z-name', root)!;
    input.closest('.ta-fld')!.insertAdjacentHTML('beforeend', `<small class="ta-err" role="alert">${taken ? '這個國家已經有同名的商圈' : '請輸入名稱'}</small>`);
    return input.focus();
  }
  if (!d.at) return toast('先點地圖決定中心');
  const fields = { name, lat: d.at.lat, lng: d.at.lng, radius_m: d.radius };
  void runWrite('儲存商圈', async () => {
    if (d.id) Object.assign(zoneById(d.id)!, await updateRow<Zone>('zones', d.id, fields));
    else state.data.zones.push(await insertRow<Zone>('zones', { ...fields, country_id: d.countryId }));
  }, el).then((ok) => {
    if (!ok || state.draft !== d) return;
    endDraft();
    toast(d.id ? '商圈改好了' : `建立了${name}`);
  });
};

// 排了這一區的行程與天數，刪除前要寫清楚
function usedIn(zoneId: string): string {
  return trips()
    .flatMap((t) => {
      const days = daysOf(t.id).filter((d) => rowsOf(d.id).some((x) => String(x.zone_id) === zoneId)).map((d) => d.day_number);
      return days.length ? [`「${t.name}」第 ${days.join('、')} 天`] : [];
    })
    .join('、');
}

actions['zone-delete'] = (id) => {
  const zone = zoneById(id);
  if (!zone || offlineBlocked()) return;
  const used = usedIn(id);
  confirmSheet({
    title: `刪除商圈「${zone.name}」？`,
    message: `景點都會留著，只是不再歸在這一區。${used ? `${used}排了這一區，會一起移出，記下的時間也會消失。` : '沒有任何一天排了這一區。'}朋友的行程排了這一區也會移出，你看不到有沒有。刪掉就找不回來了。`,
    confirm: '刪除商圈',
    run: () =>
      void runWrite('刪除商圈', async () => {
        await deleteRow('zones', id);
        state.data.zones = state.data.zones.filter((z) => String(z.id) !== id);
        state.data.daySpots = state.data.daySpots.filter((x) => String(x.zone_id) !== id);
        state.zoneId = null;
      }).then((ok) => {
        if (!ok) return;
        endDraft();
        toast('刪除了一個商圈');
      }),
  });
};
