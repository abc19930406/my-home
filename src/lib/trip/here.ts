// 「我在這裡」的純函式(ZONE_SPEC 2.3、3.4)。距離都是直線。測試在 tests/trip/here.test.mjs。
import { between, type LatLng } from './geo.ts';
import type { Spot, Zone } from './types.ts';
import { spotPoint, zonePoint } from './zone.ts';

export const FIRST = 6; // 必去以外先給幾個
const FAR = 1500; // 離商圈邊緣超過這麼遠，依距離排沒有意義
const COARSE = 1000; // 誤差超過這麼多，不知道哪一家比較近

export interface Fix {
  at: LatLng;
  accuracy: number; // 誤差(公尺)
}

// near 才依距離重排。outside 是離商圈邊緣幾公尺，在範圍裡是 0
export function placement(fix: Fix, zone: Zone): { kind: 'near' | 'far' | 'coarse'; outside: number } {
  const outside = Math.max(0, between(fix.at, zonePoint(zone)) - zone.radius_m);
  // 誤差再大也確定很遠時，照樣說很遠
  if (fix.accuracy > COARSE && outside - fix.accuracy <= FAR) return { kind: 'coarse', outside };
  return { kind: outside > FAR ? 'far' : 'near', outside };
}

export const metersTo = (at: LatLng, s: Spot): number => {
  const point = spotPoint(s);
  return point ? between(at, point) : Infinity;
};

export const nearestFirst = (spots: Spot[], at: LatLng): Spot[] =>
  spots.map((s) => [s, metersTo(at, s)] as const).sort((a, b) => a[1] - b[1]).map(([s]) => s);
