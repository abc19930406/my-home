// /trip-new 的畫面狀態、查詢、網址同步與離線快取。
import { initialSelection, sortTrips } from '../trip-order';
import { areaOf } from './area';
import { canEditTrip, GUEST, type Identity } from './permissions';
import { NO_FILTERS, type Filters, type GroupBy, type SpotInfo } from './spot-filter';
import type { Data, DaySpot, Spot, SpotSubtype, SpotType, Trip, TripDay } from './types';

export type Tab = 'plan' | 'spots' | 'items' | 'more';
const TABS: Tab[] = ['plan', 'spots', 'items', 'more'];
const CACHE_KEY = 'trip-cache-v1';
const HUES = ['#3E6B8A', '#B5642B', '#87507B', '#4C7A5E', '#6F6459'];

export const emptyData = (): Data => ({ countries: [], trips: [], types: [], subtypes: [], spots: [], days: [], daySpots: [] });

export const state = {
  phase: 'loading' as 'loading' | 'ready' | 'failed',
  offline: false,
  data: emptyData(),
  identity: GUEST as Identity,
  tab: 'spots' as Tab,
  tripId: null as string | null,
  day: 0,
  filters: { ...NO_FILTERS } as Filters,
  showChain: false,
  by: 'area' as GroupBy,
  mode: 'map' as 'map' | 'list',
  currentId: null as string | null, // 清單與地圖上標示的景點
  openSpotId: null as string | null, // 詳情開著的景點(寫進網址)
  selection: null as Set<string> | null,
};

let renderer: (fit?: boolean) => void = () => {};
export const setRenderer = (fn: typeof renderer) => (renderer = fn);
export const render = (fit?: boolean) => renderer(fit);

const same = (a: unknown, b: unknown) => String(a) === String(b);

export const trips = () => sortTrips(state.data.trips, state.data.countries);
export const trip = (): Trip | null => state.data.trips.find((t) => same(t.id, state.tripId)) ?? null;
export const tripById = (id: unknown) => state.data.trips.find((t) => same(t.id, id)) ?? null;
export const spotById = (id: unknown): Spot | null => state.data.spots.find((s) => same(s.id, id)) ?? null;
export const spotsOf = (tripId: unknown) => state.data.spots.filter((s) => same(s.trip_id, tripId));
export const daysOf = (tripId: unknown): TripDay[] =>
  state.data.days.filter((d) => same(d.trip_id, tripId)).sort((a, b) => a.day_number - b.day_number);
export const stopsOf = (dayId: unknown): DaySpot[] =>
  state.data.daySpots.filter((x) => same(x.day_id, dayId)).sort((a, b) => a.order_index - b.order_index);
export const canEdit = () => canEditTrip(state.identity, state.tripId);

export function dayNumbersOf(spotId: unknown): number[] {
  return state.data.daySpots
    .filter((x) => same(x.spot_id, spotId))
    .map((x) => state.data.days.find((d) => same(d.id, x.day_id))?.day_number)
    .filter((n): n is number => n != null)
    .sort((a, b) => a - b);
}

export const typeOf = (s: Spot): SpotType | null => state.data.types.find((t) => same(t.id, s.spot_type_id)) ?? null;
export const subtypeOf = (s: Spot): SpotSubtype | null => state.data.subtypes.find((t) => same(t.id, s.spot_subtype_id)) ?? null;
export const typeName = (s: Spot) => typeOf(s)?.name ?? '未分類';
export const kindName = (s: Spot) => subtypeOf(s)?.name ?? typeName(s);
export const emojiOf = (s: Spot) => subtypeOf(s)?.emoji || typeOf(s)?.emoji || '📍';
export const isChain = (s: Spot) => !!(typeOf(s)?.is_chain_store || subtypeOf(s)?.is_chain_store);
export const colorOf = (s: Spot) => HUES[state.data.types.findIndex((t) => same(t.id, s.spot_type_id))] ?? HUES[HUES.length - 1];

const areaCache = new Map<string, string>();
export function areaOfSpot(s: Spot): string {
  const key = s.address ?? '';
  let area = areaCache.get(key);
  if (area === undefined) areaCache.set(key, (area = areaOf(key)));
  return area;
}

export function spotInfo(): SpotInfo {
  const scheduled = new Set(state.data.daySpots.map((x) => String(x.spot_id)));
  return {
    area: areaOfSpot,
    typeLabel: (s) => `${typeOf(s)?.emoji || '📍'} ${typeName(s)}`,
    subLabel: (s) => {
      const sub = subtypeOf(s);
      return sub ? `${sub.emoji || ''} ${sub.name}`.trim() : '';
    },
    isScheduled: (s) => scheduled.has(String(s.id)),
    isChain,
  };
}

// ---- 寫入成功後更新手上的資料 ----

export function upsertSpots(list: Spot[]) {
  for (const spot of list) {
    const i = state.data.spots.findIndex((s) => same(s.id, spot.id));
    if (i < 0) state.data.spots.push(spot);
    else state.data.spots[i] = spot;
  }
}

export function removeSpots(ids: string[]) {
  const gone = new Set(ids.map(String));
  state.data.spots = state.data.spots.filter((s) => !gone.has(String(s.id)));
  state.data.daySpots = state.data.daySpots.filter((x) => !gone.has(String(x.spot_id)));
  if (state.currentId && gone.has(state.currentId)) state.currentId = null;
}

export const removeDaySpots = (ids: string[]) => {
  const gone = new Set(ids.map(String));
  state.data.daySpots = state.data.daySpots.filter((x) => !gone.has(String(x.id)));
};

// 放回剛移出的安排時不帶原本的 id，讓資料庫重新編號
export const asNewRows = (rows: DaySpot[]) => rows.map(({ id: _id, created_at: _created, ...rest }) => rest as Partial<DaySpot>);

// 換行程時重設搜尋、篩選、選取、選中的景點(TRIP_REDESIGN_SPEC 4.1)
export function setTrip(id: string | null) {
  state.tripId = id;
  state.day = 0;
  state.filters = { ...NO_FILTERS };
  state.showChain = false;
  state.currentId = null;
  state.openSpotId = null;
  state.selection = null;
}

// ---- 網址：/trip-new?trip=<id>&tab=&day=&spot= ----

export function readUrl() {
  const p = new URLSearchParams(window.location.search);
  const tab = p.get('tab') as Tab;
  return { tripId: p.get('trip'), tab: TABS.includes(tab) ? tab : null, day: Number(p.get('day')) || 0, spotId: p.get('spot') };
}

export function writeUrl() {
  if (state.phase === 'loading') return;
  const p = new URLSearchParams();
  if (state.tripId) p.set('trip', String(state.tripId));
  p.set('tab', state.tab);
  if (state.day) p.set('day', String(state.day));
  if (state.openSpotId) p.set('spot', String(state.openSpotId));
  // OAuth 導回時的 #access_token 要等 supabase 讀走，不可先抹掉
  window.history.replaceState(window.history.state, '', `${window.location.pathname}?${p}${window.location.hash}`);
}

// 參數無效時退回預設，不顯示錯誤
export function applyUrl(url: ReturnType<typeof readUrl>) {
  const tripId = tripById(url.tripId)?.id ?? initialSelection(trips(), state.data.countries).tripId;
  setTrip(tripId ? String(tripId) : null);
  state.tab = url.tab ?? 'spots';
  state.day = daysOf(tripId).some((d) => d.day_number === url.day) ? url.day : 0;
  const spot = spotById(url.spotId);
  state.openSpotId = spot && same(spot.trip_id, tripId) ? String(spot.id) : null;
  state.currentId = state.openSpotId;
}

// ---- 離線快取：只存公開內容，不公開的景點不存 ----

export function saveCache() {
  try {
    const spots = state.data.spots.filter((s) => s.is_private !== true);
    localStorage.setItem(CACHE_KEY, JSON.stringify({ ...state.data, spots }));
  } catch {
    // 容量不足或瀏覽器禁用儲存時略過
  }
}

export function readCache(): Data | null {
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
    return cached?.trips && cached?.spots ? { ...emptyData(), ...cached } : null;
  } catch {
    return null;
  }
}

export function clearCache() {
  try {
    localStorage.removeItem(CACHE_KEY);
  } catch {
    // 同上
  }
}
