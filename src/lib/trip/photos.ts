// 多張照片：表單欄位與縮圖列。所有照片欄位共用這裡的 photosHtml。
import { safeHttpUrl } from '../escape-html';
import { bindPhotoDrop, FILE_ACCEPT, MAX_FILE_MB, pickFiles, pickPhotos } from '../photo-drop';
import { uploadPhoto } from './data';
import { toast } from './sheet';
import type { NoteFile } from './types';
import { $, esc, icon } from './ui';

// 縮圖列，點一下全螢幕看(photo-view.ts 的 actions.photo)
export function thumbs(images: string[] | null | undefined): string {
  const urls = (images ?? []).map((url) => safeHttpUrl(url)).filter(Boolean);
  return urls.length
    ? `<div class="ta-photos">${urls.map((url) => `<button type="button" data-a="photo" data-v="${esc(url)}" aria-label="放大照片"><img src="${esc(url)}" alt="" loading="lazy"></button>`).join('')}</div>`
    : '';
}

// 可拖可點的照片欄位；拖放由 bindPhotoDrop 接上。有滑鼠的裝置顯示拖放說明，手機維持按鈕文字(trip-app.css 的 .ta-drop)
export const photosHtml = (label: string, button = `選${label}`) => `<div class="ta-fld"><span>${label}</span><div class="ta-photos" data-slot="photos"></div>
<label class="ta-ghost ta-w ta-drop" data-photo-drop>${icon('photo')}<span class="ta-drop-mouse">拖${label}到這裡，或點一下選${label}</span><span class="ta-drop-touch">${button}</span><input data-role="photo-files" type="file" accept="image/*" multiple hidden><small data-photo-note role="status"></small></label></div>`;

const photoItem = (src: string, i: number) =>
  `<span><img src="${esc(src)}" alt=""><button type="button" data-remove="${i}" aria-label="移除這張照片">${icon('x')}</button></span>`;

// 欄位共用的部分：拖放、選檔、移除。list 是照片清單，added 處理新選的檔案
function mountField<T>(el: HTMLElement, list: T[], item: (x: T, i: number) => string, added: (files: File[], draw: () => void) => void, removed: (x: T) => void, pick = pickPhotos) {
  const slot = $('[data-slot="photos"]', el)!;
  const input = $<HTMLInputElement>('[data-role="photo-files"]', el)!;
  const draw = () => (slot.innerHTML = list.map(item).join(''));
  draw();
  bindPhotoDrop(el, input, pick);
  slot.addEventListener('click', (e) => {
    const button = (e.target as Element).closest<HTMLElement>('[data-remove]');
    if (!button) return;
    list.splice(Number(button.dataset.remove), 1).forEach(removed);
    draw();
  });
  input.addEventListener('change', () => {
    const files = [...(input.files ?? [])];
    input.value = '';
    if (files.length) added(files, draw);
  });
}

// 收藏、優惠券：先在本機預覽，按儲存才上傳，中途放棄不會留下檔案
export function photoField(initial: string[], changed: () => void) {
  const list: { url: string; file?: File }[] = initial.map((url) => ({ url }));
  const free = (x: { url: string; file?: File }) => void (x.file && URL.revokeObjectURL(x.url));
  return {
    release: () => list.forEach(free),
    mount: (el: HTMLElement) =>
      mountField(
        el,
        list,
        (x, i) => photoItem(x.file ? x.url : safeHttpUrl(x.url), i),
        (files, draw) => {
          list.push(...files.filter((f) => f.type.startsWith('image/')).map((file) => ({ url: URL.createObjectURL(file), file })));
          changed();
          draw();
        },
        (x) => {
          free(x);
          changed();
        }
      ),
    // 已上傳的會記住網址，中途失敗再按一次儲存不會重傳。image_url 是封面，也給舊版 /trip-old 用
    async save(bucket: string): Promise<{ images: string[]; image_url: string | null }> {
      for (const x of [...list]) {
        if (!x.file) continue;
        const url = await uploadPhoto(x.file, bucket);
        free(x);
        x.url = url;
        x.file = undefined;
      }
      const images = list.map((x) => x.url);
      return { images, image_url: images[0] ?? null };
    },
  };
}

// ---- 注意事項與地鐵圖的附件：圖片和文件放同一個框，按儲存才上傳 ----

export const isImage = (f: NoteFile) => f.type.startsWith('image/');
const sizeText = (n: number) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
const fileIcon = (type: string) =>
  type === 'application/pdf' ? 'file-type-pdf' : /sheet|excel/.test(type) ? 'table' : /presentation|powerpoint/.test(type) ? 'presentation' : 'file-text';

// 文件一列；沒有網址時顯示 hint。PDF 與文字檔直接在瀏覽器看，其他格式下載時用原本的檔名
export function fileRow(f: NoteFile, url: string, hint: string): string {
  const inner = `${icon(fileIcon(f.type))}<span>${esc(f.name)}<small>${url ? sizeText(f.size) : hint}</small></span>`;
  if (!url) return `<div class="ta-file">${inner}</div>`;
  const inline = f.type === 'application/pdf' || f.type === 'text/plain';
  const href = inline ? url : `${url}${url.includes('?') ? '&' : '?'}download=${encodeURIComponent(f.name)}`;
  return `<a class="ta-file" data-path="${esc(f.path)}" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${inner}</a>`;
}

export const filesHtml = `<div class="ta-fld"><span>圖片與文件</span><div class="ta-photos" data-slot="photos"></div>
<label class="ta-ghost ta-w ta-drop" data-photo-drop>${icon('paperclip')}<span class="ta-drop-mouse">拖圖片或文件到這裡，或點一下選檔案</span><span class="ta-drop-touch">選圖片或文件</span><input data-role="photo-files" type="file" accept="image/*,${FILE_ACCEPT}" multiple hidden><small data-photo-note role="status"></small></label>
<small class="ta-sub">圖片、PDF、Word、Excel、PowerPoint、純文字，每個 ${MAX_FILE_MB}MB 以內</small></div>`;

interface Attachment {
  saved?: NoteFile; // 已經在儲存空間裡
  file?: File; // 還沒上傳
  preview?: string;
}

// upload：檔案要放到哪裡；urlOf：已存圖片的網址
export function fileField(initial: NoteFile[], upload: (file: File) => Promise<NoteFile>, urlOf: (path: string) => string, changed: () => void) {
  const list: Attachment[] = initial.map((saved) => ({ saved }));
  const uploaded: string[] = [];
  const free = (x: Attachment) => void (x.preview && URL.revokeObjectURL(x.preview));
  const item = (x: Attachment, i: number) => {
    const src = x.preview || (x.saved && isImage(x.saved) ? safeHttpUrl(urlOf(x.saved.path)) : '');
    if (src) return photoItem(src, i);
    const name = x.saved?.name ?? x.file!.name;
    return `<span class="ta-doc">${icon(fileIcon(x.saved?.type ?? x.file!.type))}<small>${esc(name)}</small><button type="button" data-remove="${i}" aria-label="移除 ${esc(name)}">${icon('x')}</button></span>`;
  };
  return {
    count: () => list.length,
    release: () => list.forEach(free),
    uploaded: () => uploaded, // 這次上傳過的，沒存成時由呼叫端清掉
    mount: (el: HTMLElement) =>
      mountField(
        el,
        list,
        item,
        (files, draw) => {
          // 點選進來的還沒檢查過(拖進來的已經檢查過，再檢查一次結果相同)
          const { photos, note } = pickFiles(files);
          $('[data-photo-note]', el)!.textContent = note;
          list.push(...photos.map((file) => ({ file, preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined })));
          changed();
          draw();
        },
        (x) => {
          free(x);
          changed();
        },
        pickFiles
      ),
    async save(): Promise<NoteFile[]> {
      for (const x of [...list]) {
        if (!x.file) continue;
        x.saved = await upload(x.file);
        uploaded.push(x.saved.path);
        x.file = undefined;
      }
      return list.map((x) => x.saved!);
    },
  };
}

// 景點、走法：選了就上傳，直接改傳進來的 images 陣列；上傳中鎖住儲存鈕
export function mountPhotos(el: HTMLElement, images: string[], save: HTMLButtonElement, changed: () => void) {
  let uploading = 0;
  mountField(
    el,
    images,
    (url, i) => photoItem(safeHttpUrl(url), i),
    async (files, draw) => {
      for (const file of files) {
        uploading++;
        save.disabled = true;
        try {
          images.push(await uploadPhoto(file));
          changed();
          toast('照片上傳成功');
        } catch (err: any) {
          toast(`照片上傳失敗：${err.message}`);
        } finally {
          uploading--;
          save.disabled = uploading > 0;
        }
        draw();
      }
    },
    changed
  );
}
