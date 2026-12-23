// 收藏的寫入：想買(愛心與數量)、刪除品項。
// 站長的想買記在 japan_items；其他人記在 wishlist_items(TRIP_REDESIGN_SPEC 4.9、4.10)。
import { deleteItem, deleteWish, insertWish, updateItems, updateWish } from './data';
import { myQty, myWish, othersOf } from './items';
import { canWish } from './permissions';
import { closeSheets, confirmSheet, toast } from './sheet';
import { state } from './store';
import type { Item, Wish } from './types';
import { actions } from './ui';
import { itemById } from './view-items';
import { offlineBlocked, runWrite } from './write';

const same = (a: unknown, b: unknown) => String(a) === String(b);
export const viewer = () => ({ userId: state.identity.userId, isAdmin: state.identity.isAdmin });
export const qtyOf = (item: Item) => (state.data.shelf ? myQty(item, state.data.shelf.wishes, viewer()) : 0);

export function upsertItems(rows: Item[]) {
  const shelf = state.data.shelf;
  if (!shelf) return;
  for (const row of rows) {
    const i = shelf.items.findIndex((x) => same(x.id, row.id));
    if (i < 0) shelf.items.unshift(row);
    else shelf.items[i] = row;
  }
}

function setWishRow(itemId: unknown, row: Wish | null) {
  const shelf = state.data.shelf!;
  shelf.wishes = shelf.wishes.filter((w) => !(same(w.japan_item_id, itemId) && w.user_id === state.identity.userId));
  if (row) shelf.wishes.push(row);
}

// 把自己的想買數量寫成 qty(0 = 從清單拿掉)。回傳復原用的函式，沒寫成回 null
async function writeQty(id: string, qty: number, button?: HTMLElement): Promise<(() => Promise<boolean>) | null> {
  const item = itemById(id);
  const { userId, email, name, isAdmin } = state.identity;
  if (!item || !userId) return null;

  if (isAdmin) {
    const before = { owner_wishlist: !!item.owner_wishlist, owner_quantity: item.owner_quantity || 1, purchased_at: item.purchased_at ?? null };
    // 重新加回清單時清掉舊的「買到了」，否則一加進去就被當成買到而藏起來
    const changes = !qty
      ? { owner_wishlist: false, owner_quantity: 1 }
      : item.owner_wishlist
        ? { owner_quantity: qty }
        : { owner_wishlist: true, owner_quantity: qty, purchased_at: null };
    const ok = await runWrite('更新想買清單', async () => upsertItems(await updateItems([id], changes)), button);
    return ok ? () => runWrite('復原', async () => upsertItems(await updateItems([id], before))) : null;
  }

  const old = myWish(state.data.shelf!.wishes, id, userId);
  const apply = async (next: number) => {
    const exists = myWish(state.data.shelf!.wishes, id, userId);
    if (!next) {
      if (exists) await deleteWish(id, userId);
      setWishRow(id, null);
    } else if (exists) {
      setWishRow(id, await updateWish(id, userId, { quantity: next }));
    } else {
      setWishRow(id, await insertWish({ japan_item_id: id, user_id: userId, user_email: email, user_name: name, quantity: next }));
    }
  };
  const before = old ? old.quantity || 1 : 0;
  const ok = await runWrite('更新想買清單', () => apply(qty), button);
  return ok ? () => runWrite('復原', () => apply(before)) : null;
}

async function setQty(id: string, qty: number, button: HTMLElement | undefined, message: string) {
  const undo = await writeQty(id, qty, button);
  if (undo) toast(message, () => void undo());
}

actions.wish = (id, el) => {
  if (!state.identity.userId) return actions.login('', el);
  if (offlineBlocked()) return;
  const item = itemById(id);
  if (!item) return;
  const has = qtyOf(item);
  if (!has && !canWish(state.identity, item)) return;
  void setQty(id, has ? 0 : 1, el, has ? '從想買清單拿掉' : '加進想買清單');
};

function step(id: string, by: number, el: HTMLElement) {
  const item = itemById(id);
  if (!item || offlineBlocked()) return;
  const next = Math.max(0, qtyOf(item) + by);
  void setQty(id, next, el, next ? `改成 ${next} 個` : '從想買清單拿掉');
}
actions['qty-up'] = (id, el) => step(id, 1, el);
actions['qty-down'] = (id, el) => step(id, -1, el);

actions['item-delete'] = (id) => {
  const item = itemById(id);
  if (!item || offlineBlocked()) return;
  const others = state.identity.isAdmin ? othersOf(state.data.shelf!.wishes, id, state.identity.userId).length : 0;
  confirmSheet({
    title: `刪除「${item.name}」？`,
    message: `刪掉就找不回來了。${others ? `有 ${others} 位朋友標了想買，他們的紀錄會一起刪掉。` : ''}`,
    confirm: '刪除品項',
    run: () =>
      void runWrite('刪除品項', async () => {
        await deleteItem(id);
        const shelf = state.data.shelf!;
        shelf.items = shelf.items.filter((x) => !same(x.id, id));
        shelf.wishes = shelf.wishes.filter((w) => !same(w.japan_item_id, id));
      }).then((ok) => {
        if (!ok) return;
        closeSheets();
        toast('刪除了一個品項');
      }),
  });
};
