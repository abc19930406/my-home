// 拖照片進表單就新增：把拖進來的檔案放進表單原本的 <input type="file"> 並觸發 change，
// 上傳、預覽、大小檢查都沿用各頁自己的 change 處理，這裡不碰上傳。
// 標記：框框加 data-photo-drop(裡面包 input)，框內放一個 data-photo-note 顯示沒加入的原因。

const nameOf = (files: File[]) => (files.length > 1 ? `${files.length} 個檔案` : `「${files[0].name}」`);
// iPhone／Mac 的格式，Chrome 與 Android 多半顯示不出來，存進去朋友會看到破圖
const unreadable = (f: File) => /^image\/(hei[cf]|tiff)/i.test(f.type) || /\.(hei[cf]|tiff?)$/i.test(f.name);

export function pickPhotos(files: File[]): { photos: File[]; note: string } {
  if (!files.length) return { photos: [], note: '讀不到這張照片，請先存到電腦再拖進來' };
  const blocked = files.filter(unreadable);
  const others = files.filter((f) => !unreadable(f) && !f.type.startsWith('image/'));
  const good = files.filter((f) => !unreadable(f) && f.type.startsWith('image/'));
  const notes: string[] = [];
  if (blocked.length) notes.push(`${nameOf(blocked)}沒有加入：HEIC、TIFF 格式很多瀏覽器打不開，請先轉成 JPG`);
  if (others.length) notes.push(`${nameOf(others)}沒有加入：不是照片`);
  return { photos: good, note: notes.join('；') };
}

// ---- 文件(注意事項的附件)。清單要和儲存空間 trip_files 的 allowed_mime_types 一致 ----

const OFFICE = 'application/vnd.openxmlformats-officedocument.';
const FILE_TYPES: Record<string, string> = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', avif: 'image/avif',
  pdf: 'application/pdf', txt: 'text/plain',
  doc: 'application/msword', docx: `${OFFICE}wordprocessingml.document`,
  xls: 'application/vnd.ms-excel', xlsx: `${OFFICE}spreadsheetml.sheet`,
  ppt: 'application/vnd.ms-powerpoint', pptx: `${OFFICE}presentationml.presentation`,
};
export const FILE_ACCEPT = Object.keys(FILE_TYPES).map((ext) => `.${ext}`).join(',');
export const MAX_FILE_MB = 20;

// 有些系統不會告訴瀏覽器 Office 檔的格式，所以副檔名優先；沒有副檔名才看格式
export function fileTypeOf(f: { name: string; type: string }): { ext: string; type: string } | null {
  const ext = /\.([a-z0-9]+)$/i.exec(f.name)?.[1].toLowerCase() ?? '';
  if (FILE_TYPES[ext]) return { ext, type: FILE_TYPES[ext] };
  const known = ext ? undefined : Object.entries(FILE_TYPES).find(([, type]) => type === f.type);
  return known ? { ext: known[0], type: known[1] } : null;
}

export function pickFiles(files: File[]): { photos: File[]; note: string } {
  if (!files.length) return { photos: [], note: '讀不到這個檔案，請先存到電腦再拖進來' };
  const tooBig = (f: File) => f.size > MAX_FILE_MB * 1024 * 1024;
  const heic = files.filter(unreadable);
  const others = files.filter((f) => !unreadable(f) && !fileTypeOf(f));
  const big = files.filter((f) => fileTypeOf(f) && tooBig(f));
  const emptyFiles = files.filter((f) => fileTypeOf(f) && !f.size);
  const notes: string[] = [];
  if (heic.length) notes.push(`${nameOf(heic)}沒有加入：HEIC、TIFF 格式很多瀏覽器打不開，請先轉成 JPG`);
  if (others.length) notes.push(`${nameOf(others)}沒有加入：只能放圖片、PDF、Word、Excel、PowerPoint、純文字`);
  if (big.length) notes.push(`${nameOf(big)}沒有加入：超過 ${MAX_FILE_MB}MB`);
  if (emptyFiles.length) notes.push(`${nameOf(emptyFiles)}沒有加入：檔案是空的`);
  return { photos: files.filter((f) => fileTypeOf(f) && f.size && !tooBig(f)), note: notes.join('；') };
}

let guarded = false;
let fromPage = false; // 拖的是頁面上本來就有的圖(例如縮圖)，不是新照片

const hasFiles = (e: DragEvent) => !!e.dataTransfer?.types.includes('Files');

// 沒放在表單上時，瀏覽器預設會打開那張照片、離開頁面，填到一半的內容就沒了
function guardPage() {
  if (guarded) return;
  guarded = true;
  window.addEventListener('dragstart', () => (fromPage = true), true);
  window.addEventListener('dragend', () => (fromPage = false), true);
  for (const type of ['dragover', 'drop'] as const) {
    window.addEventListener(type, (e) => {
      if (e.defaultPrevented || !hasFiles(e)) return;
      e.preventDefault();
      e.dataTransfer!.dropEffect = 'none';
    });
  }
}

// form 的任何位置都能放；input 要在 data-photo-drop 的框框裡
export function bindPhotoDrop(form: HTMLElement, input: HTMLInputElement, pick = pickPhotos) {
  guardPage();
  const box = input.closest<HTMLElement>('[data-photo-drop]')!;
  const note = box.querySelector<HTMLElement>('[data-photo-note]')!;
  const leave = () => box.removeAttribute('data-over');

  input.addEventListener('change', () => (note.textContent = ''));
  form.addEventListener('dragover', (e) => {
    if (!hasFiles(e) || fromPage) return;
    e.preventDefault();
    e.dataTransfer!.dropEffect = 'copy';
    if (box.hasAttribute('data-over')) return;
    box.setAttribute('data-over', '');
    // 框框收在摺疊區裡時展開，才看得到加進去的照片
    const details = box.closest('details');
    if (details) details.open = true;
    box.scrollIntoView({ block: 'nearest' });
  });
  form.addEventListener('dragleave', (e) => {
    if (!form.contains(e.relatedTarget as Node | null)) leave();
  });
  form.addEventListener('drop', (e) => {
    leave();
    if (!hasFiles(e) || fromPage) return;
    e.preventDefault();
    const picked = pick([...e.dataTransfer!.files]);
    if (picked.photos.length) {
      const transfer = new DataTransfer();
      picked.photos.forEach((file) => transfer.items.add(file));
      input.files = transfer.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }
    note.textContent = picked.note;
  });
}
