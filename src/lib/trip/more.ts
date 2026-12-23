// 「更多」分頁用到的純函式。
import type { Trip } from './types';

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
