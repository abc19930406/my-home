// 景點清單與地圖的篩選、分組規則(TRIP_REDESIGN_SPEC 4.5～4.7)。純函式，不碰畫面。
import { OTHER_AREA } from './area.ts';
import type { Spot } from './types.ts';

export type StatusFilter = 'want' | 'visited' | 'all';
export type ScheduledFilter = 'all' | 'out' | 'in';
export type GroupBy = 'zone' | 'area' | 'type' | 'sub';

export interface Filters {
  q: string;
  typeId: string; // '' = 全部、NO_TYPE = 未分類、MUST = 我的必去
  subId: string;
  status: StatusFilter;
  scheduled: ScheduledFilter;
  area: string;
}

export const NO_TYPE = 'none';
export const NO_ZONE = '不在商圈裡';
export const MUST = 'must';
export const NO_FILTERS: Filters = { q: '', typeId: '', subId: '', status: 'want', scheduled: 'all', area: '' };

export interface SpotInfo {
  area: (s: Spot) => string;
  typeLabel: (s: Spot) => string; // 「🍜 飲食」
  subLabel: (s: Spot) => string; // 沒有子類型回傳 ''
  isScheduled: (s: Spot) => boolean; // 自己排進某一天
  isPlanned: (s: Spot) => boolean; // 自己排進去，或在已排的商圈裡
  zone: (s: Spot) => string; // 不在商圈裡回傳 ''
  isChain: (s: Spot) => boolean;
  isMust: (s: Spot) => boolean; // 自己標的必去
  status: (s: Spot) => 'want' | 'visited'; // 這個身份看到的去過沒
}

// 搜尋時忽略其他篩選條件
export function filterSpots(spots: Spot[], f: Filters, info: SpotInfo): Spot[] {
  const q = f.q.trim().toLowerCase();
  if (q) {
    return spots.filter((s) =>
      [s.name, s.note, s.address, info.area(s), info.subLabel(s), info.typeLabel(s)].join(' ').toLowerCase().includes(q)
    );
  }
  return spots.filter(
    (s) =>
      (f.status === 'all' || info.status(s) === f.status) &&
      (!f.typeId || (f.typeId === MUST ? info.isMust(s) : f.typeId === NO_TYPE ? !s.spot_type_id : String(s.spot_type_id) === f.typeId)) &&
      (!f.subId || String(s.spot_subtype_id) === f.subId) &&
      (!f.area || info.area(s) === f.area) &&
      (f.scheduled === 'all' || info.isPlanned(s) === (f.scheduled === 'in'))
  );
}

export const countActiveFilters = (f: Filters) =>
  Number(f.status !== 'want') + Number(f.scheduled !== 'all') + Number(!!f.area);

// 連鎖店預設不標在地圖上；搜尋中、已排進行程、目前選中的那一個一定標
export function splitForMap(spots: Spot[], info: SpotInfo, options: { showChain: boolean; searching: boolean; currentId: string | null }) {
  const shown: Spot[] = [];
  let hiddenChains = 0;
  for (const s of spots) {
    if (s.lat == null || s.lng == null) continue;
    const keep = options.showChain || options.searching || !info.isChain(s) || info.isScheduled(s) || String(s.id) === options.currentId;
    if (keep) shown.push(s);
    else hiddenChains++;
  }
  return { shown, hiddenChains };
}

// 行程頁從地圖挑：想去的、有座標的、那一天還沒有的；連鎖店的規則和景點頁一樣
export const pickable = (spots: Spot[], inDay: Set<string>, info: SpotInfo, showChain: boolean): Spot[] =>
  splitForMap(
    spots.filter((s) => info.status(s) === 'want' && !inDay.has(String(s.id))),
    info,
    { showChain, searching: false, currentId: null }
  ).shown;

// 組別由多到少，「其他地區」「不在商圈裡」固定最後；同一組裡必去排前面
export function groupSpots(spots: Spot[], by: GroupBy, info: SpotInfo): [string, Spot[]][] {
  const label = (s: Spot) => {
    if (by === 'zone') return info.zone(s) || NO_ZONE;
    if (by === 'area') return info.area(s);
    if (by === 'type') return info.typeLabel(s);
    return info.subLabel(s) || `${info.typeLabel(s)}（沒選子類型）`;
  };
  const groups = new Map<string, Spot[]>();
  for (const s of spots) {
    const key = label(s);
    const list = groups.get(key);
    if (list) list.push(s);
    else groups.set(key, [s]);
  }
  for (const list of groups.values()) list.sort((a, b) => Number(info.isMust(b)) - Number(info.isMust(a)));
  const last = (label: string) => Number(label === OTHER_AREA || label === NO_ZONE);
  return [...groups].sort((a, b) => last(a[0]) - last(b[0]) || b[1].length - a[1].length);
}
