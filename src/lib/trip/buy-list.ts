// 想買清單：依分類分組、買到打勾、切換看誰的(TRIP_REDESIGN_SPEC 4.10)。
import { updateItems } from './data';
import { upsertItems, viewer } from './item-actions';
import { friendName, stepper } from './item-sheet';
import { groupByCategory, myQty, needQty, othersOf } from './items';
import { confirmSheet, toast } from './sheet';
import { render, state } from './store';
import type { Item, Shelf } from './types';
import { actions, chip, empty, esc, icon } from './ui';
import { itemById, itemImage, scopedItems, scopeLabel } from './view-items';
import { offlineBlocked, runWrite } from './write';

// 有東西可以標、或清單裡已經有東西的人才看得到想買清單
export function hasBuyList(shelf: Shelf): boolean {
  const { userId, isAdmin, allowed, wishTripIds, countryIds } = state.identity;
  return !!userId && (isAdmin || allowed || !!wishTripIds.length || !!countryIds.length || shelf.wishes.some((w) => w.user_id === userId));
}

const wanted = (shelf: Shelf, items: Item[], who: string) => items.filter((i) => needQty(i, shelf.wishes, viewer(), who) > 0);

export const buyCount = (shelf: Shelf, items: Item[]) => wanted(shelf, items, 'me').filter((i) => !i.purchased_at).length;

// 站長才有的「看誰的清單」
export function whoChips(shelf: Shelf): string {
  const { isAdmin, userId } = state.identity;
  if (!isAdmin) return '';
  const people = new Map<string, string>();
  for (const w of shelf.wishes) if (w.user_id !== userId) people.set(w.user_id, friendName(w));
  if (!people.size) {
    state.items.who = 'me'; // 沒有朋友的紀錄時不能停在別人的清單上(切換鈕也不會出現)
    return '';
  }
  const who = state.items.who;
  const options: [string, string][] = [['me', '我要買的'], ['all', '含朋友託買'], ...people];
  return `<div class="ta-chips" role="group" aria-label="看誰的清單">${options.map(([v, label]) => chip(esc(label), 'who', v, who === v)).join('')}</div>`;
}

function row(i: Item, shelf: Shelf) {
  const { isAdmin, userId } = state.identity;
  const id = esc(i.id);
  const bought = !!i.purchased_at;
  const others = isAdmin ? othersOf(shelf.wishes, i.id, userId) : [];
  const mine = myQty(i, shelf.wishes, viewer());
  const note = others.length
    ? [mine ? `我 ${mine}` : '', ...others.map((w) => `${friendName(w)} ${w.quantity || 1}`)].filter(Boolean).join('、')
    : (i.note ?? '').split('\n')[0];
  // 看朋友或合計時數量唯讀
  const amount = isAdmin && state.items.who !== 'me' ? `<b class="ta-times">×${needQty(i, shelf.wishes, viewer(), state.items.who)}</b>` : stepper(i);
  const box = isAdmin
    ? `<button type="button" class="ta-cbx" data-a="bought" data-v="${id}" role="checkbox" aria-checked="${bought}" aria-label="${esc(i.name)} 買到了"><span>${bought ? icon('check') : ''}</span></button>`
    : `<span class="ta-cbx" aria-hidden="true">${bought ? icon('circle-check') : icon('heart-filled')}</span>`;
  return `<li class="ta-buy${bought ? ' ta-bought' : ''}">${box}<button type="button" class="ta-pic" data-a="item" data-v="${id}" tabindex="-1" aria-hidden="true">${itemImage(i)}</button>
<button type="button" class="ta-body" data-a="item" data-v="${id}"><span class="ta-nm">${esc(i.name)}</span>${note ? `<span class="ta-no2">${esc(note)}</span>` : ''}</button>${amount}</li>`;
}

export function renderBuy(panel: HTMLElement, shelf: Shelf) {
  const { isAdmin } = state.identity;
  const who = isAdmin ? state.items.who : 'me';
  const list = wanted(shelf, scopedItems(shelf), who);
  if (!list.length) {
    panel.innerHTML = empty(
      'heart',
      who === 'me' || who === 'all' ? '還沒有想買的東西' : '這位朋友沒有託買',
      `「${esc(scopeLabel())}」這個範圍裡沒有。在圖鑑按愛心，就會出現在這張清單。`,
      '<button type="button" class="ta-main" data-a="item-view" data-v="album">去圖鑑挑</button>'
    );
    return;
  }
  const done = list.filter((i) => i.purchased_at).length;
  const hide = !state.items.showBought;
  const visible = hide ? list.filter((i) => !i.purchased_at) : list;
  panel.innerHTML = `<div class="ta-prog"><p><span><b>${done}</b> / ${list.length} ${isAdmin ? '樣買到了' : '樣站長買到了'}</span>${done ? `<button type="button" class="ta-link" data-a="show-bought">${hide ? `顯示買到的 ${done} 樣` : '隱藏買到的'}</button>` : ''}</p>
<div><i style="width:${(done / list.length) * 100}%"></i></div></div>
${groupByCategory(visible, shelf.categories)
  .map(([label, items]) => `<section><h3 class="ta-grp">${esc(label)}<span>${items.length} 樣</span></h3><ul>${items.map((i) => row(i, shelf)).join('')}</ul></section>`)
  .join('')}
${visible.length ? '' : empty('circle-check', '都買齊了', isAdmin ? '下次再去之前，可以把勾選一次清空。' : '清單上的東西站長都買到了。')}
${isAdmin && done ? `<div class="ta-pad"><button type="button" class="ta-ghost ta-w" data-a="reset-bought">${icon('rotate')}清空勾選，留給下一趟</button></div>` : ''}<div class="ta-spacer"></div>`;
}

actions.who = (who) => {
  state.items.who = who;
  render();
};
actions['show-bought'] = () => {
  state.items.showBought = !state.items.showBought;
  render();
};

actions.bought = (id, el) => {
  const item = itemById(id);
  if (!item || !state.identity.isAdmin || offlineBlocked()) return;
  const before = item.purchased_at ?? null;
  const set = (value: string | null) => async () => upsertItems(await updateItems([id], { purchased_at: value }));
  void runWrite('打勾', set(before ? null : new Date().toISOString()), el).then((ok) => {
    if (ok) toast(before ? `「${item.name.slice(0, 12)}」改回還沒買` : `買到「${item.name.slice(0, 12)}」`, () => void runWrite('復原', set(before)));
  });
};

// 只清目前範圍、目前看的這份清單
actions['reset-bought'] = () => {
  const shelf = state.data.shelf;
  if (!shelf || offlineBlocked()) return;
  const ids = wanted(shelf, scopedItems(shelf), state.items.who).filter((i) => i.purchased_at).map((i) => String(i.id));
  if (!ids.length) return;
  confirmSheet({
    title: '清空勾選？',
    message: `把目前清單裡 ${ids.length} 樣的「買到了」取消。朋友看到的也會跟著清掉。`,
    confirm: '清空勾選',
    run: () =>
      void runWrite('清空勾選', async () => upsertItems(await updateItems(ids, { purchased_at: null }))).then((ok) => {
        if (ok) toast(`清空了 ${ids.length} 樣`);
      }),
  });
};
