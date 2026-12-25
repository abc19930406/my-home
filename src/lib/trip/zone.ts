// 商圈的純函式：景點屬於哪一區、現在想做什麼(ZONE_SPEC 第 2 章)。測試在 tests/trip/zone.test.mjs。
// 歸屬不存進資料庫，一律由座標即時計算；距離都是直線。
import { between, type LatLng } from './geo.ts';
import type { Spot, Zone } from './types.ts';

export const MIN_RADIUS = 300;
export const MAX_RADIUS = 6000;

export const zonePoint = (z: Zone): LatLng => ({ lat: Number(z.lat), lng: Number(z.lng) });
export const spotPoint = (s: Pick<Spot, 'lat' | 'lng'> | null): LatLng | null =>
  s && s.lat != null && s.lng != null ? { lat: Number(s.lat), lng: Number(s.lng) } : null;

// 範圍包含這個景點的商圈之中，中心最近的那一個
export function zoneOf(spot: Pick<Spot, 'lat' | 'lng'>, zones: Zone[]): Zone | null {
  const at = spotPoint(spot);
  if (!at) return null;
  let found: Zone | null = null;
  let nearest = Infinity;
  for (const zone of zones) {
    const meters = between(at, zonePoint(zone));
    if (meters <= zone.radius_m && meters < nearest) [found, nearest] = [zone, meters];
  }
  return found;
}

export interface ZoneBook {
  zones: Zone[]; // 至少有一個景點的商圈，多的在前
  of: (s: Spot) => Zone | null;
  spots: (zoneId: unknown) => Spot[]; // 不含住宿與不公開的
}

// 一趟行程的景點分到各區。hidden 是不列進商圈的景點(住宿)
export function zoneBook(spots: Spot[], zones: Zone[], hidden: (s: Spot) => boolean): ZoneBook {
  const owner = new Map<string, Zone | null>();
  const lists = new Map<string, Spot[]>();
  for (const spot of spots) {
    const zone = zoneOf(spot, zones);
    owner.set(String(spot.id), zone);
    if (!zone || spot.is_private || hidden(spot)) continue;
    const list = lists.get(String(zone.id));
    if (list) list.push(spot);
    else lists.set(String(zone.id), [spot]);
  }
  const count = (z: Zone) => lists.get(String(z.id))?.length ?? 0;
  return {
    zones: zones.filter(count).sort((a, b) => count(b) - count(a)),
    of: (s) => owner.get(String(s.id)) ?? null,
    spots: (zoneId) => lists.get(String(zoneId)) ?? [],
  };
}

// ---- 現在想做什麼 ----

export type Mood = 'all' | 'eat' | 'cafe' | 'shop' | 'see';
export const MOODS: [Mood, string, string][] = [
  ['all', '全部', 'layout-grid'],
  ['eat', '吃飯', 'soup'],
  ['cafe', '咖啡甜點', 'coffee'],
  ['shop', '逛街', 'shopping-bag'],
  ['see', '景點', 'camera'],
];
const CAFE = ['甜點', '咖啡廳', '飲料'];

// 依名稱對應；站長改了類型名稱時對不到，只出現在「全部」
export function moodOf(type: string, sub: string): Mood | null {
  if (CAFE.includes(sub)) return 'cafe';
  if (type === '飲食') return 'eat';
  if (type === '購物') return 'shop';
  return type === '景點' ? 'see' : null;
}

// 圓的上下左右四個端點，決定地圖視野用
export function circleEdges({ lat, lng }: LatLng, radius: number): LatLng[] {
  const dLat = radius / 111320;
  const dLng = dLat / Math.max(0.01, Math.cos((lat * Math.PI) / 180));
  return [
    { lat: lat + dLat, lng },
    { lat: lat - dLat, lng },
    { lat, lng: lng + dLng },
    { lat, lng: lng - dLng },
  ];
}
