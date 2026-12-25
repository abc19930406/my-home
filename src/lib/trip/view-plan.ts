// 行程頁：天數列、總覽、單日時間軸、地圖路線(TRIP_REDESIGN_SPEC 4.2、4.3)。
import { nearbyHtml } from './day-pick';
import { between, formatDistance, type LatLng } from './geo';
import { modeIcon } from './legs';
import { canPick, pickFloat, pickMarkers } from './map-pick';
import { showPlan, type PlanLine, type PlanMark } from './map';
import { notesOf } from './notes';
import { DAY_COLORS, dateOfDay, dayColor, formatStay, fullDate, shortDate } from './plan';
import { filterSpots, NO_FILTERS } from './spot-filter';
import {
  areaOfSpot, canEdit, daysOf, emojiOf, kindName, render, routesBetween, spotById, spotInfo, spotsOf,
  startDateOf, state, stopsOf, todayOf,
} from './store';
import './start-date';
import './stop-actions';
import { bindDrag } from './stop-drag';
import type { DaySpot, Spot, TripDay } from './types';
import { directionsUrl } from './maps-url';
import { $, actions, chip, empty, esc, externalLink, icon } from './ui';
import type { Frame } from './view-spots';

export function renderPlan(frame: Frame) {
  const days = daysOf(state.tripId);
  if (state.day && !days.some((d) => d.day_number === state.day)) state.day = 0;
  const day = days.find((d) => d.day_number === state.day) ?? null;
  state.picking = state.picking && canPick(day);
  // 挑景點時，手機沿用景點頁的整頁地圖版面
  frame.view.dataset.mode = state.picking ? 'map' : state.planMap ? 'open' : 'fold';
  frame.view.dataset.map = days.length ? 'on' : 'off';
  renderStrip(frame.bar, days);
  frame.panel.innerHTML = !days.length ? noDays() : day ? dayView(day) : overview(days);
  const list = $('.ta-stops', frame.panel);
  if (list && canEdit()) bindDrag(list, frame.panel);
  if (days.length) renderMap(frame.mapui, days, day);
  else frame.mapui.innerHTML = '';
  frame.float.innerHTML = state.picking && day ? pickFloat(day) : '';
}

// ---- 天數列 ----
function renderStrip(bar: HTMLElement, days: TripDay[]) {
  if (!days.length) {
    bar.innerHTML = '';
    return;
  }
  const scroll = $('.ta-strip', bar)?.scrollLeft ?? 0;
  const start = startDateOf(state.tripId);
  const today = todayOf(state.tripId);
  const button = (n: number, top: string, bottom: string) =>
    `<button type="button" class="ta-day${n && n === today ? ' ta-today' : ''}" data-a="day" data-v="${n}" aria-current="${state.day === n}"${n ? ` aria-label="第 ${n} 天${n === today ? '，今天' : ''}"` : ''}><b>${top}</b><small>${bottom}</small></button>`;
  bar.innerHTML = `<div class="ta-strip">${button(0, '總覽', `${days.length} 天`)}${days
    .map((d) => button(d.day_number, String(d.day_number), shortDate(dateOfDay(start, d.day_number)) || `${stopsOf(d.id).length} 站`))
    .join('')}${canEdit() ? `<button type="button" class="ta-day ta-add" data-a="add-day" aria-label="新增一天">${icon('plus')}</button>` : ''}</div>`;

  const strip = $('.ta-strip', bar)!;
  strip.scrollLeft = scroll;
  const current = $('[aria-current="true"]', strip);
  if (!current) return;
  const left = current.offsetLeft - strip.offsetLeft;
  if (left < strip.scrollLeft || left + current.offsetWidth > strip.scrollLeft + strip.clientWidth) strip.scrollLeft = left - 60;
}

const mapClosed = () =>
  state.planMap ? '' : `<button type="button" class="ta-ghost ta-w ta-mapopen" data-a="fold-map">${icon('map')}打開地圖</button>`;

function tripNote() {
  const titles = notesOf(state.tripId).map((n) => n.title);
  if (!titles.length) return '';
  return `<button type="button" class="ta-notebar" data-a="trip-note"><b>注意事項</b>　${esc(titles.join('、'))}</button>`;
}

function noDays() {
  const count = spotsOf(state.tripId).length;
  const body = canEdit()
    ? empty(
        'calendar-plus',
        '這趟還沒排天數',
        `先選去幾天，再把 ${count} 個景點放進每一天。天數之後隨時可以增減。`,
        `<div class="ta-wrap ta-center">${[3, 4, 5, 7, 10].map((n) => chip(`${n} 天`, 'make-days', String(n), false)).join('')}</div>
<button type="button" class="ta-link" data-a="tab" data-v="spots">先看看景點</button>`
      )
    : empty('calendar-plus', '行程還在規劃', '可以先看收集好的景點。', '<button type="button" class="ta-main" data-a="tab" data-v="spots">看景點</button>');
  return tripNote() ? `<div class="ta-pad">${tripNote()}</div>${body}` : body;
}

// ---- 總覽 ----
function overview(days: TripDay[]) {
  const start = startDateOf(state.tripId);
  const scheduled = new Set<string>();
  const rows = days.map((d) => {
    const stops = stopsOf(d.id);
    stops.forEach((x) => scheduled.add(String(x.spot_id)));
    const names = stops.map((x) => esc(spotById(x.spot_id)?.name ?? '（不公開）')).join('、');
    return `<button type="button" class="ta-dayrow" data-a="day" data-v="${d.day_number}"><i style="background:${dayColor(d.day_number)}"></i>
<span><span class="ta-nm">第 ${d.day_number} 天${d.title ? `　${esc(d.title)}` : ''}${d.day_number === todayOf(state.tripId) ? ' <span class="ta-pill">今天</span>' : ''}</span><span class="ta-names">${names || '還沒排景點'}</span></span><span class="ta-sub">${stops.length} 站</span></button>`;
  });
  const summary = start
    ? `${fullDate(dateOfDay(start, days[0].day_number))} 出發，${fullDate(dateOfDay(start, days[days.length - 1].day_number))} 回來`
    : `共 ${scheduled.size} 個景點`;
  const left = canEdit() ? filterSpots(spotsOf(state.tripId), { ...NO_FILTERS, scheduled: 'out' }, spotInfo()).length : 0;
  // 出發日只有站長能寫
  const dateButton = state.identity.isAdmin
    ? `<button type="button" class="ta-ghost ta-nowrap" data-a="start-date">${icon('calendar')}${start ? '改出發日' : '加上出發日'}</button>`
    : '';
  return `<div class="ta-pad">${mapClosed()}${tripNote()}<div class="ta-dayhd"><div><h2>${days.length} 天的安排</h2><p>${summary}</p></div>${dateButton}</div>
<div>${rows.join('')}</div>
${left ? `<section class="ta-sec"><h3>還有 ${left} 個想去的沒排進來</h3><p>在景點頁會用「還沒排」篩好給你看。</p><button type="button" class="ta-ghost ta-w" data-a="unscheduled">${icon('map-pin')}看還沒排的景點</button></section>` : ''}</div>`;
}

// ---- 單日 ----
const point = (s: Spot | null): LatLng | null => (s && s.lat != null && s.lng != null ? { lat: Number(s.lat), lng: Number(s.lng) } : null);

// 兩站之間。任一端讀不到(不公開)就只畫連線，不顯示距離與走法
function legHtml(from: Spot | null, to: Spot | null, edit: boolean) {
  if (!from || !to) return '<div class="ta-leg"></div>';
  const routes = routesBetween(from.id, to.id);
  const [a, b] = [point(from), point(to)];
  let text = '';
  if (routes.length) {
    const first = routes[0];
    text = `${icon(modeIcon(first.mode))}<span><b>${esc(first.mode)}</b>${first.duration_minutes ? ` ${first.duration_minutes} 分` : ''}${routes.length > 1 ? `，另有 ${routes.length - 1} 種` : ''}</span>`;
  } else if (a && b) {
    text = `${icon('arrow-down')}<span>直線 ${formatDistance(between(a, b))}${edit ? '，加交通方式' : '，查路線'}</span>`;
  } else {
    text = `${icon('route')}<span>怎麼去</span>`;
  }
  return `<div class="ta-leg"><button type="button" data-a="leg" data-v="${esc(from.id)}" data-to="${esc(to.id)}">${text}</button></div>`;
}

function stopHtml(x: DaySpot, i: number, stops: DaySpot[], edit: boolean) {
  const s = spotById(x.spot_id);
  const next = stops[i + 1];
  const leg = next ? legHtml(s, spotById(next.spot_id), edit) : '';
  if (!s) {
    return `<li class="ta-stop" data-id="${esc(x.id)}"><div class="ta-row"><span class="ta-no ta-locked">${icon('lock')}</span><span class="ta-body"><span class="ta-nm ta-muted">這一站不公開</span></span></div>${leg}</li>`;
  }
  const time = x.arrival_time ? `<span class="ta-tm">${esc(String(x.arrival_time).slice(0, 5))}</span>` : '';
  const stay = x.stay_minutes ? `<span>停 ${formatStay(x.stay_minutes)}</span>` : '';
  const acts = edit
    ? `<span class="ta-acts"><button type="button" class="ta-grip" data-grip="${esc(x.id)}" aria-label="拖曳排序 ${esc(s.name)}，或用上下鍵移動">${icon('grip-vertical')}</button><button type="button" data-a="stop-menu" data-v="${esc(x.id)}" aria-label="${esc(s.name)} 的選項">${icon('dots-vertical')}</button></span>`
    : '';
  return `<li class="ta-stop${x.is_done ? ' ta-done' : ''}" data-id="${esc(x.id)}"><div class="ta-row"><span class="ta-no">${x.is_done ? icon('check') : i + 1}</span>
<button type="button" class="ta-body" data-a="spot" data-v="${esc(s.id)}"><span class="ta-nm">${esc(s.name)}</span><span class="ta-mt">${time}${stay}<span>${esc(emojiOf(s))} ${esc(kindName(s))}</span><span>${esc(areaOfSpot(s))}</span></span></button>${acts}</div>${leg}</li>`;
}

// 旅行當天最上面：第一個還沒到的站
function nextCard(stops: DaySpot[], edit: boolean) {
  if (!stops.length) return '';
  const i = stops.findIndex((x) => !x.is_done);
  if (i < 0) return '<section class="ta-nextcard ta-alldone"><h3>今天的行程都走完了</h3></section>';
  const x = stops[i];
  const s = spotById(x.spot_id);
  const when = `下一站，第 ${i + 1} 站${x.arrival_time ? `，預計 ${String(x.arrival_time).slice(0, 5)}` : ''}`;
  const arrive = edit ? `<button type="button" data-a="arrive" data-v="${esc(x.id)}">${icon('check')}到了</button>` : '';
  if (!s) return `<section class="ta-nextcard"><p>${when}</p><h3>這一站不公開</h3>${arrive ? `<div>${arrive}</div>` : ''}</section>`;
  const facts = [kindName(s), areaOfSpot(s), s.open_hours].filter(Boolean).map(esc).join('・');
  return `<section class="ta-nextcard"><p>${when}</p><h3>${esc(s.name)}</h3><p>${facts}</p><div>${externalLink(directionsUrl(s), '', `${icon('navigation')}帶我去`)}${arrive}</div></section>`;
}

function dayView(day: TripDay) {
  const stops = stopsOf(day.id);
  const edit = canEdit();
  const date = fullDate(dateOfDay(startDateOf(state.tripId), day.day_number));
  const sub = [day.title && `第 ${day.day_number} 天`, date, `${stops.length} 站`].filter(Boolean).join('・');
  const route = stops.length > 1 ? `<button type="button" class="ta-ghost ta-nowrap" data-a="day-route" data-v="${esc(day.id)}">${icon('route')}路線</button>` : '';
  const card = day.day_number === todayOf(state.tripId) ? nextCard(stops, edit) : '';
  const menu = edit ? `<button type="button" class="ta-ghost ta-sq" data-a="day-menu" aria-label="這一天的選項">${icon('dots')}</button>` : '';
  const list = stops.length
    ? `<ol class="ta-stops" data-day="${esc(day.id)}">${stops.map((x, i) => stopHtml(x, i, stops, edit)).join('')}</ol>`
    : empty('map-pin-plus', `第 ${day.day_number} 天還是空的`, edit ? '按「加入景點」，從收集好的景點裡挑。' : '這一天還在規劃。');
  const add = edit
    ? `<div class="ta-go"><button type="button" class="${stops.length ? 'ta-ghost' : 'ta-main'}" data-a="pick" data-v="${esc(day.id)}">${icon('plus')}加入景點</button>${canPick(day) && !state.picking ? `<button type="button" class="ta-ghost" data-a="map-pick">${icon('map-pin-plus')}從地圖挑</button>` : ''}</div>`
    : '';
  return `<div class="ta-pad">${mapClosed()}${tripNote()}<div class="ta-dayhd"><div><h2>${esc(day.title || `第 ${day.day_number} 天`)}</h2><p>${sub}</p></div>${route}${menu}</div>${card}${list}${add}${edit && stops.length ? nearbyHtml(day) : ''}</div>`;
}

// ---- 地圖 ----
function renderMap(mapui: HTMLElement, days: TripDay[], day: TripDay | null) {
  const marks: PlanMark[] = [];
  const lines: PlanLine[] = [];
  for (const d of day ? [day] : days) {
    const color = day ? DAY_COLORS[0] : dayColor(d.day_number);
    const path: LatLng[] = [];
    stopsOf(d.id).forEach((x, i) => {
      const s = spotById(x.spot_id);
      const at = point(s);
      if (!s || !at) return;
      path.push(at);
      marks.push({
        ...at,
        id: String(x.id),
        spotId: String(s.id),
        name: s.name,
        color,
        label: String(i + 1),
        dot: !day,
        done: !!day && !!x.is_done,
      });
    });
    lines.push({ color, points: path });
  }
  const picks = state.picking && day ? pickMarkers(day) : [];
  showPlan(marks, lines, `plan:${state.tripId}:${state.day}`, picks);
  const hint = state.picking
    ? `<div class="ta-maphint" role="status">${picks.length ? `點景點，加進第 ${state.day} 天` : '沒有可以挑的景點了'}</div>`
    : canPick(day)
      ? `<button type="button" class="ta-maphint" data-a="map-pick"><b>${icon('map-pin-plus')} 挑景點</b></button>`
      : '';
  mapui.innerHTML = `${hint}<div class="ta-mapbtns">
<button type="button" data-a="fit" aria-label="顯示全部">${icon('focus-centered')}</button>
<button type="button"${state.picking ? '' : ' class="ta-z"'} data-a="locate" aria-label="我的位置">${icon('current-location')}</button>
<button type="button" class="ta-z" data-a="zoom-in" aria-label="放大">${icon('plus')}</button>
<button type="button" class="ta-z" data-a="zoom-out" aria-label="縮小">${icon('minus')}</button>
${state.picking ? '' : `<button type="button" class="ta-fold" data-a="fold-map" aria-label="收起地圖">${icon('chevron-up')}</button>`}</div>`;
}

actions.day = (value) => {
  state.day = Number(value);
  state.currentId = null;
  const panel = $('.ta-panel');
  if (panel) panel.scrollTop = 0;
  render();
};

actions['fold-map'] = () => {
  state.planMap = !state.planMap;
  render();
};

actions.unscheduled = () => {
  state.filters = { ...NO_FILTERS, scheduled: 'out' };
  state.mode = 'list';
  state.tab = 'spots';
  state.currentId = null;
  render();
};
