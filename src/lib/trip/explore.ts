// 探索日本：搜尋結果底下到網路上找商品，站長可以直接收進來。條件不變：日本，且公開或站長。
import { safeHttpUrl } from '../escape-html';
import { insertItem } from './data';
import { upsertItems } from './item-actions';
import { RECOMMENDED } from './items';
import { closeSheets, openSheet, toast } from './sheet';
import { render, state } from './store';
import type { Shelf } from './types';
import { $, actions, esc, externalLink, icon } from './ui';
import { countryOf } from './view-items';
import { offlineBlocked, runWrite } from './write';

interface Result {
  name: string;
  description?: string;
  source?: string;
  link?: string;
  thumbnail?: string;
}

let found: { q: string; status: 'loading' | 'done' | 'failed'; items: Result[] } | null = null;

const isJapan = () => !!state.data.countries.find((c) => String(c.id) === String(countryOf()))?.is_default;

export function exploreHtml(shelf: Shelf): string {
  const q = state.items.q.trim();
  if (!q || state.offline || !isJapan() || !(shelf.explorePublic || state.identity.isAdmin)) return '';
  if (found?.q !== q) {
    return `<div class="ta-pad"><button type="button" class="ta-ghost ta-w" data-a="explore">${icon('world-search')}到網路上找「${esc(q.slice(0, 12))}」的日本商品</button></div>`;
  }
  if (found.status === 'loading') return '<div class="ta-pad" aria-busy="true"><span class="ta-sub">搜尋中…</span><div class="ta-sk"></div><div class="ta-sk"></div></div>';
  if (found.status === 'failed') return `<div class="ta-pad"><p class="ta-sub">搜尋沒有成功。</p><button type="button" class="ta-ghost ta-w" data-a="explore">再試一次</button></div>`;
  if (!found.items.length) return '<div class="ta-pad"><p class="ta-sub">網路上也沒有找到，換個關鍵字試試。</p></div>';
  return `<section><h3 class="ta-grp">網路搜尋結果<span>${found.items.length}</span></h3><ul>${found.items
    .map((r, i) => {
      const thumb = safeHttpUrl(r.thumbnail);
      const link = safeHttpUrl(r.link);
      const source = esc(r.source ?? '');
      return `<li class="ta-found">${thumb ? `<img src="${esc(thumb)}" alt="" loading="lazy">` : '<span></span>'}<div><span class="ta-nm">${esc(r.name)}</span><span class="ta-mt">${esc(r.description ?? '')}</span>
<span class="ta-mt">${link ? externalLink(link, '', source || '來源網站') : source}</span></div>${state.identity.isAdmin ? `<button type="button" class="ta-ghost" data-a="explore-add" data-v="${i}">收藏</button>` : ''}</li>`;
    })
    .join('')}</ul></section>`;
}

actions.explore = async () => {
  const q = state.items.q.trim();
  if (!q || offlineBlocked()) return;
  const search = (found = { q, status: 'loading', items: [] as Result[] });
  render();
  try {
    const res = await fetch('/api/explore', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: q }) });
    if (!res.ok) throw new Error(String(res.status));
    const data = await res.json();
    Object.assign(search, { status: 'done', items: data.items ?? [] });
  } catch (err) {
    console.warn('探索搜尋失敗：', err);
    Object.assign(search, { status: 'failed' });
  }
  if (found === search && state.tab === 'items') render();
};

// 收進來要先選分類
actions['explore-add'] = (index) => {
  const result = found?.items[Number(index)];
  const shelf = state.data.shelf;
  if (!result || !shelf || !state.identity.isAdmin || offlineBlocked()) return;
  const countryId = countryOf();
  const cats = shelf.categories;
  const options = cats
    .filter((c) => c.parent_id == null)
    .map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>` +
      cats.filter((s) => String(s.parent_id) === String(c.id)).map((s) => `<option value="${esc(s.id)}">　${esc(c.name)}・${esc(s.name)}</option>`).join(''))
    .join('');
  openSheet({
    view: () => ({
      title: '收進收藏',
      body: `<p class="ta-mb">${esc(result.name)}</p><label class="ta-fld"><span>分類（必選）</span><select id="ta-x-cat"><option value="">請選擇</option>${options}</select></label>`,
      footer: '<button type="button" class="ta-main" data-role="save">收藏</button>',
    }),
    mount: (el) => {
      const save = $<HTMLButtonElement>('[data-role="save"]', el)!;
      save.addEventListener('click', async () => {
        const category = $<HTMLSelectElement>('#ta-x-cat', el)!.value;
        if (!category) return toast('請先選分類');
        const ok = await runWrite(
          '收藏',
          async () =>
            upsertItems([await insertItem({ name: result.name, category_id: category, note: RECOMMENDED, image_url: null, country_id: countryId, created_by: state.identity.userId })]),
          save
        );
        if (!ok) return;
        closeSheets();
        toast('加進收藏了');
      });
    },
  });
};
