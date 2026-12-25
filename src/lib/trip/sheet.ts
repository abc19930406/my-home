// 面板(手機從下方出現、電腦置中或側邊)、確認框、提示與復原。
// 焦點：開啟時移入、Tab 不跑出去、Esc 關一層、關閉後回到原本的按鈕。
// 返回鍵：按返回只關最上層的面板或商圈頁，不離開頁面。
import { $, actions, esc, icon } from './ui';
import { writeUrl } from './store';

export interface SheetView {
  title: string; // 純文字，這裡會轉義
  body: string;
  footer?: string;
  flush?: boolean; // 內容左右不留白(清單用)
}

export interface SheetOptions {
  view: () => SheetView | null; // 回傳 null 代表資料已經不在，面板自動關閉
  side?: boolean; // 電腦版蓋在內容欄上，地圖維持可見
  full?: boolean; // 全螢幕深色(看圖用)
  live?: boolean; // 資料變動時重畫(表單不可開，否則打到一半的字會消失)
  dirty?: () => boolean; // 有未儲存的內容，關閉前要確認
  mount?: (el: HTMLElement) => void;
  closed?: () => void;
  isConfirm?: boolean;
}

interface Level extends SheetOptions {
  el: HTMLElement;
  opener: Element | null;
  openerKey: string;
}

const stack: Level[] = [];
const wide = window.matchMedia('(min-width: 900px)');
let layer: HTMLElement;
let frame: HTMLElement[] = []; // 面板開著時設成 inert 的區塊
let toastEl: HTMLElement;
let toastTimer = 0;
let undoAction: (() => void) | null = null;
let sheetsClosed = () => {};
export const onSheetsClosed = (fn: () => void) => (sheetsClosed = fn);

// ---- 返回鍵 ----
// 歷史紀錄多放幾筆，按返回只關最上層：面板開著算一筆，商圈頁與調整商圈各算一筆
let depth = 0; // 目前在我們多放的第幾筆，存在 history.state
let leaving = false; // 已呼叫 history.go()、popstate 還沒到
let syncQueued = false;
let pages = { count: () => 0, close: () => {} };
export const usePages = (p: typeof pages) => (pages = p);

export function syncHistory() {
  if (syncQueued) return;
  syncQueued = true;
  // 同一個動作裡「關掉再開」只算一次，避免歷史紀錄進進出出
  setTimeout(() => {
    syncQueued = false;
    if (!stack.length) sheetsClosed();
    if (leaving) return;
    const want = pages.count() + (stack.length ? 1 : 0);
    if (want > depth) {
      while (depth < want) window.history.pushState({ taDepth: ++depth }, '');
      writeUrl();
    } else if (want < depth) {
      leaving = true;
      window.history.go(want - depth);
    }
  }, 0);
}

function onPopState() {
  const now = Number(window.history.state?.taDepth) || 0;
  const back = now < depth;
  depth = now;
  if (leaving) leaving = false;
  else if (back && stack.length) requestClose(1);
  else if (back) pages.close();
  writeUrl();
  syncHistory();
}

// ---- 開關 ----
const keyOf = (el: Element | null) => {
  const a = el?.closest('[data-a]') as HTMLElement | null;
  return a ? `[data-a="${a.dataset.a}"]${a.dataset.v !== undefined ? `[data-v="${CSS.escape(a.dataset.v)}"]` : ''}` : '';
};

function draw(level: Level) {
  const view = level.view();
  if (!view) return false;
  const scroll = $('.ta-sc', level.el)?.scrollTop ?? 0;
  const index = stack.indexOf(level);
  const again = !!level.el.firstElementChild; // 重畫時不要再播一次滑入動畫(會閃)
  level.el.innerHTML = `<button type="button" class="ta-scrim" data-a="sheet-close" tabindex="-1" aria-label="關閉"></button>
<section class="ta-sheet${again ? ' ta-still' : ''}" role="dialog" aria-label="${esc(view.title)}" tabindex="-1">
<header>${index > 0 ? `<button type="button" class="ta-bk" data-a="sheet-back" aria-label="返回">${icon('arrow-left')}</button>` : ''}<h2>${esc(view.title)}</h2><button type="button" data-a="sheet-close" aria-label="關閉">${icon('x')}</button></header>
<div class="ta-sc${view.flush ? ' ta-flush' : ''}">${view.body}</div>${view.footer ? `<footer>${view.footer}</footer>` : ''}</section>`;
  const body = $('.ta-sc', level.el);
  if (body) body.scrollTop = scroll;
  level.mount?.(level.el);
  return true;
}

function arrange() {
  const top = stack[stack.length - 1];
  const side = !!top?.side && wide.matches;
  layer.classList.toggle('ta-on', !!top);
  layer.classList.toggle('ta-side', side);
  for (const level of stack) level.el.hidden = level !== top;
  for (const el of frame) el.inert = !!top && !side;
  document.body.classList.toggle('modal-open', stack.length > 0);
}

export function openSheet(options: SheetOptions) {
  hideToast();
  const el = document.createElement('div');
  el.className = `ta-level${options.full ? ' ta-full' : ''}`;
  const level: Level = { ...options, el, opener: document.activeElement, openerKey: keyOf(document.activeElement) };
  stack.push(level);
  layer.appendChild(el);
  if (!draw(level)) {
    stack.pop();
    el.remove();
    return;
  }
  arrange();
  $('.ta-sheet', el)?.focus({ preventScroll: true });
  syncHistory();
}

// 直接移除最上面 count 層(不檢查未儲存內容)；儲存成功後用這個
export function popSheet(count = 1) {
  const removed: Level[] = [];
  while (count-- > 0 && stack.length) {
    const level = stack.pop()!;
    level.el.remove();
    removed.push(level);
    level.closed?.();
  }
  if (!removed.length) return;
  arrange();
  const first = removed[removed.length - 1];
  const under = stack[stack.length - 1];
  const root = under?.el ?? document;
  const back = first.opener?.isConnected ? first.opener : first.openerKey ? root.querySelector(first.openerKey) : null;
  ((back as HTMLElement | null) ?? (under ? $('.ta-sheet', under.el) : null))?.focus?.({ preventScroll: true });
  syncHistory();
}

export const closeSheets = () => popSheet(stack.length);

// 使用者要關閉(按鈕、背景、Esc、返回鍵)：有未儲存內容先問
function requestClose(count: number) {
  // 已經在問「要不要放棄」時再按關閉，只收掉這個詢問
  if (stack[stack.length - 1]?.isConfirm) return popSheet(1);
  const affected = stack.slice(stack.length - count);
  if (affected.some((l) => l.dirty?.())) {
    confirmSheet({
      title: '放棄剛才填的內容？',
      message: '還沒有儲存，關掉就不會保留。',
      confirm: '放棄',
      cancel: '繼續編輯',
      run: () => popSheet(count),
    });
  } else popSheet(count);
}

export function confirmSheet(c: { title: string; message: string; confirm: string; cancel?: string; run: () => void }) {
  openSheet({
    isConfirm: true,
    view: () => ({
      title: c.title,
      body: `<p>${esc(c.message)}</p>`,
      footer: `<button type="button" class="ta-ghost" data-a="sheet-back">${esc(c.cancel ?? '先不要')}</button><button type="button" class="ta-main ta-danger" data-a="sheet-confirm">${esc(c.confirm)}</button>`,
    }),
    mount: (el) => {
      $('[data-a="sheet-confirm"]', el)?.addEventListener('click', () => {
        popSheet(1);
        c.run();
      });
    },
  });
}

export function refreshSheets() {
  for (const level of [...stack]) {
    if (level.live && !draw(level)) popSheet(stack.length - stack.indexOf(level));
  }
}

export const sheetOpen = () => stack.length > 0;

// ---- 提示與復原 ----
export function hideToast() {
  toastEl?.classList.remove('ta-on');
  undoAction = null;
}

export function toast(message: string, undo?: () => void) {
  toastEl.innerHTML = `<span>${esc(message)}</span>${undo ? '<button type="button" data-a="toast-undo">復原</button>' : ''}`;
  undoAction = undo ?? null;
  toastEl.classList.add('ta-on');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(hideToast, undo ? 6000 : 3000);
}

function onKeyDown(e: KeyboardEvent) {
  const top = stack[stack.length - 1];
  if (!top) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    requestClose(1);
    return;
  }
  if (e.key !== 'Tab' || layer.classList.contains('ta-side') || !top.el.contains(document.activeElement)) return;
  const items = [...top.el.querySelectorAll<HTMLElement>('.ta-sheet button, .ta-sheet a, .ta-sheet input, .ta-sheet select, .ta-sheet textarea, .ta-sheet summary')]
    .filter((x) => x.offsetParent && x.tabIndex >= 0 && !(x as HTMLButtonElement).disabled);
  if (!items.length) return;
  const first = items[0];
  const last = items[items.length - 1];
  const active = document.activeElement;
  if (e.shiftKey && (active === first || active === $('.ta-sheet', top.el))) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && active === last) {
    e.preventDefault();
    first.focus();
  }
}

export function initSheets(elements: { layer: HTMLElement; toast: HTMLElement; frame: HTMLElement[] }) {
  ({ layer, toast: toastEl, frame } = elements);
  // 重新整理後歷史紀錄還停在多放的那一筆：網址記得的(商圈、景點詳情)沿用，其他面板不會重開，扣掉
  const params = new URLSearchParams(window.location.search);
  depth = Math.min(Number(window.history.state?.taDepth) || 0, Number(params.has('zone')) + Number(params.has('spot')));
  if (window.history.state?.taDepth) window.history.replaceState(depth ? { taDepth: depth } : null, '');
  window.addEventListener('popstate', onPopState);
  document.addEventListener('keydown', onKeyDown);
  wide.addEventListener('change', arrange);
  actions['sheet-close'] = () => requestClose(stack.length);
  actions['sheet-back'] = () => requestClose(1);
  actions['toast-undo'] = () => {
    const run = undoAction;
    hideToast();
    run?.();
  };
}
