// 景點頁：搜尋框、類型列、清單、地圖標記、浮動按鈕(TRIP_REDESIGN_SPEC 4.5～4.7)。
import { extractMapsUrl } from '../maps-link';
import { compareAreaGroups } from './area';
import { directionsUrl } from './maps-url';
import { fitAll, locate, panTo, showMarkers, zoomBy } from './map';
import { closeSheets, openSheet, popSheet } from './sheet';
import { countActiveFilters, filterSpots, groupSpots, MUST, NO_FILTERS, NO_TYPE, splitForMap, type GroupBy, type SpotInfo } from './spot-filter';
import { areaOfSpot, canEdit, colorOf, dayNumbersOf, emojiOf, groupBy, kindName, render, spotById, spotInfo, spotsOf, state, statusOf, trip, zonesHere } from './store';
import { canMarkHere, hostPill } from './mark-actions';
import { isHostTrip } from './own-trip';
import type { Spot } from './types';
import { openSchedule, openSpot } from './spot-detail';
import { openSpotForm } from './spot-form';
import { openPlaceSearch } from './spot-search';
import { moveTargets } from './spot-move';
import { $, actions, chip, empty, esc, externalLink, icon, menu, mustStar } from './ui';

export interface Frame {
  view: HTMLElement;
  bar: HTMLElement;
  panel: HTMLElement;
  float: HTMLElement;
  mapui: HTMLElement;
}

const GROUP_LABEL: Record<GroupBy, string> = { zone: '商圈', area: '地區', type: '類型', sub: '子類型' };
export const isWide = () => window.matchMedia('(min-width: 900px)').matches;

let barKey = '';
export const resetBar = () => (barKey = '');

const filtered = (info: SpotInfo = spotInfo()) => filterSpots(spotsOf(state.tripId), state.filters, info);

export function renderSpots(frame: Frame) {
  const all = spotsOf(state.tripId);
  if (!all.length) state.mode = 'list';
  if (state.currentId && !all.some((s) => String(s.id) === state.currentId)) state.currentId = null;
  frame.view.dataset.mode = state.mode;
  const book = zonesHere();
  const info = spotInfo(book);
  const list = filtered(info);
  renderBar(frame.bar, all, info);
  renderList(frame.panel, all, list, info, groupBy(book));
  renderFloat(frame.float, all);
  renderMap(frame.mapui, list, info);
}

function renderMap(mapui: HTMLElement, list: Spot[], info: SpotInfo) {
  const { shown, hiddenChains } = splitForMap(list, info, {
    showChain: state.showChain,
    searching: !!state.filters.q.trim(),
    currentId: state.currentId,
  });
  showMarkers(
    shown.map((s) => ({
      id: String(s.id),
      lat: Number(s.lat),
      lng: Number(s.lng),
      name: s.name,
      emoji: emojiOf(s),
      color: colorOf(s),
      active: String(s.id) === state.currentId,
    })),
    `spots:${state.tripId}`,
    canEdit()
  );
  const hint = hiddenChains
    ? `<button type="button" class="ta-maphint" data-a="chain">${hiddenChains} 間連鎖店沒標出來　<b>顯示</b></button>`
    : state.showChain
      ? '<button type="button" class="ta-maphint" data-a="chain">連鎖店也標出來了　<b>隱藏</b></button>'
      : '';
  mapui.innerHTML = `${hint}<div class="ta-mapbtns">
<button type="button" data-a="fit" aria-label="顯示全部">${icon('focus-centered')}</button>
<button type="button" data-a="locate" aria-label="我的位置">${icon('current-location')}</button>
<button type="button" class="ta-z" data-a="zoom-in" aria-label="放大">${icon('plus')}</button>
<button type="button" class="ta-z" data-a="zoom-out" aria-label="縮小">${icon('minus')}</button></div>`;
}

// 搜尋框只在換行程或權限改變時重建，打字中不重畫(否則中文組字會被打斷)
function renderBar(bar: HTMLElement, all: Spot[], info: SpotInfo) {
  const edit = canEdit();
  const key = `${state.tripId}:${edit}`;
  if (barKey !== key || !$('#ta-q', bar)) {
    barKey = key;
    bar.innerHTML = `<div class="ta-search"><div class="ta-sbox">${icon('search')}
<input id="ta-q" type="search" autocomplete="off" enterkeyhint="search" placeholder="${edit ? '搜尋或貼地圖連結' : '搜尋景點、地區、備註'}" aria-label="搜尋景點">
<button type="button" data-a="clearq" aria-label="清除搜尋">${icon('x')}</button></div>
<button type="button" class="ta-ghost ta-sq" data-a="filter"></button>
${edit ? `<button type="button" class="ta-ghost ta-sq" data-a="new-spot" aria-label="新增景點">${icon('plus')}</button>` : ''}</div>
<div data-slot="chips"></div>`;
    bindSearch($<HTMLInputElement>('#ta-q', bar)!);
  }

  const input = $<HTMLInputElement>('#ta-q', bar)!;
  if (document.activeElement !== input) input.value = state.filters.q;
  $('[data-a="clearq"]', bar)!.hidden = !state.filters.q;
  const active = countActiveFilters(state.filters);
  const filterButton = $('[data-a="filter"]', bar)!;
  filterButton.setAttribute('aria-label', active ? `篩選，已套用 ${active} 項` : '篩選');
  filterButton.innerHTML = `${icon('adjustments-horizontal')}${active ? `<span class="ta-badge">${active}</span>` : ''}`;

  const slot = $('[data-slot="chips"]', bar)!;
  const scrolls = [...slot.children].map((c) => c.scrollLeft);
  slot.innerHTML = chipsHtml(all, info);
  [...slot.children].forEach((c, i) => (c.scrollLeft = scrolls[i] ?? 0));
}

function chipsHtml(all: Spot[], info: SpotInfo) {
  const { typeId, subId, status, q } = state.filters;
  const base = all.filter((s) => status === 'all' || statusOf(s) === status);
  const count = (id: string) => base.filter((s) => (id === NO_TYPE ? !s.spot_type_id : String(s.spot_type_id) === id)).length;
  const typeChips = state.data.types
    .map((t) => ({ t, n: count(String(t.id)) }))
    .filter((x) => x.n || String(x.t.id) === typeId)
    .map(({ t, n }) => chip(`${esc(t.emoji || '')} ${esc(t.name)} <small>${n}</small>`, 'type', String(t.id), typeId === String(t.id)));
  const none = count(NO_TYPE);
  if (none || typeId === NO_TYPE) typeChips.push(chip(`未分類 <small>${none}</small>`, 'type', NO_TYPE, typeId === NO_TYPE));

  const must = base.filter(info.isMust).length;
  const mustChip = canMarkHere() || must || typeId === MUST ? chip(`${icon('star')}我的必去 <small>${must}</small>`, 'type', MUST, typeId === MUST) : '';

  let subChips = '';
  if (typeId && typeId !== NO_TYPE && typeId !== MUST && !q) {
    const subs = state.data.subtypes
      .filter((u) => String(u.spot_type_id) === typeId)
      .map((u) => ({ u, n: base.filter((s) => String(s.spot_subtype_id) === String(u.id)).length }))
      .filter((x) => x.n || String(x.u.id) === subId)
      .sort((a, b) => b.n - a.n);
    if (subs.length) {
      subChips = `<div class="ta-chips ta-subchips" role="group" aria-label="子類型">${subs
        .map(({ u, n }) => chip(`${esc(u.emoji || '')} ${esc(u.name)} <small>${n}</small>`, 'sub', String(u.id), subId === String(u.id)))
        .join('')}</div>`;
    }
  }
  return `<div class="ta-chips" role="group" aria-label="景點類型">${chip(`全部 <small>${base.length}</small>`, 'type', '', !typeId)}${mustChip}${typeChips.join('')}</div>${subChips}`;
}

function row(s: Spot, info: SpotInfo, by: GroupBy) {
  const id = String(s.id);
  const days = dayNumbersOf(s.id);
  const selecting = !!state.selection;
  const picked = !!state.selection?.has(id);
  const meta = [
    `<span>${esc(kindName(s))}</span>`,
    by !== 'area' ? `<span>${esc(areaOfSpot(s))}</span>` : '',
    s.is_private ? `<span>${icon('lock', 'ta-mini')}不公開</span>` : '',
    statusOf(s) === 'visited' ? '<span class="ta-pill ta-ok">去過了</span>' : '',
    hostPill(s),
    days.length ? `<span class="ta-pill">第 ${days.join('、')} 天</span>` : '',
  ].join('');
  return `<li class="ta-spot${picked ? ' ta-sel' : ''}${state.currentId === id ? ' ta-cur' : ''}" data-s="${esc(id)}">
${selecting ? `<span class="ta-tick">${icon('check')}</span>` : `<span class="ta-tile" aria-hidden="true">${esc(emojiOf(s))}</span>`}
<button type="button" class="ta-body" data-a="${selecting ? 'select' : 'spot'}" data-v="${esc(id)}"${selecting ? ` aria-pressed="${picked}"` : ''}>
<span class="ta-nm">${info.isMust(s) ? mustStar : ''}${esc(s.name)}</span><span class="ta-mt">${meta}</span>${s.note ? `<span class="ta-no2">${esc(s.note)}</span>` : ''}</button>
${canEdit() && !selecting ? `<button type="button" class="ta-addd" data-a="schedule" data-v="${esc(id)}" aria-label="把 ${esc(s.name)} 排進某一天">${icon(days.length ? 'calendar-check' : 'calendar-plus')}</button>` : '<span></span>'}</li>`;
}

function renderList(panel: HTMLElement, all: Spot[], list: Spot[], info: SpotInfo, by: GroupBy) {
  const q = state.filters.q.trim();
  const edit = canEdit();
  const visited = state.filters.status === 'want' && !q ? all.filter((s) => statusOf(s) === 'visited').length : 0;
  const toolbar = `<div class="ta-toolrow"><button type="button" data-a="group">${icon('arrows-sort')}依${GROUP_LABEL[by]}分組，共 ${list.length} 個</button>
${edit && list.length ? `<button type="button" data-a="select-mode">${state.selection ? '取消選取' : '選取多個'}</button>` : ''}</div>`;
  const googleButton = (label: string, cls: string) =>
    `<button type="button" class="${cls}" data-a="google">${icon('brand-google-maps')}${label}</button>`;

  if (!list.length) {
    let message: string;
    // 只因為「都去過了」而空白時，清除篩選沒有用(預設就是想去)
    const gone = !q && state.filters.status === 'want' ? filterSpots(all, { ...state.filters, status: 'all' }, info).length : 0;
    if (gone) {
      message = empty('circle-check', '這裡的景點都去過了', '', `<button type="button" class="ta-main" data-a="show-all">顯示 ${gone} 個去過的</button>`);
    } else if (q) {
      message = empty('search-off', `沒有存過「${esc(q)}」`, edit ? '換個關鍵字，或直接到 Google 地圖找來加進這趟。' : '換個關鍵字試試。', edit ? googleButton(`到 Google 地圖找「${esc(q.slice(0, 12))}」`, 'ta-main') : '');
    } else if (state.filters.typeId === MUST && !all.some(info.isMust)) {
      message = empty('star', '還沒標必去', '打開想去的景點，按「標成必去」，就會列在這裡。', '<button type="button" class="ta-main" data-a="type" data-v="">看全部景點</button>');
    } else if (all.length) {
      message = empty('map-pin-plus', '這個篩選下沒有景點', '放寬條件就會看到其他景點。', '<button type="button" class="ta-main" data-a="clear-filters">清除篩選</button>');
    } else {
      message = empty('map-pin-plus', '還沒有景點', edit ? '搜尋店名，或把 Google 地圖的分享連結貼進上面的搜尋框。' : '規劃好之後會出現在這裡。', edit ? '<button type="button" class="ta-main" data-a="new-spot">新增第一個景點</button>' : '');
    }
    panel.innerHTML = toolbar + message;
    return;
  }

  let groups = groupSpots(list, by, info);
  if (by === 'area') {
    groups = [...groups].sort((a, b) => compareAreaGroups([a[0], a[1].length], [b[0], b[1].length]));
  }
  panel.innerHTML =
    toolbar +
    groups.map(([label, spots]) => `<section><h3 class="ta-grp">${esc(label)}<span>${spots.length}</span></h3><ul>${spots.map((s) => row(s, info, by)).join('')}</ul></section>`).join('') +
    (visited ? `<div class="ta-pad"><button type="button" class="ta-ghost ta-w" data-a="show-all">另有 ${visited} 個去過的，一起顯示</button></div>` : '') +
    (q && edit ? `<div class="ta-pad">${googleButton('沒找到？到 Google 地圖找', 'ta-ghost ta-w')}</div>` : '') +
    '<div class="ta-spacer"></div>';
}

const BULK: [string, string, string][] = [
  ['bulk-day', 'calendar-plus', '排進某天'],
  ['bulk-move', 'arrow-right-circle', '搬到別趟'],
  ['bulk-give', 'send', '給朋友'],
  ['bulk-type', 'category', '改類型'],
  ['bulk-done', 'circle-check', '標成去過'],
  ['bulk-delete', 'trash', '刪除'],
];

function renderFloat(float: HTMLElement, all: Spot[]) {
  if (state.selection) {
    const n = state.selection.size;
    float.innerHTML = `<div class="ta-bulk"><p><span>已選 ${n} 個</span><button type="button" data-a="select-mode">取消</button></p>
${BULK.filter(([a]) => (a === 'bulk-move' ? moveTargets(state.tripId).length > 0 : a !== 'bulk-give' || (state.identity.isAdmin && isHostTrip(trip())))).map(([a, i, label]) => `<button type="button" data-a="${a}"${n ? '' : ' disabled'}>${icon(i)}${label}</button>`).join('')}</div>`;
    return;
  }
  if (!all.length) {
    float.innerHTML = '';
    return;
  }
  const s = state.currentId ? spotById(state.currentId) : null;
  const toggle = `<button type="button" class="ta-fab" data-a="mode">${state.mode === 'map' ? `${icon('list')}看清單` : `${icon('map')}看地圖`}</button>`;
  let card = '';
  if (s && state.mode === 'map') {
    const days = dayNumbersOf(s.id);
    card = `<div class="ta-mcard"><button type="button" data-a="spot" data-v="${esc(s.id)}"><span class="ta-nm">${esc(emojiOf(s))} ${esc(s.name)}</span>
<span class="ta-mt"><span>${esc(kindName(s))}</span><span>${esc(areaOfSpot(s))}</span>${days.length ? `<span class="ta-pill">第 ${days.join('、')} 天</span>` : ''}</span></button>
<button type="button" class="ta-addd ta-muted" data-a="uncur" aria-label="關閉">${icon('x')}</button>
<div class="ta-go">${canEdit() ? `<button type="button" class="ta-main" data-a="schedule" data-v="${esc(s.id)}">${icon('calendar-plus')}排進某天</button>` : `<button type="button" class="ta-main" data-a="spot" data-v="${esc(s.id)}">看詳情</button>`}
${externalLink(directionsUrl(s), 'ta-ghost', `${icon('navigation')}帶我去`)}</div></div>`;
  }
  float.innerHTML = toggle + card;
}

export function scrollToCurrent() {
  if (!state.currentId) return;
  $(`.ta-spot[data-s="${CSS.escape(state.currentId)}"]`)?.scrollIntoView({ block: 'center' });
}

// 打字時只更新清單與地圖；中文輸入法組字中不比對
function bindSearch(input: HTMLInputElement) {
  const apply = () => {
    if (input.value === state.filters.q) return;
    const link = canEdit() ? extractMapsUrl(input.value) : null;
    if (link) return openFromLink(input, input.value);
    state.filters.q = input.value;
    if (state.filters.q && state.mode === 'map' && !isWide()) state.mode = 'list';
    render();
  };
  input.addEventListener('input', (e) => {
    if (!(e as InputEvent).isComposing) apply();
  });
  input.addEventListener('compositionend', apply);
  // 直接讀剪貼簿保留換行：分享文字常是「店名 + 換行 + 網址」
  input.addEventListener('paste', (e) => {
    const text = e.clipboardData?.getData('text') || '';
    if (!canEdit() || !extractMapsUrl(text)) return;
    e.preventDefault();
    openFromLink(input, text);
  });
}

function openFromLink(input: HTMLInputElement, text: string) {
  input.value = '';
  state.filters.q = '';
  input.blur();
  render();
  openSpotForm({ link: text });
}

// ---- 篩選、分組面板 ----
function filterView() {
  const f = state.filters;
  const chips = (key: string, options: [string, string][], current: string) =>
    `<div class="ta-wrap ta-mb">${options.map(([v, label]) => chip(label, `set-${key}`, v, current === v)).join('')}</div>`;
  const counts = new Map<string, number>();
  for (const s of spotsOf(state.tripId)) counts.set(areaOfSpot(s), (counts.get(areaOfSpot(s)) ?? 0) + 1);
  const areas = [...counts].sort(compareAreaGroups);
  const areaSelect = areas.length > 1
    ? `<label class="ta-fld"><span>地區</span><select id="ta-f-area"><option value="">全部地區</option>${areas.map(([a, n]) => `<option value="${esc(a)}"${f.area === a ? ' selected' : ''}>${esc(a)}（${n}）</option>`).join('')}</select></label>`
    : '';
  return {
    title: '篩選景點',
    body: `<p class="ta-lab">狀態</p>${chips('status', [['want', '想去'], ['visited', '去過了'], ['all', '全部']], f.status)}
<p class="ta-lab">排進行程了嗎</p>${chips('scheduled', [['all', '不限'], ['out', '還沒排'], ['in', '排好了']], f.scheduled)}${areaSelect}
<button type="button" class="ta-sw" role="switch" aria-checked="${state.showChain}" data-a="chain"><span>地圖上也標出連鎖店</span><i></i></button>
<p class="ta-sub ta-mt8">連鎖店在清單裡一直都在，只是預設不標在地圖上。已排進行程的不受影響。</p>`,
    footer: `<button type="button" class="ta-ghost" data-a="clear-filters">全部清除</button><button type="button" class="ta-main" data-a="sheet-close">看 ${filtered().length} 個景點</button>`,
  };
}

function setFilters(changes: Partial<typeof state.filters>) {
  Object.assign(state.filters, changes);
  render();
}

actions.type = (id) => {
  const next = state.filters.typeId === id ? '' : id;
  state.filters.q = '';
  setFilters({ typeId: next, subId: '' });
};
actions.sub = (id) => setFilters({ subId: state.filters.subId === id ? '' : id });
actions.clearq = () => {
  setFilters({ q: '' });
  const input = $<HTMLInputElement>('#ta-q');
  if (input) {
    input.value = '';
    input.focus();
  }
};
actions.filter = () =>
  openSheet({
    live: true,
    view: filterView,
    mount: (el) => $<HTMLSelectElement>('#ta-f-area', el)?.addEventListener('change', (e) => setFilters({ area: (e.target as HTMLSelectElement).value })),
  });
actions['set-status'] = (v) => setFilters({ status: v as typeof state.filters.status });
actions['set-scheduled'] = (v) => setFilters({ scheduled: v as typeof state.filters.scheduled });
actions['clear-filters'] = () => {
  state.showChain = false;
  setFilters({ ...NO_FILTERS });
};
actions['show-all'] = () => setFilters({ status: 'all' });
actions.chain = () => {
  state.showChain = !state.showChain;
  render();
};
actions.group = () =>
  openSheet({
    view: () => ({
      title: '清單怎麼分組',
      body: menu([
        zonesHere().zones.length > 0 && ['set-group', 'circle-dashed', '依商圈', '走得到的範圍排在一起', 'zone'],
        ['set-group', 'map-pin', '依地區', '同一區的排在一起，適合排行程', 'area'],
        ['set-group', 'category', '依類型', '景點、飲食、購物', 'type'],
        ['set-group', 'tag', '依子類型', '甜點、神社、咖啡廳', 'sub'],
      ]),
    }),
  });
actions['set-group'] = (v) => {
  state.by = v as GroupBy;
  popSheet(1);
  render();
  const panel = $('.ta-panel');
  if (panel) panel.scrollTop = 0;
};
actions['select-mode'] = () => {
  if (state.selection) state.selection = null;
  else {
    state.selection = new Set();
    state.mode = 'list';
    state.currentId = null;
  }
  render();
};
actions.select = (id) => {
  if (!state.selection) return;
  if (!state.selection.delete(id)) state.selection.add(id);
  render();
};
actions.mode = () => {
  state.mode = state.mode === 'map' ? 'list' : 'map';
  render();
  if (state.mode === 'list') scrollToCurrent();
};
actions.uncur = () => {
  state.currentId = null;
  render();
};
actions.fit = () => fitAll();
actions.locate = () => locate();
actions['zoom-in'] = () => zoomBy(1);
actions['zoom-out'] = () => zoomBy(-1);
actions.schedule = (id) => openSchedule([id]);
actions['new-spot'] = () => {
  const q = state.filters.q.trim();
  openSpotForm({ prefill: q ? { name: q } : {} });
};
actions.google = () => openPlaceSearch(state.filters.q.trim());
actions.spot = (id, el) => {
  // 從清單或小卡點另一個景點是「換一個看」；面板裡點附近景點才往上疊
  if (el.isConnected && !el.closest('.ta-layer')) {
    closeSheets();
    el.focus({ preventScroll: true });
  }
  openSpot(id);
  const s = spotById(id);
  if (s && isWide() && s.lat != null) panTo({ lat: Number(s.lat), lng: Number(s.lng) });
};

// 地圖上點一個景點：電腦版直接開詳情，手機版先出小卡
export function selectOnMap(id: string) {
  closeSheets();
  if (isWide()) return actions.spot(id, document.body);
  state.currentId = id;
  render();
}

export function openStack(ids: string[]) {
  openSheet({
    live: true,
    view: () => {
      const spots = ids.map((id) => spotById(id)).filter((s): s is Spot => !!s);
      if (!spots.length) return null;
      return {
        title: `這裡有 ${spots.length} 個景點`,
        flush: true,
        body: spots
          .map((s) => `<button type="button" class="ta-tr" data-a="spot" data-v="${esc(s.id)}"><span>${esc(emojiOf(s))}</span><span><span class="ta-nm">${esc(s.name)}</span><span class="ta-mt">${esc(kindName(s))}</span></span><span></span></button>`)
          .join(''),
      };
    },
  });
}
