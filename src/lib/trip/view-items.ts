// 收藏頁：圖鑑與想買清單的切換、範圍、搜尋、分類(TRIP_REDESIGN_SPEC 4.9)。
import { safeHttpUrl } from '../escape-html';
import { buyCount, hasBuyList, renderBuy, whoChips } from './buy-list';
import { exploreHtml } from './explore';
import { categoryLabel, filterItems, inScope, myQty, othersOf, RECOMMENDED, rootOf, scopeCountry } from './items';
import { canAddItem, canWish } from './permissions';
import { closeSheets, openSheet } from './sheet';
import { isHostTrip } from './own-trip';
import { render, state, trip } from './store';
import type { Item, Shelf } from './types';
import { $, actions, chip, empty, esc, icon } from './ui';
import type { Frame } from './view-spots';

const same = (a: unknown, b: unknown) => String(a) === String(b);
export const countryOf = () => scopeCountry(state.items.scope, trip()?.country_id);
const countryName = (id: unknown) => state.data.countries.find((c) => same(c.id, id))?.name ?? '';
export const itemById = (id: unknown): Item | null => state.data.shelf?.items.find((i) => same(i.id, id)) ?? null;

// 目前範圍內的品項(搜尋與分類之前)
export const scopedItems = (shelf: Shelf) => inScope(shelf.items, state.items.scope, state.tripId, trip()?.country_id);

export const scopeLabel = () => {
  const { scope } = state.items;
  if (scope === 'trip') return isHostTrip(trip()) ? `${trip()?.name ?? ''}＋一般` : `${countryName(countryOf())}一般收藏`;
  if (scope === 'general') return '只看一般收藏';
  return `${countryName(countryOf())}全部`;
};

export const itemImage = (i: Item) => {
  const src = safeHttpUrl(i.image_url);
  return src ? `<img src="${esc(src)}" alt="${esc(i.name)}" loading="lazy" decoding="async">` : `<span class="ta-noimg">${icon('photo-off')}</span>`;
};

export function renderItems(frame: Frame) {
  const shelf = state.data.shelf;
  if (!shelf) {
    frame.bar.innerHTML = '';
    frame.panel.innerHTML = empty('search-off', '收藏讀取失敗', '請確認網路後再試一次。', '<button type="button" class="ta-main" data-a="retry">重試</button>');
    return;
  }
  const base = scopedItems(shelf);
  const list = hasBuyList(shelf);
  if (!list) state.itemView = 'album';
  const buy = state.itemView === 'buy';
  if (buy) renderBuyBar(frame.bar, shelf);
  else renderBar(frame.bar, shelf, base);
  $('[data-slot="seg"]', frame.bar)!.innerHTML = list
    ? `<div class="ta-seg" role="group" aria-label="收藏檢視"><button type="button" data-a="item-view" data-v="album" aria-pressed="${!buy}">圖鑑</button><button type="button" data-a="item-view" data-v="buy" aria-pressed="${buy}">想買清單${buyCount(shelf, base) ? ` ${buyCount(shelf, base)}` : ''}</button></div>`
    : '';
  if (buy) renderBuy(frame.panel, shelf);
  else renderGrid(frame.panel, shelf, base);
}

const scopeChip = () =>
  `<button type="button" class="ta-chip" data-a="scope" aria-haspopup="dialog">${icon('world')}${esc(scopeLabel())}${icon('chevron-down')}</button>`;

function renderBuyBar(bar: HTMLElement, shelf: Shelf) {
  bar.innerHTML = `<div data-slot="seg"></div><div class="ta-chips">${scopeChip()}</div>${whoChips(shelf)}`;
}

// 和景點頁一樣：搜尋框不重建，避免打斷中文組字
function renderBar(bar: HTMLElement, shelf: Shelf, base: Item[]) {
  if (!$('#ta-iq', bar)) {
    bar.innerHTML = `<div data-slot="seg"></div><div class="ta-search"><div class="ta-sbox">${icon('search')}
<input id="ta-iq" type="search" autocomplete="off" enterkeyhint="search" placeholder="搜尋品名或備註" aria-label="搜尋收藏">
<button type="button" data-a="item-clearq" aria-label="清除搜尋">${icon('x')}</button></div>
<button type="button" class="ta-ghost ta-sq" data-a="item-new" aria-label="新增品項">${icon('plus')}</button></div>
<div data-slot="chips"></div>`;
    const input = $<HTMLInputElement>('#ta-iq', bar)!;
    const apply = () => {
      if (input.value === state.items.q) return;
      state.items.q = input.value;
      render();
    };
    input.addEventListener('input', (e) => {
      if (!(e as InputEvent).isComposing) apply();
    });
    input.addEventListener('compositionend', apply);
  }
  const input = $<HTMLInputElement>('#ta-iq', bar)!;
  if (document.activeElement !== input) input.value = state.items.q;
  $('[data-a="item-clearq"]', bar)!.hidden = !state.items.q;
  $('[data-a="item-new"]', bar)!.hidden = !canAddItem(state.identity, countryOf());

  const slot = $('[data-slot="chips"]', bar)!;
  const scrolls = [...slot.children].map((c) => c.scrollLeft);
  slot.innerHTML = chipsHtml(shelf, base);
  [...slot.children].forEach((c, i) => (c.scrollLeft = scrolls[i] ?? 0));
}

function chipsHtml(shelf: Shelf, base: Item[]) {
  const f = state.items;
  const cats = shelf.categories;
  const roots = cats
    .filter((c) => c.parent_id == null)
    .map((c) => ({ c, n: base.filter((i) => same(rootOf(cats, i.category_id)?.id, c.id)).length }))
    .filter((x) => x.n || same(x.c.id, f.cat));
  const subs = f.cat
    ? cats
        .filter((c) => same(c.parent_id, f.cat))
        .map((c) => ({ c, n: base.filter((i) => same(i.category_id, c.id)).length }))
        .filter((x) => x.n || same(x.c.id, f.sub))
    : [];
  const recommended = base.filter((i) => i.note === RECOMMENDED).length;
  return `<div class="ta-chips" role="group" aria-label="收藏分類">${scopeChip()}
${chip(`全部 <small>${base.length}</small>`, 'item-cat', '', !f.cat)}${roots.map(({ c, n }) => chip(`${esc(c.name)} <small>${n}</small>`, 'item-cat', String(c.id), same(f.cat, c.id))).join('')}
${recommended || f.recommend ? chip(`${RECOMMENDED} <small>${recommended}</small>`, 'item-rec', '', f.recommend) : ''}</div>
${subs.length ? `<div class="ta-chips ta-subchips" role="group" aria-label="子分類">${subs.map(({ c, n }) => chip(`${esc(c.name)} <small>${n}</small>`, 'item-sub', String(c.id), same(f.sub, c.id))).join('')}</div>` : ''}`;
}

// 訪客看得到愛心(按了出現登入)；登入後沒有權限的不顯示，標過但權限被收回的仍可取消
export function heart(i: Item, shelf: Shelf) {
  const viewer = { userId: state.identity.userId, isAdmin: state.identity.isAdmin };
  const on = !!viewer.userId && myQty(i, shelf.wishes, viewer) > 0;
  if (viewer.userId && !on && !canWish(state.identity, i)) return '';
  return `<button type="button" class="ta-heart${on ? ' ta-on' : ''}" data-a="wish" data-v="${esc(i.id)}" aria-pressed="${on}" aria-label="想買 ${esc(i.name)}">${icon(on ? 'heart-filled' : 'heart')}</button>`;
}

function card(i: Item, shelf: Shelf) {
  const id = esc(i.id);
  const asked = state.identity.isAdmin ? othersOf(shelf.wishes, i.id, state.identity.userId).reduce((n, w) => n + (w.quantity || 1), 0) : 0;
  return `<li class="ta-item" data-i="${id}"><button type="button" class="ta-pic" data-a="item" data-v="${id}" aria-label="${esc(i.name)}">${itemImage(i)}</button>${heart(i, shelf)}
<button type="button" class="ta-itemtext" data-a="item" data-v="${id}" tabindex="-1" aria-hidden="true"><span class="ta-nm">${esc(i.name)}</span><span class="ta-mt">${esc(categoryLabel(shelf.categories, i.category_id))}${asked ? `・朋友要 ${asked} 個` : ''}</span></button></li>`;
}

const drawn = new WeakMap<Element, string>(); // 每張卡片目前畫的內容

function renderGrid(panel: HTMLElement, shelf: Shelf, base: Item[]) {
  const f = state.items;
  const list = filterItems(base, f, shelf.categories);
  if (list.length) {
    const html = list.map((i) => card(i, shelf));
    const ul = $('.ta-grid', panel);
    // 同一批品項只換掉內容變了的卡片，圖片不會整頁重閃
    if (ul && ul.children.length === list.length && list.every((i, n) => (ul.children[n] as HTMLElement).dataset.i === String(i.id))) {
      [...ul.children].forEach((li, n) => {
        if (drawn.get(li) === html[n]) return;
        li.outerHTML = html[n];
        drawn.set(ul.children[n], html[n]);
      });
      $('[data-slot="explore"]', panel)!.innerHTML = exploreHtml(shelf);
      return;
    }
    panel.innerHTML = `<ul class="ta-grid">${html.join('')}</ul><div data-slot="explore">${exploreHtml(shelf)}</div>`;
    [...$('.ta-grid', panel)!.children].forEach((li, n) => drawn.set(li, html[n]));
    return;
  }
  const filtered = !!(f.q || f.cat || f.recommend);
  const add = canAddItem(state.identity, countryOf()) ? '<button type="button" class="ta-main" data-a="item-new">新增品項</button>' : '';
  panel.innerHTML = empty(
    'shopping-bag',
    f.q ? '找不到這個品項' : '這裡還沒有收藏',
    f.q ? '換個關鍵字，或切到其他範圍看看。' : '換個分類或範圍看看。',
    filtered ? '<button type="button" class="ta-main" data-a="item-clear">清除條件</button>' : add
  ) + exploreHtml(shelf);
}

const toTop = () => {
  const panel = $('.ta-panel');
  if (panel) panel.scrollTop = 0;
};

function setItemFilters(changes: Partial<typeof state.items>) {
  Object.assign(state.items, changes);
  render();
  toTop();
}

actions['item-view'] = (view) => {
  state.itemView = view as typeof state.itemView;
  render();
  toTop();
};
actions['item-cat'] = (id) => setItemFilters({ cat: state.items.cat === id ? '' : id, sub: '' });
actions['item-sub'] = (id) => setItemFilters({ sub: state.items.sub === id ? '' : id });
actions['item-rec'] = () => setItemFilters({ recommend: !state.items.recommend });
actions['item-clear'] = () => {
  const input = $<HTMLInputElement>('#ta-iq');
  if (input) input.value = '';
  setItemFilters({ q: '', cat: '', sub: '', recommend: false });
};
actions['item-clearq'] = () => {
  const input = $<HTMLInputElement>('#ta-iq');
  if (input) {
    input.value = '';
    input.focus();
  }
  setItemFilters({ q: '' });
};

actions.scope = () =>
  openSheet({
    view: () => {
      const own = String(trip()?.country_id);
      const emoji = (id: unknown) => state.data.countries.find((c) => same(c.id, id))?.emoji || '🌍';
      const rows: [string, string, string, string][] = [
        ['trip', own, `${isHostTrip(trip()) ? `${trip()?.name ?? ''}＋` : ''}${countryName(own)}一般收藏`, '換行程時會跟著切換'],
        ['all', own, `${countryName(own)}全部收藏`, '包含其他行程專屬的'],
        ...(isHostTrip(trip()) ? [['general', own, '只看一般收藏', '不屬於任何一趟的'] as [string, string, string, string]] : []),
        ...state.data.countries
          .filter((c) => !same(c.id, own))
          .map((c): [string, string, string, string] => [`c:${c.id}`, String(c.id), `${c.name}全部收藏`, '只換收藏，行程不會跟著換']),
      ];
      return {
        title: '看哪些收藏',
        flush: true,
        body: rows
          .map(
            ([value, country, name, sub]) => `<button type="button" class="ta-tr${state.items.scope === value ? ' ta-on' : ''}" data-a="set-scope" data-v="${esc(value)}"><span>${esc(emoji(country))}</span>
<span><span class="ta-nm">${esc(name)}</span><span class="ta-mt">${sub}</span></span>${state.items.scope === value ? icon('check') : '<span></span>'}</button>`
          )
          .join(''),
      };
    },
  });
actions['set-scope'] = (scope) => {
  closeSheets();
  setItemFilters({ scope, cat: '', sub: '', recommend: false, who: 'me' });
};
