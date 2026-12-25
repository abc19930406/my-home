// 交通：「怎麼去下一站」(地圖連結與存過的走法)與整天路線(TRIP_REDESIGN_SPEC 4.3)。
import { safeHttpUrl } from '../escape-html';
import { deleteRoute, insertRoutes, updateRoute } from './data';
import { between, formatDistance } from './geo';
import { legUrl, segmentUrl, type MapPlace, type TravelMode } from './maps-url';
import { routesByPair } from './more';
import { routeSegments } from './plan';
import { mountPhotos, photosHtml, thumbs } from './photos';
import { mapCategories } from './resources';
import { openSheet, popSheet, toast } from './sheet';
import { isHostTrip } from './own-trip';
import { canEdit, routesBetween, rowsOf, spotById, spotsOf, state, stopOf, trip } from './store';
import type { Route } from './types';
import { $, actions, empty, esc, externalLink, icon, linkify } from './ui';
import { offlineBlocked, runWrite } from './write';

const MODES = ['地鐵', '電車', '公車', '步行', '計程車', '自駕', '搭船', '其他'];
const MODE_ICONS: [RegExp, string][] = [
  [/步行|走/, 'walk'],
  [/地鐵|捷運|電車|火車|新幹線/, 'train'],
  [/船/, 'ship'],
  [/公車|巴士/, 'bus'],
  [/駕|計程|開車/, 'car'],
];
export const modeIcon = (mode: string) => MODE_ICONS.find(([re]) => re.test(mode))?.[1] ?? 'route';

const LINKS: [TravelMode, string, string][] = [
  ['transit', 'train', '大眾運輸'],
  ['walking', 'walk', '步行'],
  ['driving', 'car', '開車'],
];

// ---- 兩站之間 ----

let pair = { from: '', to: '' };

function routeHtml(r: Route, edit: boolean) {
  const url = safeHttpUrl(r.timetable_url);
  const head = [r.duration_minutes ? `${r.duration_minutes} 分` : '', r.cost ? esc(r.cost) : ''].filter(Boolean).join('　');
  const acts = edit
    ? `<span class="ta-acts"><button type="button" data-a="route-edit" data-v="${esc(r.id)}" aria-label="修改這個走法">${icon('pencil')}</button><button type="button" data-a="route-delete" data-v="${esc(r.id)}" aria-label="刪除這個走法">${icon('trash')}</button></span>`
    : '<span></span>';
  return `<div>${icon(modeIcon(r.mode))}<p><b>${esc(r.mode)}</b>${head ? `　${head}` : ''}${r.note ? `\n${linkify(r.note)}` : ''}${url ? `\n${externalLink(url, '', '時刻表')}` : ''}${r.subway_map_category ? `\n<button type="button" class="ta-link" data-a="subway" data-v="${esc(r.subway_map_category)}">${icon('map-2')} ${esc(r.subway_map_category)}地鐵圖</button>` : ''}</p>${acts}${thumbs(r.images)}</div>`;
}

function legView() {
  const a = spotById(pair.from);
  const b = spotById(pair.to);
  if (!a || !b) return null;
  const edit = canEdit();
  const routes = routesBetween(a.id, b.id);
  const straight =
    a.lat != null && a.lng != null && b.lat != null && b.lng != null
      ? `，直線 ${formatDistance(between({ lat: a.lat, lng: a.lng }, { lat: b.lat, lng: b.lng }))}`
      : '';
  return {
    title: '怎麼去下一站',
    body: `<p><b>${esc(a.name)}</b><br>到 <b>${esc(b.name)}</b>${straight}</p>
<div class="ta-quick">${LINKS.map(([mode, name, label]) => externalLink(legUrl(a, b, mode), '', icon(name) + label)).join('')}</div>
<p class="ta-sub">點了會打開 Google 地圖，直接帶入這兩個地點。</p>
${routes.length ? `<h3 class="ta-h3">存過的走法</h3><div class="ta-routes">${routes.map((r) => routeHtml(r, edit)).join('')}</div>` : ''}`,
    footer: edit ? `<button type="button" class="ta-main" data-a="route-new">${icon('plus')}記下一種走法</button>` : undefined,
  };
}

function openLeg(from: string, to: string) {
  pair = { from, to };
  openSheet({ live: true, view: legView });
}
actions.leg = (from, el) => openLeg(from, el.dataset.to ?? '');

// ---- 這趟存過的走法(更多 → 交通方式) ----

actions.transit = () =>
  openSheet({
    live: true,
    view: () => {
      const spots = spotsOf(state.tripId);
      const pairs = routesByPair(state.data.routes, new Set(spots.map((s) => String(s.id))));
      return {
        title: '交通方式',
        flush: true,
        body: pairs.length
          ? pairs
              .map(
                (p) =>
                  `<button type="button" class="ta-tr" data-a="leg" data-v="${esc(p.from)}" data-to="${esc(p.to)}"><span>${icon(modeIcon(p.routes[0].mode))}</span><span><span class="ta-nm">${esc(spotById(p.from)?.name)} → ${esc(spotById(p.to)?.name)}</span><span class="ta-mt">${p.routes.map((r) => esc(r.mode) + (r.duration_minutes ? ` ${r.duration_minutes} 分` : '')).join('、')}</span></span>${icon('chevron-right')}</button>`
              )
              .join('')
          : empty('route', '還沒存走法', '在行程頁點兩站之間的連線，就能查路線或記下來。'),
        footer: spots.length > 1 ? '<button type="button" class="ta-main" data-a="find-route">查兩個景點怎麼走</button>' : undefined,
      };
    },
  });

actions['find-route'] = () => {
  const spots = [...spotsOf(state.tripId)].sort((a, b) => a.name.localeCompare(b.name, 'zh-Hant'));
  if (spots.length < 2) return;
  const options = (selected: number) => spots.map((s, i) => `<option value="${esc(s.id)}"${i === selected ? ' selected' : ''}>${esc(s.name)}</option>`).join('');
  openSheet({
    view: () => ({
      title: '查兩個景點怎麼走',
      body: `<label class="ta-fld"><span>從</span><select id="ta-w-a">${options(0)}</select></label><label class="ta-fld"><span>到</span><select id="ta-w-b">${options(1)}</select></label>
<button type="button" class="ta-link" data-role="flip">${icon('arrows-up-down')}起點終點對調</button>`,
      footer: '<button type="button" class="ta-main" data-role="go">查</button>',
    }),
    mount: (el) => {
      const a = $<HTMLSelectElement>('#ta-w-a', el)!;
      const b = $<HTMLSelectElement>('#ta-w-b', el)!;
      $('[data-role="flip"]', el)!.addEventListener('click', () => ([a.value, b.value] = [b.value, a.value]));
      $('[data-role="go"]', el)!.addEventListener('click', () => (a.value === b.value ? toast('起點和終點一樣') : openLeg(a.value, b.value)));
    },
  });
};

// ---- 走法表單 ----

function openRouteForm(route: Route | null) {
  if (offlineBlocked()) return;
  const { from, to } = pair;
  const modes = route && !MODES.includes(route.mode) ? [route.mode, ...MODES] : MODES;
  const category = route?.subway_map_category ?? '';
  const categories = [...new Set([...mapCategories(), ...(category ? [category] : [])])];
  const images = [...(route?.images ?? [])];
  const host = isHostTrip(trip()); // 朋友自己的行程不能上傳照片
  let dirty = false;
  openSheet({
    dirty: () => dirty,
    view: () => ({
      title: route ? '修改走法' : '記下一種走法',
      body: `<label class="ta-fld"><span>方式</span><select id="ta-r-mode">${modes.map((m) => `<option${m === (route?.mode ?? MODES[0]) ? ' selected' : ''}>${esc(m)}</option>`).join('')}</select></label>
<div class="ta-two"><label class="ta-fld"><span>幾分鐘</span><input type="number" inputmode="numeric" min="0" max="1440" id="ta-r-min" value="${esc(route?.duration_minutes ?? '')}"></label>
<label class="ta-fld"><span>費用</span><input type="text" id="ta-r-cost" value="${esc(route?.cost ?? '')}" placeholder="例如 ¥260" autocomplete="off"></label></div>
<label class="ta-fld"><span>怎麼走</span><textarea id="ta-r-note" placeholder="在哪站上車、哪裡轉乘">${esc(route?.note ?? '')}</textarea></label>
${host ? photosHtml('圖片') : ''}
<label class="ta-fld"><span>時刻表網址</span><input type="url" id="ta-r-url" inputmode="url" value="${esc(route?.timetable_url ?? '')}" autocomplete="off"></label>
${categories.length ? `<label class="ta-fld"><span>對應地鐵圖分類</span><select id="ta-r-map"><option value="">不指定</option>${categories.map((c) => `<option${c === category ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select></label>` : ''}`,
      footer: '<button type="button" class="ta-main" data-role="save">儲存</button>',
    }),
    mount: (el) => {
      const value = (id: string) => $<HTMLInputElement>(`#ta-r-${id}`, el)!.value.trim();
      const save = $<HTMLButtonElement>('[data-role="save"]', el)!;
      el.addEventListener('input', () => (dirty = true));
      if (host) mountPhotos(el, images, save, () => (dirty = true));
      save.addEventListener('click', async () => {
        el.querySelectorAll('.ta-err').forEach((n) => n.remove());
        const url = value('url');
        if (url && !/^https?:\/\//i.test(url)) {
          const input = $('#ta-r-url', el)!;
          input.insertAdjacentHTML('afterend', '<small class="ta-err" role="alert">網址要以 http 開頭</small>');
          return input.focus();
        }
        const minutes = Math.min(1440, Math.max(0, Math.floor(Number(value('min')) || 0)));
        const fields = {
          // 沒有任何地鐵圖時表單沒有這一欄，原樣保留
          subway_map_category: $<HTMLSelectElement>('#ta-r-map', el) ? value('map') || null : category || null,
          mode: value('mode'),
          duration_minutes: minutes || null,
          cost: value('cost') || null,
          note: value('note') || null,
          timetable_url: url || null,
          images,
        };
        const ok = await runWrite('儲存走法', async () => {
          if (route) {
            const saved = await updateRoute(String(route.id), fields);
            state.data.routes = state.data.routes.map((r) => (String(r.id) === String(saved.id) ? saved : r));
          } else {
            const next = Math.max(-1, ...routesBetween(from, to).map((r) => r.sort_order ?? 0)) + 1;
            state.data.routes.push(...(await insertRoutes([{ ...fields, origin_spot_id: from, destination_spot_id: to, sort_order: next }])));
          }
        }, save);
        if (!ok) return;
        if (el.isConnected) popSheet(1);
        toast(route ? '走法改好了' : '走法記好了');
      });
    },
  });
}

const routeById = (id: string) => state.data.routes.find((r) => String(r.id) === id) ?? null;

actions['route-new'] = () => openRouteForm(null);
actions['route-edit'] = (id) => {
  const route = routeById(id);
  if (route) openRouteForm(route);
};
actions['route-delete'] = (id, el) => {
  const route = routeById(id);
  if (!route) return;
  void runWrite('刪除走法', async () => {
    await deleteRoute(id);
    state.data.routes = state.data.routes.filter((r) => String(r.id) !== id);
  }, el).then((ok) => {
    if (ok) toast('刪除了一種走法', () => void runWrite('復原', async () => void state.data.routes.push(...(await insertRoutes([route])))));
  });
};

// ---- 整天路線 ----

actions['day-route'] = (dayId) =>
  openSheet({
    view: () => {
      const day = state.data.days.find((d) => String(d.id) === dayId);
      if (!day) return null;
      // 讀不到的景點(不公開)略過
      const places: MapPlace[] = rowsOf(day.id)
        .map(stopOf)
        .flatMap((s): MapPlace[] => (s?.spot ? [s.spot] : s?.at ? [{ name: s.name, at: s.at }] : []));
      const segments = routeSegments(places);
      return {
        title: `第 ${day.day_number} 天的路線`,
        body: segments.length
          ? `<p class="ta-sub">手機版 Google 地圖一次最多帶 5 個點，所以分段打開。這裡適合開車或步行；搭車請點兩站之間的連線。</p>${segments
              .map(
                (segment, i) =>
                  `<div class="ta-segment"><p class="ta-nm">${segments.length > 1 ? `第 ${i + 1} 段，` : ''}${segment.length} 站</p><p class="ta-sub">${segment.map((s) => esc(s.name)).join(' → ')}</p>${externalLink(segmentUrl(segment), 'ta-ghost ta-w', `${icon('brand-google-maps')}打開${segments.length > 1 ? '這一段' : '路線'}`)}</div>`
              )
              .join('')}`
          : '<p class="ta-sub">看得到的景點不到兩站，沒有路線可以打開。</p>',
      };
    },
  });
