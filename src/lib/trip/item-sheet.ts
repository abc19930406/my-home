// 收藏品項詳情(TRIP_REDESIGN_SPEC 4.9)。
import { safeHttpUrl } from '../escape-html';
import { categoryLabel } from './items';
import { openSheet } from './sheet';
import { state, tripById } from './store';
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
  return {
    title: item.name,
    body: `${photo}<div class="ta-wrap ta-pills ta-mt8"><span class="ta-pill ta-g">${esc(categoryLabel(shelf.categories, item.category_id))}</span>
<span class="ta-pill ta-g">${esc(trip ? trip.name : '一般收藏')}</span>${item.purchased_at ? `<span class="ta-pill ta-ok">${icon('check')}買到了</span>` : ''}</div>
${item.note ? `<p class="ta-note ta-mt8">${linkify(item.note)}</p>` : ''}`,
  };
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
