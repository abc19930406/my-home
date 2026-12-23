// 「更多」分頁用到的純函式。
import type { Category, Country, Route, Trip, TripCategory } from './types';

// 刪除行程、國家、景點類型、收藏分類：等資料庫外鍵的連動規則查詢確認後才打開
export const DELETE_ENABLED: boolean = false;

// 和相鄰的一個對調後重新編號 0…n-1，只回傳序號有變的
export function reorder(list: Country[], id: string, step: number): { id: string; sort_order: number }[] {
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

// 刪行程時景點可以搬去哪：同國家的排前面，其餘照原順序(傳進來的清單要先排好)
export function moveChoices(list: Trip[], tripId: string): Trip[] {
  const current = list.find((t) => String(t.id) === tripId);
  const others = list.filter((t) => String(t.id) !== tripId);
  const near = (t: Trip) => (current && String(t.country_id) === String(current.country_id) ? 0 : 1);
  return others.sort((a, b) => near(a) - near(b));
}

export interface DeleteImpact {
  days: number;
  stops: number;
  spots: number;
  items: number;
  target: string | null; // 景點搬到哪一趟；null = 一起刪除
}

export function deleteImpactText({ days, stops, spots, items, target }: DeleteImpact): string {
  return [
    `這趟的 ${days} 天、${stops} 站安排、出發日、協作者與地鐵圖分類設定會一起刪掉，找不回來。`,
    items ? `${items} 樣收藏退回一般收藏。` : '',
    !spots ? '' : target ? `${spots} 個景點搬到「${target}」。` : `${spots} 個景點會永久刪除。`,
  ].join('');
}

export const validEmail = (value: string) => /^\S+@\S+\.\S+$/.test(value);

// 這趟行程指定要顯示的地鐵圖分類
export const activeCategories = (rows: TripCategory[], tripId: string) =>
  new Set(rows.filter((r) => String(r.trip_id) === tripId).map((r) => r.category));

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
