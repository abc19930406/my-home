// /trip 的畫面狀態、查詢、網址同步與離線快取。
import { initialSelection, sortTrips } from '../trip-order';
import { areaOf } from './area';
import { myMarks, myMustIds, statusFor, tracksOwn as tracksOwnFor } from './marks';
import { isHostTrip } from './own-trip';
import { canEditTrip, GUEST, keepsOwnVisits, type Identity } from './permissions';
import { todayDayNumber } from './plan';
import { NO_FILTERS, type Filters, type GroupBy, type SpotInfo } from './spot-filter';
import type { Data, DaySpot, Route, Spot, SpotMark, SpotSubtype, SpotType, Trip, TripDay, Zone } from './types';
import { spotPoint, zoneBook, zonePoint, type Mood, type ZoneBook } from './zone';
import type { LatLng } from './geo';

export type Tab = 'plan' | 'spots' | 'items' | 'more';
const TABS: Tab[] = ['plan', 'spots', 'items', 'more'];
const CACHE_KEY = 'trip-cache-v2';
const OLD_CACHE_KEYS = ['trip-cache-v1'];
const HUES = ['#3E6B8A', '#B5642B', '#87507B', '#4C7A5E', '#6F6459'];

export const emptyData = (): Data => ({ countries: [], trips: [], types: [], subtypes: [], spots: [], days: [], daySpots: [], zones: [], routes: [], schedules: {}, shelf: null, resources: null, notes: null, marks: null });

export const state = {
  phase: 'loading' as 'loading' | 'ready' | 'failed',
  offline: false,
  data: emptyData(),
  loadedAt: 0, // 上次從伺服器讀到資料的時間
  identity: GUEST as Identity,
  tab: 'spots' as Tab,
  tripId: null as string | null,
  day: 0, // 行程頁：0 是總覽
  planMap: true, // 手機的行程頁地圖可以收起來
  picking: false, // 行程頁正在從地圖挑景點
  filters: { ...NO_FILTERS } as Filters,
  showChain: false,
  by: null as GroupBy | null, // null = 還沒選過，照 groupBy() 的預設
  mode: 'map' as 'map' | 'list',
  currentId: null as string | null, // 清單與地圖上標示的景點
  openSpotId: null as string | null, // 詳情開著的景點(寫進網址)
  selection: null as Set<string> | null,
  zoneId: null as string | null, // 行程頁正在看的商圈(寫進網址)
  zoneFrom: 'plan' as Tab, // 從哪個分頁打開的，關掉時回去
  mood: 'all' as Mood,
  draft: null as ZoneDraft | null, // 站長正在新增或調整的商圈
  // 收藏分頁
  items: freshItems(),
  itemView: 'album' as 'album' | 'buy',
};

export interface ZoneDraft {
  id: string | null; // null = 新增
  countryId: string;
  name: string;
  at: LatLng | null;
  radius: number;
  dirty: boolean;
}

// scope：'trip' 這趟＋一般、'all' 這國全部、'general' 只看一般、'c:<國家 id>' 其他國家
export function freshItems() {
  return { scope: 'trip', q: '', cat: '', sub: '', recommend: false, who: 'me', showBought: false };
}

let renderer: (fit?: boolean) => void = () => {};
export const setRenderer = (fn: typeof renderer) => (renderer = fn);
export const render = (fit?: boolean) => renderer(fit);

const same = (a: unknown, b: unknown) => String(a) === String(b);

export const trips = () => sortTrips(state.data.trips, state.data.countries);
// 站長自己的行程，不含朋友分享來的
export const hostTrips = () => trips().filter(isHostTrip);
export const trip = (): Trip | null => state.data.trips.find((t) => same(t.id, state.tripId)) ?? null;
export const tripById = (id: unknown) => state.data.trips.find((t) => same(t.id, id)) ?? null;
export const spotById = (id: unknown): Spot | null => state.data.spots.find((s) => same(s.id, id)) ?? null;
export const spotsOf = (tripId: unknown) => state.data.spots.filter((s) => same(s.trip_id, tripId));
export const daysOf = (tripId: unknown): TripDay[] =>
  state.data.days.filter((d) => same(d.trip_id, tripId)).sort((a, b) => a.day_number - b.day_number);
// 那一天的全部安排，含商圈。寫入順序時用這個
export const rowsOf = (dayId: unknown): DaySpot[] =>
  state.data.daySpots.filter((x) => same(x.day_id, dayId)).sort((a, b) => a.order_index - b.order_index);
// 只有固定的點
export const stopsOf = (dayId: unknown): DaySpot[] => rowsOf(dayId).filter((x) => x.spot_id != null);
export const nextIndex = (dayId: unknown): number => Math.max(-1, ...rowsOf(dayId).map((x) => x.order_index)) + 1;

// ---- 商圈 ----

export const zoneById = (id: unknown): Zone | null => state.data.zones.find((z) => same(z.id, id)) ?? null;
export const zonesOfCountry = (countryId: unknown): Zone[] => (countryId ? state.data.zones.filter((z) => same(z.country_id, countryId)) : []);
// 每次都由座標重算，畫一次畫面只要呼叫一次
export const zonesHere = (tripId: unknown = state.tripId): ZoneBook => zoneBook(spotsOf(tripId), zonesOfCountry(tripById(tripId)?.country_id), isLodging);
export const zoneDays = (zoneId: unknown, tripId: unknown = state.tripId): number[] =>
  daysOf(tripId).filter((d) => rowsOf(d.id).some((x) => same(x.zone_id, zoneId))).map((d) => d.day_number);

// 一站的名稱與位置，景點和商圈共用。null 是讀不到(不公開的景點)
export interface Stop {
  id: string;
  name: string;
  at: LatLng | null;
  spot: Spot | null;
  zone: Zone | null;
}
export function stopOf(x: DaySpot): Stop | null {
  if (x.zone_id != null) {
    const zone = zoneById(x.zone_id);
    return { id: String(x.zone_id), name: zone?.name ?? '商圈', at: zone && zonePoint(zone), spot: null, zone };
  }
  const spot = spotById(x.spot_id);
  return spot && { id: String(spot.id), name: spot.name, at: spotPoint(spot), spot, zone: null };
}
// 「2 個商圈、1 個固定的點」；沒有商圈時維持「3 站」
export function stopCount(rows: DaySpot[]): string {
  const zones = rows.filter((x) => x.zone_id != null).length;
  const spots = rows.length - zones;
  return !zones ? `${spots} 站` : `${zones} 個商圈${spots ? `、${spots} 個固定的點` : ''}`;
}

export const canEdit = () => canEditTrip(state.identity, trip());
export const startDateOf = (tripId: unknown): string => state.data.schedules[String(tripId)] ?? '';
export const todayOf = (tripId: unknown): number => todayDayNumber(startDateOf(tripId), daysOf(tripId).map((d) => d.day_number));
export function setStartDate(tripId: string, value: string) {
  if (value) state.data.schedules[tripId] = value;
  else delete state.data.schedules[tripId];
}

// 兩站之間存的走法(有方向)
export const routesBetween = (from: unknown, to: unknown): Route[] =>
  state.data.routes
    .filter((r) => same(r.origin_spot_id, from) && same(r.destination_spot_id, to))
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || String(a.created_at ?? '').localeCompare(String(b.created_at ?? '')));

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
export const isLodging = (s: Spot) => !!typeOf(s)?.is_lodging;
export const colorOf = (s: Spot) => HUES[state.data.types.findIndex((t) => same(t.id, s.spot_type_id))] ?? HUES[HUES.length - 1];

const areaCache = new Map<string, string>();
export function areaOfSpot(s: Spot): string {
  const key = s.address ?? '';
  let area = areaCache.get(key);
  if (area === undefined) areaCache.set(key, (area = areaOf(key)));
  return area;
}

// ---- 必去與去過 ----

let mine: { marks: SpotMark[] | null; userId: string | null; map: Map<string, SpotMark> } | null = null;
// 自己標在這個景點上的。marks 每次寫入都換新陣列，沒換就不重建
export function mineOn(spotId: unknown): SpotMark | null {
  const { marks } = state.data;
  const { userId } = state.identity;
  if (mine?.marks !== marks || mine.userId !== userId) mine = { marks, userId, map: myMarks(marks, userId) };
  return mine.map.get(String(spotId)) ?? null;
}
export const tracksOwn = (s: Spot) => tracksOwnFor(state.identity, tripById(s.trip_id), mineOn(s.id));
// 去過沒的唯一入口，各畫面不可自己讀 spots.status
export const statusOf = (s: Spot) => statusFor(tracksOwn(s), s, mineOn(s.id));
// 時間軸上這一站打勾了沒。各記各的人看自己的去過，商圈沒有個人紀錄所以不打勾；其他人看共用的 is_done
export function stopDone(x: DaySpot): boolean {
  const s = x.zone_id == null ? spotById(x.spot_id) : null;
  if (s && tracksOwn(s)) return statusOf(s) === 'visited';
  return !keepsOwnVisits(state.identity, trip()) && !!x.is_done;
}

// 沒有任何商圈的行程一律依地區
export function groupBy(book: ZoneBook = zonesHere()): GroupBy {
  const by = state.by ?? 'zone';
  return by === 'zone' && !book.zones.length ? 'area' : by;
}

export function spotInfo(book: ZoneBook = zonesHere()): SpotInfo {
  // 排進這趟的商圈，裡面的景點都視為有安排
  const covered = new Set(book.zones.filter((z) => zoneDays(z.id).length).flatMap((z) => book.spots(z.id).map((s) => String(s.id))));
  const scheduled = new Set(state.data.daySpots.filter((x) => x.spot_id != null).map((x) => String(x.spot_id)));
  const must = myMustIds(state.data.marks, state.identity.userId);
  return {
    area: areaOfSpot,
    typeLabel: (s) => `${typeOf(s)?.emoji || '📍'} ${typeName(s)}`,
    subLabel: (s) => {
      const sub = subtypeOf(s);
      return sub ? `${sub.emoji || ''} ${sub.name}`.trim() : '';
    },
    isScheduled: (s) => scheduled.has(String(s.id)),
    isPlanned: (s) => scheduled.has(String(s.id)) || covered.has(String(s.id)),
    zone: (s) => book.of(s)?.name ?? '',
    isMust: (s) => must.has(String(s.id)),
    status: statusOf,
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
  state.data.routes = state.data.routes.filter((r) => !gone.has(String(r.origin_spot_id)) && !gone.has(String(r.destination_spot_id)));
  state.data.marks = state.data.marks?.filter((m) => !gone.has(String(m.spot_id))) ?? null;
  if (state.currentId && gone.has(state.currentId)) state.currentId = null;
}

export const removeDaySpots = (ids: string[]) => {
  const gone = new Set(ids.map(String));
  state.data.daySpots = state.data.daySpots.filter((x) => !gone.has(String(x.id)));
};

export function upsertDaySpots(rows: DaySpot[]) {
  const byId = new Map(rows.map((r) => [String(r.id), r]));
  state.data.daySpots = state.data.daySpots.map((x) => byId.get(String(x.id)) ?? x);
}

// 放回剛移出的安排時不帶原本的 id，讓資料庫重新編號
export const asNewRows = (rows: DaySpot[]) => rows.map(({ id: _id, created_at: _created, ...rest }) => rest as Partial<DaySpot>);

// 換行程時重設搜尋、篩選、選取、選中的景點(TRIP_REDESIGN_SPEC 4.1)
export function setTrip(id: string | null) {
  state.tripId = id;
  state.day = todayOf(id); // 旅行期間直接看當天，其他時候是總覽
  state.filters = { ...NO_FILTERS };
  state.showChain = false;
  state.picking = false;
  state.currentId = null;
  state.openSpotId = null;
  state.selection = null;
  state.zoneId = null;
  state.draft = null;
  state.items = freshItems(); // 收藏跟著行程換
}

// ---- 網址：/trip?trip=<id>&tab=&day=&zone=&spot= ----

export function readUrl() {
  const p = new URLSearchParams(window.location.search);
  const tab = p.get('tab') as Tab;
  return { tripId: p.get('trip'), tab: TABS.includes(tab) ? tab : null, day: p.has('day') ? Number(p.get('day')) || 0 : null, spotId: p.get('spot'), zoneId: p.get('zone') };
}

export function writeUrl() {
  if (state.phase === 'loading') return;
  const p = new URLSearchParams();
  if (state.tripId) p.set('trip', String(state.tripId));
  p.set('tab', state.tab);
  // 行程頁連總覽(0)也記下來，重新整理才會停在原位
  if (state.tab === 'plan' || state.day) p.set('day', String(state.day));
  if (state.tab === 'plan' && state.zoneId) p.set('zone', state.zoneId);
  if (state.openSpotId) p.set('spot', String(state.openSpotId));
  // OAuth 導回時的 #access_token 要等 supabase 讀走，不可先抹掉
  window.history.replaceState(window.history.state, '', `${window.location.pathname}?${p}${window.location.hash}`);
}

// 參數無效時退回預設，不顯示錯誤
export function applyUrl(url: ReturnType<typeof readUrl>) {
  const tripId = tripById(url.tripId)?.id ?? initialSelection(trips(), state.data.countries).tripId;
  setTrip(tripId ? String(tripId) : null); // 會先把 day 設成今天(不在旅行期間是總覽)
  // 沒指定分頁(規格 3.2)：有天數或可以編輯就開行程，其他人開景點
  state.tab = url.tab ?? (daysOf(tripId).length || canEdit() ? 'plan' : 'spots');
  if (url.day != null) state.day = daysOf(tripId).some((d) => d.day_number === url.day) ? url.day : 0;
  const zone = zoneById(url.zoneId);
  state.zoneId = state.tab === 'plan' && zone && same(zone.country_id, tripById(tripId)?.country_id) ? String(zone.id) : null;
  const spot = spotById(url.spotId);
  state.openSpotId = spot && same(spot.trip_id, tripId) ? String(spot.id) : null;
  state.currentId = state.openSpotId;
}

// ---- 離線快取：只存公開內容，不公開的景點不存 ----

export function saveCache() {
  try {
    for (const key of OLD_CACHE_KEYS) localStorage.removeItem(key);
    const spots = state.data.spots.filter((s) => s.is_private !== true);
    // 不存出發日；走法的說明可能提到住宿，兩端都是公開景點的才存
    const open = new Set(spots.map((s) => String(s.id)));
    const routes = state.data.routes.filter((r) => open.has(String(r.origin_spot_id)) && open.has(String(r.destination_spot_id)));
    // 收藏只留自己的想買紀錄，朋友的名字與想買不存
    const shelf = state.data.shelf && {
      ...state.data.shelf,
      wishes: state.data.shelf.wishes.filter((w) => w.user_id === state.identity.userId),
      friends: {},
    };
    localStorage.setItem(CACHE_KEY, JSON.stringify({ ...state.data, spots, routes, schedules: {}, shelf, notes: state.data.notes?.filter((n) => !n.is_private) ?? null, marks: null }));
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
    for (const key of [CACHE_KEY, ...OLD_CACHE_KEYS]) localStorage.removeItem(key);
  } catch {
    // 同上
  }
}
