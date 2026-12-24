// 收藏品項詳情(TRIP_REDESIGN_SPEC 4.9)。
import { safeHttpUrl } from '../escape-html';
import { categoryLabel, othersOf } from './items';
import { qtyOf } from './item-actions';
import { imagesOf } from './more';
import { canEditItem, canWish } from './permissions';
import { thumbs } from './photos';
import { openSheet } from './sheet';
import { state, tripById } from './store';
import type { Item, Wish } from './types';
import { actions, esc, icon, linkify } from './ui';
import { itemById, itemImage } from './view-items';

function detailView(id: string) {
  const shelf = state.data.shelf;
  const item = itemById(id);
  if (!shelf || !item) return null;
  const trip = item.trip_id ? tripById(item.trip_id) : null;
  const photo = safeHttpUrl(item.image_url)
    ? `<button type="button" class="ta-bigpic" data-a="item-photo" data-v="${esc(item.id)}" aria-label="放大照片">${itemImage(item)}</button>`
    : `<div class="ta-bigpic">${itemImage(item)}</div>`;
  const more = thumbs(imagesOf(item).slice(1));
  return {
    title: item.name,
    body: `${photo}${more && `<div class="ta-mt8">${more}</div>`}<div class="ta-wrap ta-pills ta-mt8"><span class="ta-pill ta-g">${esc(categoryLabel(shelf.categories, item.category_id))}</span>
<span class="ta-pill ta-g">${esc(trip ? trip.name : '一般收藏')}</span>${item.purchased_at ? `<span class="ta-pill ta-ok">${icon('check')}買到了</span>` : ''}</div>
${item.note ? `<p class="ta-note ta-mt8">${linkify(item.note)}</p>` : ''}
${wantHtml(item)}${friendsHtml(item)}`,
    footer: canEditItem(state.identity, item)
      ? `<button type="button" class="ta-ghost" data-a="item-delete" data-v="${esc(item.id)}">${icon('trash')}刪除</button><button type="button" class="ta-ghost" data-a="item-edit" data-v="${esc(item.id)}">${icon('pencil')}編輯</button>`
      : undefined,
  };
}

// 數量加減；權限被收回的只能整個拿掉
export function stepper(item: Item) {
  const id = esc(item.id);
  const qty = qtyOf(item);
  if (!canWish(state.identity, item)) return `<button type="button" class="ta-ghost" data-a="wish" data-v="${id}">移出清單</button>`;
  return `<span class="ta-qty"><button type="button" data-a="qty-down" data-v="${id}" aria-label="減少">${icon('minus')}</button><b>${qty}</b><button type="button" data-a="qty-up" data-v="${id}" aria-label="增加">${icon('plus')}</button></span>`;
}

function wantHtml(item: Item) {
  if (!state.identity.userId) return `<button type="button" class="ta-ghost ta-w ta-mt8" data-a="login">${icon('heart')}登入後可以標記想買</button>`;
  const qty = qtyOf(item);
  if (!qty && !canWish(state.identity, item)) return '';
  return `<div class="ta-sw ta-mt8"><span>${state.identity.isAdmin ? '我要買' : '我想買'}</span>${qty ? stepper(item) : `<button type="button" class="ta-ghost" data-a="wish" data-v="${esc(item.id)}">${icon('heart')}加入想買</button>`}</div>`;
}

export const friendName = (w: Wish) => state.data.shelf?.friends[String(w.user_email ?? '').toLowerCase()] || w.user_name || w.user_email || '朋友';

function friendsHtml(item: Item) {
  if (!state.identity.isAdmin) return '';
  const others = othersOf(state.data.shelf!.wishes, item.id, state.identity.userId);
  if (!others.length) return '';
  return `<h3 class="ta-h3">朋友託買</h3><div class="ta-facts">${others.map((w) => `<div>${icon('user')}<p>${esc(friendName(w))}</p><b>${w.quantity || 1} 個</b></div>`).join('')}</div>`;
}

actions.item = (id) => openSheet({ live: true, view: () => detailView(id) });

actions['item-photo'] = (id) =>
  openSheet({
    view: () => {
      const item = itemById(id);
      const src = item ? safeHttpUrl(item.image_url) : '';
      return item && src ? { title: item.name, body: `<img class="ta-photo-full" src="${esc(src)}" alt="${esc(item.name)}">` } : null;
    },
  });
