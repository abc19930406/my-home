// 新增／編輯收藏品項。照片在按下儲存時才上傳，中途放棄不會留下檔案。
import { safeHttpUrl } from '../escape-html';
import { insertItem, updateItems, uploadPhoto } from './data';
import { upsertItems } from './item-actions';
import { canAddItem, canEditItem } from './permissions';
import { openSheet, popSheet, toast } from './sheet';
import { render, state, trips } from './store';
import type { Item } from './types';
import { $, actions, esc, icon } from './ui';
import { countryOf, itemById } from './view-items';
import { offlineBlocked, runWrite } from './write';

const same = (a: unknown, b: unknown) => String(a) === String(b);
const option = (value: unknown, label: string, selected: unknown) =>
  `<option value="${esc(value)}"${same(value, selected ?? '') ? ' selected' : ''}>${esc(label)}</option>`;

export const addableCountries = () => state.data.countries.filter((c) => canAddItem(state.identity, c.id));

function categoryOptions(selected: unknown) {
  const cats = state.data.shelf?.categories ?? [];
  return (
    option('', '未分類', selected) +
    cats
      .filter((c) => c.parent_id == null)
      .map((c) => option(c.id, c.name, selected) + cats.filter((s) => same(s.parent_id, c.id)).map((s) => option(s.id, `　${c.name}・${s.name}`, selected)).join(''))
      .join('')
  );
}

function tripOptions(countryId: string, selected: unknown) {
  const country = state.data.countries.find((c) => same(c.id, countryId));
  return (
    option('', `${country?.name ?? ''}一般收藏`, selected) +
    trips().filter((t) => same(t.country_id, countryId)).map((t) => option(t.id, t.name, selected)).join('')
  );
}

export function openItemForm(id?: string) {
  const item = id ? itemById(id) : null;
  if (offlineBlocked() || (id && (!item || !canEditItem(state.identity, item)))) return;
  const countries = addableCountries();
  if (!item && !countries.length) return;

  // 新增時預設目前看的國家；範圍是「這趟＋一般」時歸屬仍預設一般收藏
  const countryId = String(item?.country_id ?? (countries.some((c) => same(c.id, countryOf())) ? countryOf() : countries[0].id));
  let imageUrl = item?.image_url ?? '';
  let file: File | null = null;
  let preview = '';
  let dirty = false;

  const countrySelect =
    countries.length > 1
      ? `<label class="ta-fld"><span>國家</span><select id="ta-i-country">${countries.map((c) => option(c.id, `${c.emoji || ''} ${c.name}`.trim(), countryId)).join('')}</select></label>`
      : '';
  const body = `<div class="ta-fld"><span>照片</span><div class="ta-photos" data-slot="photo"></div>
<label class="ta-ghost ta-w">${icon('camera')}拍照或選照片<input id="ta-i-file" type="file" accept="image/*" hidden></label></div>
<label class="ta-fld"><span>品名（必填）</span><input id="ta-i-name" value="${esc(item?.name ?? '')}" autocomplete="off"></label>
<label class="ta-fld"><span>分類</span><select id="ta-i-cat">${categoryOptions(item?.category_id)}</select></label>
${countrySelect}
<label class="ta-fld"><span>屬於</span><select id="ta-i-trip">${tripOptions(countryId, item?.trip_id)}</select></label>
<label class="ta-fld"><span>備註</span><textarea id="ta-i-note" placeholder="規格、價格、哪裡買">${esc(item?.note ?? '')}</textarea></label>`;

  openSheet({
    view: () => ({
      title: item ? '編輯品項' : '新增品項',
      body,
      footer: `<button type="button" class="ta-main" data-role="save">${item ? '儲存' : '新增'}</button>`,
    }),
    dirty: () => dirty,
    closed: () => preview && URL.revokeObjectURL(preview),
    mount: (el) => {
      const field = <T extends HTMLElement = HTMLInputElement>(name: string) => $<T>(`#ta-i-${name}`, el)!;
      const value = (name: string) => $<HTMLInputElement>(`#ta-i-${name}`, el)?.value.trim() ?? '';
      const save = $<HTMLButtonElement>('[data-role="save"]', el)!;

      const drawPhoto = () => {
        const src = preview || safeHttpUrl(imageUrl);
        $('[data-slot="photo"]', el)!.innerHTML = src
          ? `<span><img src="${esc(src)}" alt=""><button type="button" data-role="remove" aria-label="移除照片">${icon('x')}</button></span>`
          : '';
        $('[data-role="remove"]', el)?.addEventListener('click', () => {
          if (preview) URL.revokeObjectURL(preview);
          preview = imageUrl = '';
          file = null;
          dirty = true;
          drawPhoto();
        });
      };
      drawPhoto();

      field('file').addEventListener('change', (e) => {
        const input = e.target as HTMLInputElement;
        const next = input.files?.[0];
        input.value = '';
        if (!next) return;
        if (preview) URL.revokeObjectURL(preview);
        file = next;
        preview = URL.createObjectURL(next);
        dirty = true;
        drawPhoto();
      });
      el.addEventListener('input', () => (dirty = true));
      $<HTMLSelectElement>('#ta-i-country', el)?.addEventListener('change', () => {
        field<HTMLSelectElement>('trip').innerHTML = tripOptions(value('country'), '');
      });

      save.addEventListener('click', async () => {
        el.querySelectorAll('.ta-err').forEach((n) => n.remove());
        const name = value('name');
        if (!name) {
          field('name').closest('.ta-fld')!.insertAdjacentHTML('beforeend', '<small class="ta-err" role="alert">請輸入品名</small>');
          return field('name').focus();
        }
        const payload: Partial<Item> = {
          name,
          note: value('note') || null,
          category_id: value('cat') || null,
          country_id: value('country') || countryId,
          trip_id: value('trip') || null,
        };
        const ok = await runWrite(
          item ? '儲存品項' : '新增品項',
          async () => {
            if (file) imageUrl = await uploadPhoto(file, 'japan_images');
            payload.image_url = imageUrl || null;
            const row = item
              ? (await updateItems([String(item.id)], payload))[0]
              : await insertItem({ ...payload, created_by: state.identity.userId });
            upsertItems([row]);
          },
          save
        );
        if (!ok) return;
        if (el.isConnected) popSheet(1);
        render();
        toast(item ? '改好了' : '加進收藏了');
      });
    },
  });
}

actions['item-new'] = () => openItemForm();
actions['item-edit'] = (id) => openItemForm(id);
