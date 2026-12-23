// 收藏的純函式：範圍、搜尋、分類、想買數量與分組(TRIP_REDESIGN_SPEC 4.9、4.10)。
import type { Category, Item, Wish } from './types';

const same = (a: unknown, b: unknown) => String(a) === String(b);

export interface ItemFilters {
  scope: string; // 'trip' | 'all' | 'general' | 'c:<國家 id>'
  q: string;
  cat: string;
  sub: string;
  recommend: boolean;
}

export const RECOMMENDED = '網友推薦'; // 探索日本收進來的品項用備註標記

export const scopeCountry = (scope: string, tripCountry: unknown): string =>
  scope.startsWith('c:') ? scope.slice(2) : String(tripCountry);

export function inScope(items: Item[], scope: string, tripId: unknown, tripCountry: unknown): Item[] {
  const country = scopeCountry(scope, tripCountry);
  return items.filter(
    (i) =>
      same(i.country_id, country) &&
      (scope === 'trip' ? !i.trip_id || same(i.trip_id, tripId) : scope === 'general' ? !i.trip_id : true)
  );
}

export const categoryOf = (cats: Category[], id: unknown) => cats.find((c) => same(c.id, id)) ?? null;

export function rootOf(cats: Category[], id: unknown): Category | null {
  const c = categoryOf(cats, id);
  return c?.parent_id == null ? c : categoryOf(cats, c.parent_id);
}

export function categoryLabel(cats: Category[], id: unknown): string {
  const c = categoryOf(cats, id);
  if (!c) return '未分類';
  const parent = c.parent_id == null ? null : categoryOf(cats, c.parent_id);
  return parent ? `${parent.name}・${c.name}` : c.name;
}

export function filterItems(items: Item[], f: ItemFilters, cats: Category[]): Item[] {
  const q = f.q.trim().toLowerCase();
  return items.filter((i) => {
    if (f.recommend && i.note !== RECOMMENDED) return false;
    if (f.sub) {
      if (!same(i.category_id, f.sub)) return false;
    } else if (f.cat && !same(rootOf(cats, i.category_id)?.id, f.cat)) return false;
    return !q || `${i.name}\n${i.note ?? ''}`.toLowerCase().includes(q);
  });
}

// ---- 想買 ----

export interface Viewer {
  userId: string | null;
  isAdmin: boolean;
}

export const myWish = (wishes: Wish[], itemId: unknown, userId: string | null) =>
  wishes.find((w) => same(w.japan_item_id, itemId) && w.user_id === userId) ?? null;

// 自己想買幾個(0 = 不在清單上)。站長記在品項上，其他人記在 wishlist_items
export function myQty(item: Item, wishes: Wish[], viewer: Viewer): number {
  if (viewer.isAdmin) return item.owner_wishlist ? item.owner_quantity || 1 : 0;
  const w = myWish(wishes, item.id, viewer.userId);
  return w ? w.quantity || 1 : 0;
}

// 站長看的：朋友託買
export const othersOf = (wishes: Wish[], itemId: unknown, userId: string | null) =>
  wishes.filter((w) => same(w.japan_item_id, itemId) && w.user_id !== userId);

// who：'me' 我要買的、'all' 含朋友託買、其他是某位朋友的 user_id。只有站長能切換
export function needQty(item: Item, wishes: Wish[], viewer: Viewer, who: string): number {
  const mine = myQty(item, wishes, viewer);
  if (!viewer.isAdmin || who === 'me') return mine;
  const others = othersOf(wishes, item.id, viewer.userId).filter((w) => who === 'all' || w.user_id === who);
  const sum = others.reduce((n, w) => n + (w.quantity || 1), 0);
  return who === 'all' ? mine + sum : sum;
}

// 依「主分類・子分類」分組，品項多的組在前面
export function groupByCategory(items: Item[], cats: Category[]): [string, Item[]][] {
  const groups = new Map<string, Item[]>();
  for (const i of items) {
    const label = categoryLabel(cats, i.category_id);
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label)!.push(i);
  }
  return [...groups].sort((a, b) => b[1].length - a[1].length);
}
