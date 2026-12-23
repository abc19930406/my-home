// 直線距離相關的純函式。這裡算的一律是直線距離，顯示時不可寫成車程。
import { distanceMeters } from '../spot-import.ts';

export interface LatLng {
  lat: number;
  lng: number;
}

export const between = (a: LatLng, b: LatLng) => distanceMeters(a.lat, a.lng, b.lat, b.lng);

export function formatDistance(meters: number): string {
  if (meters < 950) return `${Math.max(10, Math.round(meters / 10) * 10)} 公尺`;
  return `${(meters / 1000).toFixed(meters < 9950 ? 1 : 0)} 公里`;
}

const median = (values: number[]) => [...values].sort((a, b) => a - b)[values.length >> 1];

// 第一次看一趟行程時要框住哪些點：以中位數位置為中心，「中位距離兩倍」以內。
// 否則東京行會因為御殿場、熱海被拉到整個關東。點很少時全部框進來
export function initialViewPoints<T extends LatLng>(points: T[]): T[] {
  if (points.length <= 12) return points;
  const center = { lat: median(points.map((p) => p.lat)), lng: median(points.map((p) => p.lng)) };
  const radius = median(points.map((p) => between(p, center))) * 2;
  const near = points.filter((p) => between(p, center) <= radius);
  return near.length ? near : points;
}

export function nearby<T extends LatLng>(origin: LatLng, list: T[], radius = 1000, limit = 5) {
  return list
    .map((item) => ({ item, meters: between(origin, item) }))
    .filter((x) => x.meters <= radius)
    .sort((a, b) => a.meters - b.meters)
    .slice(0, limit);
}
