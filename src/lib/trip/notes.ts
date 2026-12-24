// 行程的注意事項：一則一張卡片，可放文字、圖片、文件。每則可選「只給我和協作者看」(資料庫端由 trip_notes 的 RLS 把關)。
import { insertRow, updateRow, deleteRow } from './data-more';
import { removeNoteFiles, signNoteFiles, SIGNED_SECONDS } from './data-notes';
import { act } from './manage';
import { reorder } from './more';
import { filesHtml, fileField, thumbs } from './photos';
import { confirmSheet, openSheet, popSheet, toast } from './sheet';
import { canEdit, render, state } from './store';
import type { NoteFile, TripNote } from './types';
import { $, actions, empty, esc, icon, linkify } from './ui';
import { offlineBlocked, runWrite } from './write';

const NOT_CLEAN = '但有附件沒刪掉';
const noteById = (id: string) => state.data.notes?.find((n) => String(n.id) === id) ?? null;
export const notesOf = (tripId: unknown): TripNote[] =>
  (state.data.notes ?? []).filter((n) => String(n.trip_id) === String(tripId)).sort((a, b) => a.sort_order - b.sort_order);

// ---- 臨時網址 ----

const signed = new Map<string, { url: string; at: number }>();
const pending = new Set<string>();
const failed = new Set<string>();
const EXPIRE = (SIGNED_SECONDS - 600) * 1000; // 提早 10 分鐘換新，避免點下去剛好過期

const urlOf = (path: string) => {
  const s = signed.get(path);
  return s && Date.now() - s.at < EXPIRE ? s.url : '';
};

function sign(paths: string[]) {
  const missing = paths.filter((p) => !urlOf(p) && !pending.has(p) && !failed.has(p));
  if (!missing.length || state.offline) return;
  missing.forEach((p) => pending.add(p));
  const at = Date.now();
  signNoteFiles(missing)
    .then((urls) => missing.forEach((p) => (urls[p] ? signed.set(p, { url: urls[p], at }) : failed.add(p))))
    .catch((err) => {
      console.warn('附件網址讀取失敗：', err);
      missing.forEach((p) => failed.add(p));
    })
    .finally(() => {
      missing.forEach((p) => pending.delete(p));
      render();
    });
}

// ---- 清單 ----

const isImage = (f: NoteFile) => f.type.startsWith('image/');
const sizeText = (n: number) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
export const fileIcon = (type: string) =>
  type === 'application/pdf' ? 'file-type-pdf' : /sheet|excel/.test(type) ? 'table' : /presentation|powerpoint/.test(type) ? 'presentation' : 'file-text';

function attachments(files: NoteFile[]) {
  if (!files.length) return '';
  if (state.offline) return '<p class="ta-sub">沒有網路，附件打不開。</p>';
  const images = files.filter(isImage);
  const waiting = images.filter((f) => !urlOf(f.path));
  const status = !waiting.length ? '' : `<p class="ta-sub">${waiting.some((f) => pending.has(f.path)) ? '圖片讀取中…' : '有圖片讀不到，關掉再打開試試。'}</p>`;
  const rows = files
    .filter((f) => !isImage(f))
    .map((f) => {
      const url = urlOf(f.path);
      const inner = `${icon(fileIcon(f.type))}<span>${esc(f.name)}<small>${url ? sizeText(f.size) : pending.has(f.path) ? '讀取中…' : '讀不到，關掉再打開試試'}</small></span>`;
      // PDF 與文字檔直接在瀏覽器看，其他格式下載時用原本的檔名
      const inline = f.type === 'application/pdf' || f.type === 'text/plain';
      const href = inline ? url : `${url}&download=${encodeURIComponent(f.name)}`;
      return url ? `<a class="ta-file" data-path="${esc(f.path)}" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${inner}</a>` : `<div class="ta-file">${inner}</div>`;
    })
    .join('');
  return thumbs(images.map((f) => urlOf(f.path))) + status + rows;
}

function card(n: TripNote, i: number, list: TripNote[], edit: boolean) {
  const buttons = edit
    ? `<span class="ta-acts">${
        list.length > 1
          ? act('note-up', n.id, 'arrow-up', `${n.title} 上移`, i === 0) + act('note-down', n.id, 'arrow-down', `${n.title} 下移`, i === list.length - 1)
          : ''
      }${act('note-edit', n.id, 'pencil', `修改 ${n.title}`)}${act('note-delete', n.id, 'trash', `刪除 ${n.title}`)}</span>`
    : '';
  return `<article class="ta-notecard"><header><h3>${esc(n.title)}</h3>${buttons}</header>
${n.is_private ? `<p class="ta-sub ta-lock">${icon('lock')}只有你和協作者看得到</p>` : ''}${n.body ? `<p class="ta-note">${linkify(n.body)}</p>` : ''}${attachments(n.files)}</article>`;
}

actions['trip-note'] = () => {
  const tripId = state.tripId;
  failed.clear();
  openSheet({
    live: true,
    view: () => {
      const edit = canEdit();
      const list = notesOf(tripId);
      sign(list.flatMap((n) => n.files.map((f) => f.path)));
      return {
        title: '注意事項',
        body: !state.data.notes
          ? '<p class="ta-sub">讀取失敗，重新整理再試。</p>'
          : list.map((n, i) => card(n, i, list, edit)).join('') ||
            empty('notes', '還沒有注意事項', edit ? '保險、機票、集合時間都可以分開放，也能附圖片和文件。' : '有內容時會顯示在這裡。'),
        footer: edit && state.data.notes ? `<button type="button" class="ta-main" data-a="note-new">${icon('plus')}新增一則</button>` : undefined,
      };
    },
    // 面板開太久，網址過期時先換新的，不讓人點到錯誤頁
    mount: (el) =>
      $('.ta-sc', el)?.addEventListener('click', (e) => {
        const link = (e.target as Element).closest<HTMLElement>('a[data-path]');
        if (!link || urlOf(link.dataset.path!)) return;
        e.preventDefault();
        toast('連結重新準備中，請再點一次');
        render();
      }),
  });
};

// ---- 新增與修改 ----

function openNoteForm(note: TripNote | null) {
  const tripId = String(note?.trip_id ?? state.tripId ?? '');
  if (!tripId || !canEdit() || offlineBlocked()) return;
  let dirty = false;
  const files = fileField(note?.files ?? [], tripId, (path) => urlOf(path), fileIcon, () => (dirty = true));
  openSheet({
    dirty: () => dirty,
    closed: () => {
      files.release();
      // 上傳了卻沒存成的檔案不留在空間裡
      const used = new Set((state.data.notes ?? []).flatMap((n) => n.files.map((f) => f.path)));
      void removeNoteFiles(files.uploaded().filter((p) => !used.has(p)));
    },
    view: () => ({
      title: note ? '修改注意事項' : '新增注意事項',
      body: `<label class="ta-fld"><span>標題（必填）</span><input id="ta-n-title" value="${esc(note?.title ?? '')}" autocomplete="off" placeholder="例如 保險、機票、集合時間"></label>
<label class="ta-fld"><span>內容</span><textarea id="ta-n-body" rows="5">${esc(note?.body ?? '')}</textarea></label>
${filesHtml}
<button type="button" class="ta-sw" role="switch" id="ta-n-private" aria-checked="${note?.is_private ?? true}"><span>只給我和協作者看<br><small>關掉的話，所有人都看得到這一則和附件</small></span><i></i></button>`,
      footer: '<button type="button" class="ta-main" data-role="save">儲存</button>',
    }),
    mount: (el) => {
      const title = $<HTMLInputElement>('#ta-n-title', el)!;
      const privacy = $('#ta-n-private', el)!;
      files.mount(el);
      el.addEventListener('input', () => (dirty = true));
      privacy.addEventListener('click', () => {
        privacy.setAttribute('aria-checked', String(privacy.getAttribute('aria-checked') !== 'true'));
        dirty = true;
      });
      $('[data-role="save"]', el)!.addEventListener('click', async (e) => {
        el.querySelectorAll('.ta-err').forEach((n) => n.remove());
        if (!title.value.trim()) {
          title.insertAdjacentHTML('afterend', '<small class="ta-err" role="alert">請輸入標題</small>');
          return title.focus();
        }
        const fields = {
          title: title.value.trim(),
          body: $<HTMLTextAreaElement>('#ta-n-body', el)!.value.trim() || null,
          is_private: privacy.getAttribute('aria-checked') === 'true',
        };
        let gone: string[] = [];
        const ok = await runWrite('儲存注意事項', async () => {
          const row = { ...fields, files: await files.save() };
          const list = state.data.notes!;
          if (note) {
            const saved = await updateRow<TripNote>('trip_notes', note.id, row);
            const kept = new Set(saved.files.map((f) => f.path));
            gone = note.files.map((f) => f.path).filter((p) => !kept.has(p));
            state.data.notes = list.map((n) => (String(n.id) === String(note.id) ? saved : n));
          } else {
            const sort_order = Math.max(-1, ...notesOf(tripId).map((n) => n.sort_order)) + 1;
            state.data.notes = [...list, await insertRow<TripNote>('trip_notes', { ...row, trip_id: tripId, sort_order })];
          }
        }, e.currentTarget as HTMLElement);
        if (!ok) return;
        if (el.isConnected) popSheet(1);
        toast((await removeNoteFiles(gone)) ? '注意事項存好了' : `注意事項存好了，${NOT_CLEAN}`);
      });
    },
  });
}

actions['note-new'] = () => openNoteForm(null);
actions['note-edit'] = (id) => {
  const note = noteById(id);
  if (note) openNoteForm(note);
};

actions['note-delete'] = (id) => {
  const note = noteById(id);
  if (!note || !canEdit() || offlineBlocked()) return;
  confirmSheet({
    title: `刪除「${note.title}」？`,
    message: `刪掉就找不回來了。${note.files.length ? `${note.files.length} 個附件會一起刪掉。` : ''}`,
    confirm: '刪除',
    run: () =>
      void runWrite('刪除注意事項', async () => {
        await deleteRow('trip_notes', id);
        state.data.notes = state.data.notes!.filter((n) => String(n.id) !== id);
      }).then(async (ok) => {
        if (ok) toast((await removeNoteFiles(note.files.map((f) => f.path))) ? '刪除了一則注意事項' : `那一則刪掉了，${NOT_CLEAN}`);
      }),
  });
};

function move(id: string, step: number) {
  const note = noteById(id);
  if (!note || !canEdit() || offlineBlocked()) return;
  const changes = reorder(notesOf(note.trip_id), id, step);
  if (!changes.length) return;
  void runWrite('調整順序', async () => {
    for (const c of changes) Object.assign(noteById(c.id)!, await updateRow<TripNote>('trip_notes', c.id, { sort_order: c.sort_order }));
  });
}
actions['note-up'] = (id) => move(id, -1);
actions['note-down'] = (id) => move(id, 1);
