// 行程頁的純函式：日期、整天路線分段、順路建議、排序。測試在 tests/trip/plan.test.mjs。
import { between, type LatLng } from './geo.ts';

const WEEK = '日一二三四五六';
export const DAY_COLORS = ['#B8412A', '#2F6690', '#3F7A55', '#8A5A9E', '#B07A16', '#1F7A7A', '#A03E6B', '#5B5B8C', '#7A5A32'];
export const dayColor = (dayNumber: number) => DAY_COLORS[(dayNumber - 1) % DAY_COLORS.length];

// 出發日是 'YYYY-MM-DD' 純日期，一律當裝置的當地日期，不可經過 toISOString()
function parts(value: string | null | undefined): [number, number, number] | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? '');
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

export function dateOfDay(start: string | null | undefined, dayNumber: number): Date | null {
  const p = parts(start);
  return p ? new Date(p[0], p[1] - 1, p[2] + dayNumber - 1) : null;
}

export const shortDate = (d: Date | null) => (d ? `${d.getMonth() + 1}/${d.getDate()}` : '');
export const fullDate = (d: Date | null) => (d ? `${shortDate(d)}（${WEEK[d.getDay()]}）` : '');

// 今天是第幾天；不在旅行期間(或沒有那一天)回 0。用日曆天相減，不受日光節約影響
export function todayDayNumber(start: string | null | undefined, dayNumbers: number[], now = new Date()): number {
  const p = parts(start);
  if (!p) return 0;
  const n = (Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(p[0], p[1] - 1, p[2])) / 86400000 + 1;
  return dayNumbers.includes(n) ? n : 0;
}

export function formatStay(minutes: number): string {
  return minutes >= 60 ? `${+(minutes / 60).toFixed(1)} 小時` : `${minutes} 分`;
}

// 手機瀏覽器的 Google 地圖連結最多帶 3 個中途點，每段最多 5 站，前一段終點是下一段起點
export function routeSegments<T>(points: T[], size = 5): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < points.length - 1; i += size - 1) out.push(points.slice(i, i + size));
  return out;
}

export function moveItem<T>(list: T[], from: number, to: number): T[] {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

// 一天裡景點和商圈混排。景點照 ids 的新順序放進原本景點佔的位置，商圈留在原位
export function reorderSpots<T extends { id: unknown; spot_id: unknown }>(rows: T[], ids: string[]): T[] {
  const byId = new Map(rows.map((r) => [String(r.id), r]));
  let next = 0;
  return rows.map((r) => (r.spot_id == null ? r : byId.get(ids[next++])!));
}

// 插到第 position 個景點(從 1 起算，不算商圈)的前面；沒給或超過就放最後
export function insertSpotAt<T extends { spot_id: unknown }, N>(rows: T[], made: N, position?: unknown): (T | N)[] {
  const target = position == null ? undefined : rows.filter((r) => r.spot_id != null)[Math.max(0, Number(position) - 1)];
  const at = target ? rows.indexOf(target) : rows.length;
  return [...rows.slice(0, at), made, ...rows.slice(at)];
}

// 順路還可以去：離某一站 1,200 公尺內，由近到遠最多 8 筆；after 是最近的那一站(插在它後面)
export function suggestNearby<S extends LatLng, C extends LatLng>(stops: S[], candidates: C[], radius = 1200, limit = 8) {
  if (!stops.length) return [];
  return candidates
    .map((item) => {
      let after = stops[0];
      let meters = between(after, item);
      for (const stop of stops.slice(1)) {
        const d = between(stop, item);
        if (d < meters) [after, meters] = [stop, d];
      }
      return { item, after, meters };
    })
    .filter((x) => x.meters <= radius)
    .sort((a, b) => a.meters - b.meters)
    .slice(0, limit);
}
