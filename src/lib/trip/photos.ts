// 多張照片：表單欄位(選了就上傳，按儲存才寫進資料)與縮圖列。景點與走法共用。
import { safeHttpUrl } from '../escape-html';
import { uploadPhoto } from './data';
import { toast } from './sheet';
import { $, esc, icon } from './ui';

// 縮圖列，點一下放大(actions.photo)
export function thumbs(images: string[] | null | undefined): string {
  const urls = (images ?? []).map((url) => safeHttpUrl(url)).filter(Boolean);
  return urls.length
    ? `<div class="ta-photos">${urls.map((url) => `<button type="button" data-a="photo" data-v="${esc(url)}" aria-label="放大照片"><img src="${esc(url)}" alt="" loading="lazy"></button>`).join('')}</div>`
    : '';
}

export const photosHtml = (label: string) => `<div class="ta-fld"><span>${label}</span><div class="ta-photos" data-slot="photos"></div>
<label class="ta-ghost ta-w">${icon('photo')}選${label}<input data-role="photo-files" type="file" accept="image/*" multiple hidden></label></div>`;

// 直接改傳進來的 images 陣列；上傳中鎖住儲存鈕
export function mountPhotos(el: HTMLElement, images: string[], save: HTMLButtonElement, changed: () => void) {
  let uploading = 0;
  const slot = $('[data-slot="photos"]', el)!;
  const draw = () => {
    slot.innerHTML = images
      .map((url, i) => `<span><img src="${esc(safeHttpUrl(url))}" alt=""><button type="button" data-remove="${i}" aria-label="移除這張照片">${icon('x')}</button></span>`)
      .join('');
  };
  draw();
  slot.addEventListener('click', (e) => {
    const button = (e.target as Element).closest<HTMLElement>('[data-remove]');
    if (!button) return;
    images.splice(Number(button.dataset.remove), 1);
    changed();
    draw();
  });
  $<HTMLInputElement>('[data-role="photo-files"]', el)!.addEventListener('change', async (e) => {
    const input = e.target as HTMLInputElement;
    const files = [...(input.files ?? [])];
    input.value = '';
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
  });
}
