// 新增／編輯景點表單：貼連結帶入、地圖長按帶入、照片、不公開開關(TRIP_REDESIGN_SPEC 4.8)。
import { safeHttpUrl } from '../escape-html';
import { extractMapsUrl, resolveUrls } from '../maps-link';
import { findNearbyDuplicate, matchType } from '../spot-import';
import { insertSpot, updateSpots, uploadPhoto, type SpotInput } from './data';
import type { LatLng } from './geo';
import { loadGoogle, mapsKey, panTo } from './map';
import { closeSheets, openSheet, popSheet, sheetOpen, toast } from './sheet';
import { moveWithUndo } from './spot-move';
import { canEdit, render, spotById, state, tripById, trips, upsertSpots } from './store';
import { $, esc, icon } from './ui';
import { offlineBlocked, runWrite } from './write';

export interface SpotDraft {
  name: string;
  address: string;
  placeId: string | null;
  lat: number | null;
  lng: number | null;
  typeId: string;
  subId: string;
  isPrivate: boolean;
}

const BLANK: SpotDraft = { name: '', address: '', placeId: null, lat: null, lng: null, typeId: '', subId: '', isPrivate: false };

// Google 地點資料 → 表單欄位；類型依名稱對應，住宿自動打開不公開
export function draftFromPlace(placeId: string, place: any): Partial<SpotDraft> {
  const match = matchType(place.types || []);
  const type = match ? state.data.types.find((t) => t.name === match.type) : undefined;
  const sub = type && match?.sub ? state.data.subtypes.find((s) => String(s.spot_type_id) === String(type.id) && s.name === match.sub) : undefined;
  return {
    name: place.displayName || '',
    address: place.formattedAddress || '',
    placeId,
    lat: place.location?.lat() ?? null,
    lng: place.location?.lng() ?? null,
    typeId: type ? String(type.id) : '',
    subId: sub ? String(sub.id) : '',
    isPrivate: !!type?.is_lodging,
  };
}

const option = (value: string, label: string, selected: string) =>
  `<option value="${esc(value)}"${value === selected ? ' selected' : ''}>${esc(label)}</option>`;

const typeOptions = (selected: string) =>
  option('', '先不選', selected) + state.data.types.map((t) => option(String(t.id), `${t.emoji || ''} ${t.name}`.trim(), selected)).join('');

const subOptions = (typeId: string, selected: string) =>
  option('', '先不選', selected) +
  state.data.subtypes.filter((s) => !typeId || String(s.spot_type_id) === typeId).map((s) => option(String(s.id), `${s.emoji || ''} ${s.name}`.trim(), selected)).join('');

// 用 place_id 查地點詳情；貼連結和地圖點地標共用，查的欄位一樣
export async function fetchPlace(placeId: string): Promise<any> {
  const maps = await loadGoogle();
  const { Place } = await maps.importLibrary('places');
  const place = new Place({ id: placeId, requestedLanguage: 'zh-TW' });
  await place.fetchFields({ fields: ['displayName', 'formattedAddress', 'location', 'types'] });
  if (!place.location) throw new Error('查不到這個地點的座標');
  return place;
}

// 存過同一個地點、或附近有很像的景點時的提醒；沒有就回空字串
export function duplicateNotice(draft: Pick<SpotDraft, 'name' | 'placeId' | 'lat' | 'lng'>): string {
  const where = (tripId: unknown) => tripById(tripId)?.name ?? '未歸屬行程';
  const same = state.data.spots.filter((s) => draft.placeId && s.place_id === draft.placeId);
  if (same.length) {
    const names = [...new Set(same.map((s) => `「${where(s.trip_id)}」`))].join('、');
    return `已在${names}（${same[0].name}），仍可儲存`;
  }
  const near = draft.lat != null && draft.lng != null
    ? findNearbyDuplicate({ name: draft.name, lat: draft.lat, lng: draft.lng }, state.data.spots)
    : null;
  return near ? `可能重複：「${near.spot.name}」在「${where(near.spot.trip_id)}」，相距 ${Math.round(near.meters)} 公尺，仍可儲存` : '';
}

async function geocode(request: { address: string } | { location: LatLng }): Promise<any | null> {
  const maps = await loadGoogle();
  const { Geocoder } = await maps.importLibrary('geocoding');
  try {
    const { results } = await new Geocoder().geocode({ ...request, language: 'zh-TW' });
    return results?.[0] ?? null;
  } catch {
    return null;
  }
}

// 地圖上長按：查出地址後開表單，名稱留給使用者填
export async function openSpotFormAt(point: LatLng) {
  if (!canEdit() || sheetOpen() || offlineBlocked()) return;
  const hit = await geocode({ location: point }).catch(() => null);
  if (sheetOpen()) return;
  openSpotForm({ prefill: { lat: point.lat, lng: point.lng, address: hit?.formatted_address ?? '' } });
}

export function openSpotForm(options: { id?: string; prefill?: Partial<SpotDraft>; link?: string }) {
  if (!canEdit() || offlineBlocked()) return;
  const spot = options.id ? spotById(options.id) : null;
  if (options.id && !spot) return;

  const draft: SpotDraft = spot
    ? {
        name: spot.name || '',
        address: spot.address || '',
        placeId: spot.place_id ?? null,
        lat: spot.lat,
        lng: spot.lng,
        typeId: spot.spot_type_id ? String(spot.spot_type_id) : '',
        subId: spot.spot_subtype_id ? String(spot.spot_subtype_id) : '',
        isPrivate: spot.is_private === true,
      }
    : { ...BLANK, ...options.prefill };

  const images = [...(spot?.images ?? [])];
  // 目前的座標對應的是哪個地址；手動改過地址才需要重新定位
  let located = draft.lat != null ? draft.address : '';
  let dirty = false;
  let uploading = 0;
  let linkSeq = 0;

  const editableTrips = () => trips().filter((t) => state.identity.isAdmin || state.identity.editableTripIds.includes(String(t.id)));
  const moreOpen = !!(spot?.open_hours || spot?.price || images.length);
  const fromTrip = String(spot?.trip_id ?? state.tripId);
  // 新增時一定顯示；編輯時有別趟可搬才顯示
  const tripSelect =
    options.id && editableTrips().length < 2
      ? ''
      : `<label class="ta-fld"><span>所屬行程</span><select id="ta-f-trip">${editableTrips().map((t) => option(String(t.id), `${t.emoji || ''} ${t.name}`.trim(), fromTrip)).join('')}</select>${options.id ? '<small class="ta-sub">換行程會移出已排好的天數</small>' : ''}</label>`;

  const body = `${options.id ? '' : `<label class="ta-fld"><span>貼 Google 地圖的分享連結</span><input id="ta-f-link" inputmode="url" autocomplete="off" placeholder="貼上後自動帶入下面的資料"></label>`}
<p class="ta-status" data-slot="status" role="status" hidden></p>
<p class="ta-status ta-warn" data-slot="notice" hidden></p>
<label class="ta-fld"><span>名稱（必填）</span><input id="ta-f-name" value="${esc(draft.name)}" autocomplete="off"></label>
<div class="ta-two"><label class="ta-fld"><span>類型</span><select id="ta-f-type">${typeOptions(draft.typeId)}</select></label>
<label class="ta-fld"><span>子類型</span><select id="ta-f-sub">${subOptions(draft.typeId, draft.subId)}</select></label></div>
<label class="ta-fld"><span>地址（必填）</span><input id="ta-f-address" value="${esc(draft.address)}" autocomplete="off"></label>
<label class="ta-fld"><span>備註</span><textarea id="ta-f-note" placeholder="必點、訂位方式、注意事項">${esc(spot?.note ?? '')}</textarea></label>
<button type="button" class="ta-sw ta-mb" role="switch" id="ta-f-private" aria-checked="${draft.isPrivate}"><span>只給我和協作者看<br><small>住宿會自動打開</small></span><i></i></button>
<details${moreOpen ? ' open' : ''}><summary class="ta-link">更多欄位</summary>
${tripSelect}
<label class="ta-fld"><span>開放時間</span><input id="ta-f-hours" value="${esc(spot?.open_hours ?? '')}"></label>
<label class="ta-fld"><span>價格</span><input id="ta-f-price" value="${esc(spot?.price ?? '')}"></label>
<div class="ta-fld"><span>照片</span><div class="ta-photos" data-slot="photos"></div>
<label class="ta-ghost ta-w">${icon('photo')}選照片<input id="ta-f-files" type="file" accept="image/*" multiple hidden></label></div></details>`;

  openSheet({
    view: () => ({
      title: options.id ? '編輯景點' : '新增景點',
      body,
      footer: `<button type="button" class="ta-main" data-role="save">${options.id ? '儲存' : '新增'}</button>`,
    }),
    dirty: () => dirty,
    mount: (el) => {
      const field = <T extends HTMLElement = HTMLInputElement>(id: string) => $<T>(`#ta-f-${id}`, el)!;
      const value = (id: string) => $<HTMLInputElement>(`#ta-f-${id}`, el)?.value.trim() ?? '';
      const privacy = field<HTMLButtonElement>('private');
      const save = $<HTMLButtonElement>('[data-role="save"]', el)!;

      const say = (slot: 'status' | 'notice', text: string, error = false) => {
        const node = $(`[data-slot="${slot}"]`, el)!;
        node.textContent = text;
        node.hidden = !text;
        node.classList.toggle('ta-error', error);
      };
      const fieldError = (id: string, message: string) => {
        const input = field(id);
        const label = input.closest('.ta-fld')!;
        label.querySelector('.ta-err')?.remove();
        label.insertAdjacentHTML('beforeend', `<small class="ta-err" role="alert">${esc(message)}</small>`);
        input.focus();
      };

      const drawPhotos = () => {
        $('[data-slot="photos"]', el)!.innerHTML = images
          .map((url, i) => `<span><img src="${esc(safeHttpUrl(url))}" alt=""><button type="button" data-remove="${i}" aria-label="移除這張照片">${icon('x')}</button></span>`)
          .join('');
      };
      drawPhotos();
      $('[data-slot="photos"]', el)!.addEventListener('click', (e) => {
        const button = (e.target as Element).closest<HTMLElement>('[data-remove]');
        if (!button) return;
        images.splice(Number(button.dataset.remove), 1);
        dirty = true;
        drawPhotos();
      });
      field('files').addEventListener('change', async (e) => {
        const input = e.target as HTMLInputElement;
        const files = [...(input.files ?? [])];
        input.value = '';
        for (const file of files) {
          uploading++;
          save.disabled = true;
          try {
            images.push(await uploadPhoto(file));
            dirty = true;
            toast('照片上傳成功');
          } catch (err: any) {
            toast(`照片上傳失敗：${err.message}`);
          } finally {
            uploading--;
            save.disabled = uploading > 0;
          }
          drawPhotos();
        }
      });

      el.addEventListener('input', (e) => {
        if ((e.target as Element).id !== 'ta-f-link') dirty = true;
      });
      field<HTMLSelectElement>('type').addEventListener('change', () => {
        const typeId = value('type');
        field<HTMLSelectElement>('sub').innerHTML = subOptions(typeId, '');
        // 選住宿自動打開；改成別的類型不自動關，要自己關
        if (state.data.types.find((t) => String(t.id) === typeId)?.is_lodging) privacy.setAttribute('aria-checked', 'true');
      });
      privacy.addEventListener('click', () => {
        privacy.setAttribute('aria-checked', String(privacy.getAttribute('aria-checked') !== 'true'));
        dirty = true;
      });

      // ---- 貼連結帶入 ----
      const fill = (next: Partial<SpotDraft>) => {
        Object.assign(draft, next);
        located = draft.address;
        field('name').value = draft.name;
        field('address').value = draft.address;
        field<HTMLSelectElement>('type').value = draft.typeId;
        field<HTMLSelectElement>('sub').innerHTML = subOptions(draft.typeId, draft.subId);
        if (draft.isPrivate) privacy.setAttribute('aria-checked', 'true');
        dirty = true;
      };
      const warnDuplicate = () => say('notice', duplicateNotice(draft));

      const applyLink = async (text: string) => {
        if (!text.trim()) return;
        const url = extractMapsUrl(text);
        if (!url) return say('status', '這不是 Google 地圖的地點連結，欄位沒有變動', true);
        const seq = ++linkSeq;
        const stale = () => seq !== linkSeq || !el.isConnected;
        say('status', '查詢地點中…');
        try {
          await loadGoogle();
          const [placeId] = await resolveUrls([url], mapsKey);
          if (!placeId) throw new Error('認不出這個連結指向哪個地點');
          const place = await fetchPlace(placeId);
          if (stale()) return;
          // 存網址轉換回傳的 id(與 /import 相同)，不用 place.id
          fill(draftFromPlace(placeId, place));
          say('status', '已帶入，請確認內容後儲存');
          warnDuplicate();
        } catch (err: any) {
          if (stale()) return;
          console.warn('貼連結查詢失敗：', err);
          say('status', `${err.message}。欄位沒有變動，可改用上方搜尋框找店名`, true);
        }
      };
      const link = $<HTMLInputElement>('#ta-f-link', el);
      if (link) {
        // 直接讀剪貼簿，保留分享文字的換行
        link.addEventListener('paste', (e) => void applyLink(e.clipboardData?.getData('text') || ''));
        link.addEventListener('change', () => void applyLink(link.value));
        if (options.link) {
          link.value = options.link;
          void applyLink(options.link);
        }
      }

      // ---- 儲存 ----
      save.addEventListener('click', async () => {
        el.querySelectorAll('.ta-err').forEach((n) => n.remove());
        const name = value('name');
        const address = value('address');
        if (!name) return fieldError('name', '請輸入名稱');
        if (!address) return fieldError('address', '請輸入地址，或貼上 Google 地圖連結自動帶入');
        if (draft.lat == null || draft.lng == null || address !== located) {
          save.disabled = true;
          const hit = await geocode({ address }).catch(() => null);
          save.disabled = false;
          if (!el.isConnected) return;
          if (!hit) return fieldError('address', '查不到這個地址的位置，請改一下地址，或貼上 Google 地圖連結');
          draft.lat = hit.geometry.location.lat();
          draft.lng = hit.geometry.location.lng();
          located = address;
        }

        const payload: SpotInput = {
          name,
          address,
          place_id: draft.placeId,
          spot_type_id: value('type') || null,
          spot_subtype_id: value('sub') || null,
          is_private: privacy.getAttribute('aria-checked') === 'true',
          lat: draft.lat,
          lng: draft.lng,
          open_hours: value('hours'),
          price: value('price'),
          note: value('note'),
          images,
        };
        // 編輯時換行程不可直接改 trip_id，要走 move_spots(見下方)
        const tripId = options.id ? '' : value('trip') || String(state.tripId);
        const moveTo = options.id && value('trip') && value('trip') !== fromTrip ? value('trip') : '';
        let savedId = '';
        const ok = await runWrite(
          options.id ? '儲存景點' : '新增景點',
          async () => {
            const row = options.id
              ? (await updateSpots([options.id], payload))[0]
              : await insertSpot({ ...payload, trip_id: tripId, status: 'want' });
            savedId = String(row.id);
            upsertSpots([row]);
          },
          save
        );
        if (!ok) return;
        if (el.isConnected) popSheet(1);
        if (options.id) {
          if (!moveTo) return toast('改好了');
          await moveWithUndo([options.id], moveTo, { message: `改好了，搬到「${tripById(moveTo)?.name ?? ''}」`, after: closeSheets });
          return;
        }
        const here = String(tripId) === String(state.tripId);
        if (here) {
          state.filters.q = '';
          state.currentId = savedId;
        }
        render();
        toast(`加進「${tripById(tripId)?.name ?? ''}」了`);
        if (here && !sheetOpen() && payload.lat != null) panTo({ lat: payload.lat, lng: payload.lng! });
      });
    },
  });
}
