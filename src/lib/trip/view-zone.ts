// 商圈頁：這一區存過的景點，必去在最上面(ZONE_SPEC 3.3)。蓋在行程分頁上，網址帶 zone=<id>。
import { formatDistance } from './geo';
import { FIRST, metersTo, nearestFirst, placement } from './here';
import { hereNow, showFirst, startHere } from './here-mode';
import { canMarkHere, canSeen, hostPill, isMust, showMustButton } from './mark-actions';
import { showZone } from './map';
import { directionsUrl } from './maps-url';
import { othersWhoWant } from './marks';
import { formatStay } from './plan';
import { closeSheets, hideToast } from './sheet';
import { setDone } from './stop-actions';
import { canEdit, colorOf, daysOf, emojiOf, kindName, render, rowsOf, state, statusOf, subtypeOf, todayOf, typeOf, zoneById, zonesHere } from './store';
import type { DaySpot, Spot, TripDay, Zone } from './types';
import { $, actions, chip, empty, esc, externalLink, icon, mustStar } from './ui';
import type { Frame } from './view-spots';
import { renderDraft } from './zone-manage';
import { MOODS, moodOf, spotPoint, zonePoint, type Mood } from './zone';

const NO_FOOD = '還沒存吃飯的地方';

const mood = (s: Spot) => moodOf(typeOf(s)?.name ?? '', subtypeOf(s)?.name ?? '');
const inMood = (spots: Spot[], key: Mood) => (key === 'all' ? spots : spots.filter((s) => mood(s) === key));
export const lacksFood = (spots: Spot[]) => (spots.length && !inMood(spots, 'eat').length ? NO_FOOD : '');
// 「吃飯 5、逛街 3」
export const mixText = (spots: Spot[]) =>
  MOODS.slice(1).map(([key, label]) => [label, inMood(spots, key).length] as const).filter(([, n]) => n).map(([label, n]) => `${label} ${n}`).join('、');

// 時間軸上商圈那一列的說明
export function zoneFacts(spots: Spot[]) {
  const must = spots.filter(isMust);
  const visited = spots.filter((s) => statusOf(s) === 'visited').length;
  const lacks = lacksFood(spots);
  return {
    counts: `<span>${spots.length} 個口袋名單</span>${visited ? `<span>去過 ${visited}</span>` : ''}`,
    must: must.length
      ? `<span class="ta-no2 ta-wrap2">${mustStar}${must.slice(0, 3).map((s) => esc(s.name)).join('、')}</span>`
      : spots.length && canMarkHere()
        ? '<span class="ta-no2">你還沒挑必去</span>'
        : '',
    lacks: lacks ? `<span class="ta-pill">${lacks}</span>` : '',
  };
}

// 這趟排在哪一天。先看目前這天，再看今天、其他天
interface Row {
  day: TripDay;
  row: DaySpot;
}
function findRow(zoneId: string): Row | null {
  const found = daysOf(state.tripId).flatMap((day) => rowsOf(day.id).filter((x) => String(x.zone_id) === zoneId).map((row) => ({ day, row })));
  const on = (n: number) => found.find((f) => f.day.day_number === n);
  return on(state.day) ?? on(todayOf(state.tripId)) ?? found[0] ?? null;
}

// 有商圈頁(或正在調整商圈)要畫時回傳 true
export function renderZonePage(frame: Frame): boolean {
  if (state.draft) {
    renderDraft(frame, state.draft);
    return true;
  }
  const zone = zoneById(state.zoneId);
  if (!zone) {
    state.zoneId = null;
    return false;
  }
  const id = String(zone.id);
  const all = zonesHere().spots(id);
  const list = inMood(all, state.mood);
  frame.view.dataset.mode = state.planMap ? 'open' : 'fold';
  frame.view.dataset.map = 'on';
  frame.float.innerHTML = '';

  const on = findRow(id);
  const when = on
    ? [`第 ${on.day.day_number} 天${on.row.arrival_time ? ` ${String(on.row.arrival_time).slice(0, 5)}` : ''}`, on.row.stay_minutes && `停 ${formatStay(on.row.stay_minutes)}`].filter(Boolean).join('，')
    : '還沒排進行程';
  const scroll = $('.ta-chips', frame.bar)?.scrollLeft ?? 0;
  frame.bar.innerHTML = `<div class="ta-zbar"><button type="button" class="ta-bk" data-a="zone-close" aria-label="返回">${icon('arrow-left')}</button><div><h2>${esc(zone.name)}</h2><p>${when}</p></div><button type="button" class="ta-hereb" data-a="here" aria-pressed="${!!hereNow()}">${icon('current-location')}我在這裡</button></div>
<div class="ta-chips" role="group" aria-label="現在想做什麼">${MOODS.map(([key, label, name]) => chip(`${icon(name)}${label} <small>${inMood(all, key).length}</small>`, 'mood', key, state.mood === key)).join('')}</div>`;
  $('.ta-chips', frame.bar)!.scrollLeft = scroll;

  frame.panel.innerHTML = panelHtml(zone, all, list, on);

  showZone(
    list.flatMap((s) => {
      const at = spotPoint(s);
      const must = isMust(s);
      return at ? [{ ...at, id: String(s.id), name: s.name, emoji: must ? '⭐' : emojiOf(s), color: must ? '#B8412A' : colorOf(s), alone: must, active: String(s.id) === state.currentId }] : [];
    }),
    { ...zonePoint(zone), radius: zone.radius_m },
    `zone:${id}:${zone.lat},${zone.lng},${zone.radius_m}`
  );
  frame.mapui.innerHTML = `<div class="ta-mapbtns">
<button type="button" data-a="fit" aria-label="顯示整區">${icon('focus-centered')}</button>
<button type="button" class="ta-z" data-a="locate" aria-label="我的位置">${icon('current-location')}</button>
<button type="button" class="ta-z" data-a="zoom-in" aria-label="放大">${icon('plus')}</button>
<button type="button" class="ta-z" data-a="zoom-out" aria-label="縮小">${icon('minus')}</button>
<button type="button" class="ta-fold" data-a="fold-map" aria-label="收起地圖">${icon('chevron-up')}</button></div>`;
  return true;
}

// 「我在這裡」的狀態：現在怎麼排、為什麼沒有照距離排
function hereBar(zone: Zone) {
  const here = hereNow()!;
  const { fix, error, busy } = here;
  const again = (label: string) => `<button type="button" data-a="here-again"${busy ? ' disabled' : ''}>${busy ? '定位中…' : label}</button>`;
  if (!fix) {
    const text = error
      ? `${error === 'denied' ? '沒有定位權限，先維持原本的順序。要開啟請到手機或瀏覽器的設定。' : error === 'failed' ? '現在抓不到你的位置，先維持原本的順序。' : '這個瀏覽器不能定位，先維持原本的順序。'}`
      : '正在找你的位置…';
    return `<div class="ta-herebar" role="status">${icon('current-location')}<span>${text}</span>${error && error !== 'unsupported' ? again('再試一次') : ''}</div>`;
  }
  const { kind, outside } = placement(fix, zone);
  const text =
    kind === 'far'
      ? `你離${esc(zone.name)}還有 ${formatDistance(outside)}，先維持原本的順序`
      : kind === 'coarse'
        ? `位置只準到約 ${formatDistance(fix.accuracy)}，先維持原本的順序。可以到手機設定打開「準確位置」`
        : '近的排前面，都是直線距離';
  return `<div class="ta-herebar" role="status">${icon('current-location')}<span>${text}${error ? '。剛才沒抓到新位置，先用上一次的' : ''}</span>${again('重新定位')}</div>`;
}

function row(s: Spot, meters: number | null) {
  const id = String(s.id);
  const visited = statusOf(s) === 'visited';
  const must = isMust(s);
  const { isAdmin, userId } = state.identity;
  const others = isAdmin ? othersWhoWant(state.data.marks, id, userId, state.data.shelf?.friends ?? {}) : [];
  const fixed = daysOf(state.tripId).flatMap((d) =>
    rowsOf(d.id).filter((x) => String(x.spot_id) === id).map((x) => `<span class="ta-pill">固定在第 ${d.day_number} 天${x.arrival_time ? ` ${esc(String(x.arrival_time).slice(0, 5))}` : ''}</span>`)
  );
  const side = visited
    ? canSeen(s)
      ? `<button type="button" class="ta-addd ta-okc" data-a="seen" data-v="${esc(id)}" aria-label="${esc(s.name)} 改回想去">${icon('circle-check')}</button>`
      : `<span class="ta-addd ta-okc" role="img" aria-label="去過了">${icon('circle-check')}</span>`
    : hereNow()
      ? `<span class="ta-hereacts">${externalLink(directionsUrl(s), 'ta-addd', `<span class="ta-sr">帶我去 ${esc(s.name)}</span>${icon('navigation')}`)}${canSeen(s) ? `<button type="button" class="ta-addd ta-okc" data-a="seen" data-v="${esc(id)}" aria-label="${esc(s.name)} 到了">${icon('check')}</button>` : ''}</span>`
    : showMustButton(s)
      ? `<button type="button" class="ta-addd" data-a="must" data-v="${esc(id)}" aria-pressed="${must}" aria-label="必去 ${esc(s.name)}">${icon(must ? 'star-filled' : 'star')}</button>`
      : '<span></span>';
  return `<li class="ta-spot${state.currentId === id ? ' ta-cur' : ''}" data-s="${esc(id)}"><span class="ta-tile" aria-hidden="true">${esc(emojiOf(s))}</span>
<button type="button" class="ta-body" data-a="spot" data-v="${esc(id)}"><span class="ta-nm">${esc(s.name)}</span><span class="ta-mt">${meters == null ? '' : `<span class="ta-tm">${formatDistance(meters)}</span>`}<span>${esc(kindName(s))}</span>${fixed.join('')}${hostPill(s)}${others.length ? `<span class="ta-pill ta-g ta-also">${icon('star')} ${esc(others.join('、'))}也想去</span>` : ''}</span>${s.note ? `<span class="ta-no2">${esc(s.note)}</span>` : ''}</button>${side}</li>`;
}

function panelHtml(zone: Zone, all: Spot[], list: Spot[], on: Row | null) {
  const { isAdmin } = state.identity;
  const { name } = zone;
  const id = esc(zone.id);
  const here = hereNow();
  const kind = here?.fix ? placement(here.fix, zone).kind : null;
  const near = kind === 'near';
  const at = kind && kind !== 'coarse' ? here!.fix!.at : null;
  const unsorted = list.filter((s) => statusOf(s) === 'want');
  const want = near ? nearestFirst(unsorted, at!) : unsorted;
  const must = want.filter(isMust);
  const rest = want.filter((s) => !isMust(s));
  const done = list.filter((s) => statusOf(s) === 'visited');
  const shown = near && !here!.more ? rest.slice(0, FIRST) : rest;
  const section = (title: string, spots: Spot[], note = `${spots.length} 個`) =>
    spots.length ? `<section><h3 class="ta-grp">${title}<span>${note}</span></h3><ul>${spots.map((s) => row(s, at && metersTo(at, s))).join('')}</ul></section>` : '';
  const sorted = near ? '近的在前' : undefined;
  const more = shown.length < rest.length ? `<div class="ta-pad ta-tight0"><button type="button" class="ta-ghost ta-w" data-a="here-more">再看 ${rest.length - shown.length} 個比較遠的</button></div>` : '';
  const hint =
    !here && canMarkHere() && all.some((s) => statusOf(s) === 'want') && !all.some(isMust)
      ? `<p class="ta-hint">按星星挑兩三個一定要去的。${isAdmin ? '其他就當備案。' : '這是你自己的，只有你和站長看得到。'}</p>`
      : '';
  const blank = !want.length
    ? empty(
        done.length ? 'circle-check' : 'map-pin-plus',
        done.length ? '這類都去過了' : all.length ? '這區還沒存這類' : '這區還沒有景點',
        done.length ? '換一種看看，或往下一站走。' : canEdit() ? '把店加進這趟，就會自動歸到這一區。' : '規劃好之後會出現在這裡。',
        state.mood !== 'all' ? '<button type="button" class="ta-main" data-a="mood" data-v="all">看這區全部</button>' : ''
      )
    : '';
  const foot = [
    lacksFood(all) && state.mood === 'all' ? `<p class="ta-hint">${esc(name)}${NO_FOOD}，出發前可以先找一兩家。</p>` : '',
    // 只有今天那一站能標逛完了，和單日的選單一樣
    here && on && canEdit() && !on.row.is_done && on.day.day_number === todayOf(state.tripId)
      ? `<button type="button" class="ta-main ta-w" data-a="zone-done" data-v="${esc(on.row.id)}">${icon('check')}這區逛完了</button>`
      : '',
    !on && canEdit() && daysOf(state.tripId).length ? `<button type="button" class="ta-main ta-w" data-a="zone-day" data-v="${id}">${icon('calendar-plus')}排進某一天</button>` : '',
    isAdmin ? `<button type="button" class="ta-link" data-a="zone-edit" data-v="${id}">${icon('circle-dashed')}調整這區的範圍</button>` : '',
  ].join('');
  const map = state.planMap ? '' : `<div class="ta-pad ta-tight0"><button type="button" class="ta-ghost ta-w ta-mapopen" data-a="fold-map">${icon('map')}打開地圖</button></div>`;
  return `${here ? hereBar(zone) : ''}${map}${hint}${section('必去', must, sorted)}${section(must.length ? '順路再去' : near ? '離你最近' : '口袋名單', shown, sorted)}${more}${blank}${section('這區去過的', done)}${foot ? `<div class="ta-pad">${foot}</div>` : ''}<div class="ta-spacer"></div>`;
}

const toTop = () => {
  const panel = $('.ta-panel');
  if (panel) panel.scrollTop = 0;
};

let dayScroll = 0; // 打開前那一天捲到哪裡，回來時還原

export function openZone(id: string) {
  if (!zoneById(id)) return;
  closeSheets();
  hideToast();
  if (!state.zoneId) {
    state.zoneFrom = state.tab;
    dayScroll = $('.ta-panel')?.scrollTop ?? 0;
  }
  state.tab = 'plan';
  state.picking = false;
  state.zoneId = id;
  state.mood = 'all';
  state.currentId = null;
  render();
  toTop();
}

export function closeZone() {
  state.zoneId = null;
  state.currentId = null;
  state.tab = state.zoneFrom;
  state.zoneFrom = 'plan';
  render();
  const panel = $('.ta-panel');
  if (panel) panel.scrollTop = dayScroll;
}

actions.zone = (id) => openZone(id);
actions['zone-here'] = (id) => {
  openZone(id);
  startHere();
};
actions['zone-done'] = (stopId, el) => {
  void setDone(stopId, true, el).then((ok) => {
    if (!ok || !state.zoneId) return;
    // 回到今天，看下一站是哪裡
    state.zoneFrom = 'plan';
    state.day = todayOf(state.tripId);
    dayScroll = 0;
    closeZone();
  });
};
actions['zone-close'] = () => closeZone();
actions.mood = (key) => {
  state.mood = key as Mood;
  showFirst();
  render();
  toTop();
};
