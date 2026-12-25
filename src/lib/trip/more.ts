// 「更多」分頁用到的純函式。
import { sameOwner } from './own-trip.ts';
import type { Category, Route, Trip, TripCategory } from './types';

// 和相鄰的一個對調後重新編號 0…n-1，只回傳序號有變的
export function reorder(list: { id: string; sort_order?: number | null }[], id: string, step: number): { id: string; sort_order: number }[] {
  const next = [...list];
  const from = next.findIndex((c) => String(c.id) === id);
  const to = from + step;
  if (from < 0 || to < 0 || to >= next.length) return [];
  [next[from], next[to]] = [next[to], next[from]];
  return next.flatMap((c, i) => (c.sort_order === i ? [] : [{ id: String(c.id), sort_order: i }]));
}

// 分類自己和它的子分類
export const categoryIds = (categories: Category[], id: string) =>
  categories.filter((c) => String(c.id) === id || String(c.parent_id) === id).map((c) => String(c.id));

// 刪行程時景點可以搬去哪(同一位主人的行程)：同國家的排前面，其餘照原順序(傳進來的清單要先排好)
export function moveChoices(list: Trip[], tripId: string): Trip[] {
  const current = list.find((t) => String(t.id) === tripId);
  const others = list.filter((t) => String(t.id) !== tripId && sameOwner(t, current));
  const near = (t: Trip) => (current && String(t.country_id) === String(current.country_id) ? 0 : 1);
  return others.sort((a, b) => near(a) - near(b));
}

export interface DeleteImpact {
  days: number;
  stops: number;
  spots: number;
  items: number;
  notes: number;
  target: string | null; // 景點搬到哪一趟；null = 一起刪除
  own?: boolean; // 朋友自己的行程，沒有協作者
}

export function deleteImpactText({ days, stops, spots, items, notes, target, own }: DeleteImpact): string {
  return [
    `這趟的 ${days} 天、${stops} 站安排、出發日${own ? '' : '、協作者'}與地鐵圖分類設定會一起刪掉，找不回來。`,
    notes ? `${notes} 則注意事項和附件會永久刪除。` : '',
    items ? `${items} 樣收藏退回一般收藏。` : '',
    !spots ? '' : target ? `${spots} 個景點搬到「${target}」。` : `${spots} 個景點會永久刪除。`,
  ].join('');
}

export const validEmail = (value: string) => /^\S+@\S+\.\S+$/.test(value);

// 這趟行程指定要顯示的地鐵圖分類
export const activeCategories = (rows: TripCategory[], tripId: string) =>
  new Set(rows.filter((r) => String(r.trip_id) === tripId).map((r) => r.category));

// 這張圖改到 next 分類後，舊分類就沒有圖了的話回傳舊分類(引用它的行程和走法要跟著改)
export function emptiedCategory(maps: { id: string; category: string }[], id: string, next: string): string | null {
  const old = maps.find((m) => String(m.id) === id)?.category;
  if (!old || old === next) return null;
  return maps.some((m) => String(m.id) !== id && m.category === old) ? null : old;
}

// 存過的走法依「起點→終點」分組，只留兩端都在清單裡的
export function routesByPair(routes: Route[], spotIds: Set<string>): { from: string; to: string; routes: Route[] }[] {
  const pairs = new Map<string, { from: string; to: string; routes: Route[] }>();
  for (const r of routes) {
    const from = String(r.origin_spot_id);
    const to = String(r.destination_spot_id);
    if (!spotIds.has(from) || !spotIds.has(to)) continue;
    const key = `${from} ${to}`;
    if (!pairs.has(key)) pairs.set(key, { from, to, routes: [] });
    pairs.get(key)!.routes.push(r);
  }
  return [...pairs.values()];
}

// ---- 重新整理 ----

export function updatedText(at: number, now = Date.now()): string {
  if (!at) return '重新讀取最新內容';
  const d = new Date(at);
  const time = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  return d.toDateString() === new Date(now).toDateString() ? `${time} 更新` : `${d.getMonth() + 1}/${d.getDate()} ${time} 更新`;
}

// 頁面用到的程式與樣式檔。檔名帶內容雜湊，出現沒看過的檔名就是網站有新版
export const assetsIn = (html: string): string[] => [...new Set(html.match(/\/_astro\/[^"'\s>]+\.(?:js|css)/g) ?? [])];
export const hasNewAssets = (current: string[], latest: string[]) => latest.some((x) => !current.includes(x));

// 收藏、優惠券、地鐵圖的全部照片。舊資料只有 image_url；舊版 /trip-old 也只改 image_url，兩者對不上時以它為準
export function imagesOf(row: { image_url?: string | null; images?: string[] | null } | null | undefined): string[] {
  if (!row?.image_url) return [];
  return row.images?.includes(row.image_url) ? row.images : [row.image_url];
}
