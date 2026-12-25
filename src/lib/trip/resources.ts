// 優惠券與地鐵圖(全站共用；只有站長能增刪)，以及每趟行程要顯示哪些地鐵圖分類。
import { safeHttpUrl } from '../escape-html';
import { fileTypeOf } from '../photo-drop';
import { updateRoute, uploadPhoto } from './data';
import { deleteRow, insertRow, updateRow } from './data-more';
import { removeSubwayFiles, subwayFileUrl, uploadSubwayFile } from './data-notes';
import { activeCategories, emptiedCategory, imagesOf } from './more';
import { fileField, fileRow, filesHtml, isImage, photoField, photosHtml, thumbs } from './photos';
import { confirmSheet, openSheet, popSheet, toast } from './sheet';
import { isHostTrip } from './own-trip';
import { canEdit, render, spotById, state, trip, tripById } from './store';
import type { Coupon, NoteFile, SubwayMap, TripCategory } from './types';
import { $, actions, chip, empty, esc, externalLink, icon, linkify } from './ui';
import { offlineBlocked, runWrite } from './write';

const FAILED = '<p class="ta-sub">讀取失敗，重新整理再試。</p>';
const NOT_CLEAN = '但有文件沒刪掉';
const isAdmin = () => state.identity.isAdmin;

export const mapCategories = () =>
  [...new Set((state.data.resources?.maps ?? []).map((m) => m.category))].sort((a, b) => a.localeCompare(b, 'zh-Hant'));

const fieldError = (el: HTMLElement, id: string, message: string) => {
  const input = $(`#${id}`, el)!;
  input.closest('.ta-fld')!.insertAdjacentHTML('beforeend', `<small class="ta-err" role="alert">${message}</small>`);
  input.focus();
};
const textField = (id: string, label: string, value: unknown, extra = '') =>
  `<label class="ta-fld"><span>${label}</span><input id="${id}" value="${esc(value ?? '')}" autocomplete="off" ${extra}></label>`;
const valueOf = (el: HTMLElement, id: string) => $<HTMLInputElement>(`#${id}`, el)!.value.trim();

// ---- 優惠券 ----

function couponsBody() {
  const list = state.data.resources?.coupons;
  if (!list) return FAILED;
  if (!list.length) return empty('ticket', '還沒有優惠券', '上傳藥妝店或百貨的折扣圖，結帳時放大給店員看。');
  return list
    .map((c) => {
      const [image, ...more] = imagesOf(c).map((url) => safeHttpUrl(url)).filter(Boolean);
      const link = safeHttpUrl(c.link_url);
      return `<article class="ta-coupon">${image ? `<button type="button" data-a="photo" data-v="${esc(image)}" aria-label="放大 ${esc(c.title)}"><img src="${esc(image)}" alt="" loading="lazy"></button>` : ''}
<div><p class="ta-nm">${esc(c.title)}</p>${c.description ? `<p class="ta-note ta-sub">${linkify(c.description)}</p>` : ''}${link ? externalLink(link, 'ta-link', `前往查看 ${icon('external-link')}`) : ''}${thumbs(more)}</div>
${isAdmin() ? `<span class="ta-acts"><button type="button" data-a="coupon-edit" data-v="${esc(c.id)}" aria-label="修改">${icon('pencil')}</button><button type="button" data-a="coupon-delete" data-v="${esc(c.id)}" aria-label="刪除">${icon('trash')}</button></span>` : ''}</article>`;
    })
    .join('');
}

actions.coupons = () =>
  openSheet({
    live: true,
    view: () => ({
      title: '優惠券',
      body: couponsBody(),
      footer: isAdmin() && state.data.resources ? `<button type="button" class="ta-main" data-a="coupon-new">${icon('plus')}新增優惠券</button>` : undefined,
    }),
  });

const couponById = (id: string) => state.data.resources?.coupons.find((c) => String(c.id) === id) ?? null;

function openCouponForm(coupon: Coupon | null) {
  if (!isAdmin() || offlineBlocked()) return;
  let dirty = false;
  const photo = photoField(imagesOf(coupon), () => (dirty = true));
  openSheet({
    dirty: () => dirty,
    closed: photo.release,
    view: () => ({
      title: coupon ? '修改優惠券' : '新增優惠券',
      body: `${textField('ta-c-title', '名稱（必填）', coupon?.title)}
<label class="ta-fld"><span>說明</span><textarea id="ta-c-desc">${esc(coupon?.description ?? '')}</textarea></label>
${textField('ta-c-link', '網址', coupon?.link_url, 'type="url" inputmode="url"')}${photosHtml('圖片', '拍照或選照片')}`,
      footer: '<button type="button" class="ta-main" data-role="save">儲存</button>',
    }),
    mount: (el) => {
      photo.mount(el);
      el.addEventListener('input', () => (dirty = true));
      $('[data-role="save"]', el)!.addEventListener('click', async (e) => {
        el.querySelectorAll('.ta-err').forEach((n) => n.remove());
        const title = valueOf(el, 'ta-c-title');
        const link = valueOf(el, 'ta-c-link');
        if (!title) return fieldError(el, 'ta-c-title', '請輸入名稱');
        if (link && !/^https?:\/\//i.test(link)) return fieldError(el, 'ta-c-link', '網址要以 http 開頭');
        const fields = { title, description: valueOf(el, 'ta-c-desc') || null, link_url: link || null };
        const ok = await runWrite('儲存優惠券', async () => {
          const row = { ...fields, ...(await photo.save('travel_coupons')) };
          const list = state.data.resources!.coupons;
          if (coupon) {
            const saved = await updateRow<Coupon>('travel_coupons', coupon.id, row);
            list.splice(list.findIndex((c) => String(c.id) === String(coupon.id)), 1, saved);
          } else list.unshift(await insertRow<Coupon>('travel_coupons', row));
        }, e.currentTarget as HTMLElement);
        if (!ok) return;
        if (el.isConnected) popSheet(1);
        toast(coupon ? '優惠券改好了' : '優惠券加好了');
      });
    },
  });
}

actions['coupon-new'] = () => openCouponForm(null);
actions['coupon-edit'] = (id) => {
  const coupon = couponById(id);
  if (coupon) openCouponForm(coupon);
};
actions['coupon-delete'] = (id) => {
  const coupon = couponById(id);
  if (!coupon || !isAdmin() || offlineBlocked()) return;
  confirmSheet({
    title: `刪除「${coupon.title}」？`,
    message: '刪掉就找不回來了。',
    confirm: '刪除優惠券',
    run: () =>
      void runWrite('刪除優惠券', async () => {
        await deleteRow('travel_coupons', id);
        state.data.resources!.coupons = state.data.resources!.coupons.filter((c) => String(c.id) !== id);
      }).then((ok) => ok && toast('刪除了一張優惠券')),
  });
};

// ---- 地鐵圖 ----

// personal：沒有編輯權的人暫時自己篩選，不寫進資料庫；only：從走法點進來時只看那一類
let shown: { tripId: string; personal: Set<string> | null; only: string | null } | null = null;

const active = () =>
  shown!.only ? new Set([shown!.only]) : (shown!.personal ?? activeCategories(state.data.resources?.tripCategories ?? [], shown!.tripId));

function subwayBody() {
  const resources = state.data.resources;
  if (!resources || !shown) return FAILED;
  const all = mapCategories();
  const on = active();
  if (!all.length) return empty('map-2', '還沒有地鐵圖', '上傳後可以放大拖著看，也能指定給某一趟行程。');
  const head = shown.only
    ? `<p class="ta-mb"><b>${esc(shown.only)}</b>　<button type="button" class="ta-link" data-a="map-all">看全部分類</button></p>`
    : `<div class="ta-chips ta-wrap" role="group" aria-label="地鐵圖分類">${all.map((c) => chip(esc(c), 'map-cat', c, on.has(c))).join('')}</div>
<p class="ta-sub ta-mb">${canEdit() ? `點分類決定這一趟顯示哪些圖${isHostTrip(trip()) ? '，大家都看得到' : ''}。` : '點分類只影響你現在看到的。'}</p>`;
  const maps = resources.maps.filter((m) => on.has(m.category));
  if (!maps.length) return `${head}<p class="ta-sub">${shown.only ? '這個分類還沒有圖。' : '這一趟還沒指定地鐵圖分類。'}</p>`;
  const groups = [...new Set(maps.map((m) => m.category))];
  return (
    head +
    groups
      .map(
        (category) =>
          `<h3 class="ta-h3 ta-mb">${esc(category)}</h3><div class="ta-maps">${maps
            .filter((m) => m.category === category)
            .map((m) => {
              const [image, ...more] = imagesOf(m).map((url) => safeHttpUrl(url)).filter(Boolean);
              const link = safeHttpUrl(m.external_url);
              return `<figure>${image ? `<button type="button" data-a="photo" data-v="${esc(image)}" aria-label="放大 ${esc(m.title)}"><img src="${esc(image)}" alt="" loading="lazy"></button>` : ''}${thumbs(more)}
<figcaption><span>${esc(m.title)}</span><span class="ta-acts">${link ? externalLink(link, '', icon('external-link')) : ''}${isAdmin() ? `<button type="button" data-a="map-edit" data-v="${esc(m.id)}" aria-label="修改 ${esc(m.title)}">${icon('pencil')}</button><button type="button" data-a="map-delete" data-v="${esc(m.id)}" aria-label="刪除 ${esc(m.title)}">${icon('trash')}</button>` : ''}</span></figcaption>${(m.files ?? []).map((f) => fileRow(f, state.offline ? '' : subwayFileUrl(f.path), '沒有網路，打不開')).join('')}</figure>`;
            })
            .join('')}</div>`
      )
      .join('')
  );
}

actions.subway = (category) => {
  const tripId = String(state.tripId ?? '');
  if (shown?.tripId !== tripId) shown = { tripId, personal: null, only: null };
  shown.only = category || null;
  openSheet({
    live: true,
    view: () => ({
      title: '地鐵圖',
      body: subwayBody(),
      footer: isAdmin() && state.data.resources ? `<button type="button" class="ta-main" data-a="map-new">${icon('plus')}上傳地鐵圖</button>` : undefined,
    }),
  });
};
actions['map-all'] = () => {
  if (shown) shown.only = null;
  render();
};

actions['map-cat'] = (category, el) => {
  const resources = state.data.resources;
  if (!resources || !shown) return;
  const { tripId } = shown;
  if (!canEdit()) {
    const next = new Set(active());
    if (!next.delete(category)) next.add(category);
    shown.personal = next;
    return render();
  }
  const row = resources.tripCategories.find((c) => String(c.trip_id) === tripId && c.category === category);
  void runWrite(row ? '移出分類' : '加入分類', async () => {
    if (row) {
      await deleteRow('trip_subway_categories', row.id);
      resources.tripCategories = resources.tripCategories.filter((c) => c.id !== row.id);
    } else resources.tripCategories.push(await insertRow<TripCategory>('trip_subway_categories', { trip_id: tripId, category }));
  }, el);
};

const mapById = (id: string) => state.data.resources?.maps.find((m) => String(m.id) === id) ?? null;

// 圖片沿用原本的公開空間與 images 欄位，文件放 subway_files
const uploadMapFile = async (file: File): Promise<NoteFile> => {
  const type = fileTypeOf(file)!.type;
  return type.startsWith('image/') ? { path: await uploadPhoto(file, 'travel_subway_maps'), name: file.name, type, size: file.size } : uploadSubwayFile(file);
};

async function saveMap(map: SubwayMap | null, row: Partial<SubwayMap> & { category: string }) {
  const resources = state.data.resources!;
  if (!map) return void resources.maps.push(await insertRow<SubwayMap>('travel_subway_maps', row));
  const id = String(map.id);
  const { category } = row;
  // 舊分類沒有圖了：引用它的行程和走法改到新分類。先加新的再存圖，中途失敗重按一次可以接著做
  const old = emptiedCategory(resources.maps, id, category);
  // 朋友分享來的行程站長不能改，略過
  const links = old ? resources.tripCategories.filter((c) => c.category === old && isHostTrip(tripById(c.trip_id))) : [];
  for (const { trip_id } of links) {
    if (resources.tripCategories.some((c) => String(c.trip_id) === String(trip_id) && c.category === category)) continue;
    resources.tripCategories.push(await insertRow<TripCategory>('trip_subway_categories', { trip_id, category }));
  }
  for (const route of old ? state.data.routes.filter((r) => r.subway_map_category === old && isHostTrip(tripById(spotById(r.origin_spot_id)?.trip_id))) : [])
    Object.assign(route, await updateRoute(route.id, { subway_map_category: category }));
  const saved = await updateRow<SubwayMap>('travel_subway_maps', id, row);
  resources.maps = resources.maps.map((m) => (String(m.id) === id ? saved : m));
  if (old && shown?.only === old) shown.only = category;
  // 圖已經存好；沒移掉的舊分類底下沒有圖，畫面上看不到，所以失敗也不算沒存成
  for (const link of links) {
    try {
      await deleteRow('trip_subway_categories', link.id);
      resources.tripCategories = resources.tripCategories.filter((c) => c.id !== link.id);
    } catch (err) {
      console.warn('舊分類沒有移掉：', err);
    }
  }
}

function openMapForm(map: SubwayMap | null) {
  if (!isAdmin() || offlineBlocked()) return;
  let dirty = false;
  const before = map?.files ?? [];
  const attached: NoteFile[] = [...imagesOf(map).map((path) => ({ path, name: '圖片', type: 'image/*', size: 0 })), ...before];
  const files = fileField(attached, uploadMapFile, (path) => path, () => (dirty = true));
  openSheet({
    dirty: () => dirty,
    closed: () => {
      files.release();
      // 上傳了卻沒存成的文件不留在空間裡(圖片沿用原本做法，不清)
      const used = new Set((state.data.resources?.maps ?? []).flatMap((m) => (m.files ?? []).map((f) => f.path)));
      void removeSubwayFiles(files.uploaded().filter((p) => !/^https?:/i.test(p) && !used.has(p)));
    },
    view: () => ({
      title: map ? '修改地鐵圖' : '上傳地鐵圖',
      body: `${textField('ta-m-title', '名稱（必填）', map?.title)}
${textField('ta-m-cat', '分類（必填）', map ? map.category : shown?.only, 'list="ta-m-cats" placeholder="例如 東京"')}<datalist id="ta-m-cats">${mapCategories().map((c) => `<option value="${esc(c)}">`).join('')}</datalist>
${textField('ta-m-link', '原始網址', map?.external_url, 'type="url" inputmode="url"')}${filesHtml}<p class="ta-sub">地鐵圖和文件所有人都看得到，有個資的檔案請放注意事項。</p>`,
      footer: `<button type="button" class="ta-main" data-role="save">${map ? '儲存' : '上傳'}</button>`,
    }),
    mount: (el) => {
      files.mount(el);
      el.addEventListener('input', () => (dirty = true));
      $('[data-role="save"]', el)!.addEventListener('click', async (e) => {
        el.querySelectorAll('.ta-err').forEach((n) => n.remove());
        const title = valueOf(el, 'ta-m-title');
        const category = valueOf(el, 'ta-m-cat');
        const link = valueOf(el, 'ta-m-link');
        if (!title) return fieldError(el, 'ta-m-title', '請輸入名稱');
        if (!category) return fieldError(el, 'ta-m-cat', '請輸入分類');
        if (link && !/^https?:\/\//i.test(link)) return fieldError(el, 'ta-m-link', '網址要以 http 開頭');
        if (!files.count()) return toast('請先放一張圖片或一個文件');
        let gone: string[] = [];
        const ok = await runWrite(map ? '儲存地鐵圖' : '上傳地鐵圖', async () => {
          const all = await files.save();
          const images = all.filter(isImage).map((f) => f.path);
          const docs = all.filter((f) => !isImage(f));
          await saveMap(map, { title, category, external_url: link || null, images, image_url: images[0] ?? null, files: docs });
          gone = before.map((f) => f.path).filter((p) => !docs.some((f) => f.path === p));
        }, e.currentTarget as HTMLElement);
        if (!ok) return;
        if (el.isConnected) popSheet(1);
        const clean = await removeSubwayFiles(gone);
        const hidden = shown && !active().has(category) ? `，點上面的「${category}」就看得到` : '';
        toast(`${map ? '地鐵圖改好了' : '地鐵圖上傳好了'}${clean ? hidden : `，${NOT_CLEAN}`}`);
      });
    },
  });
}

actions['map-new'] = () => openMapForm(null);
actions['map-edit'] = (id) => {
  const map = mapById(id);
  if (map) openMapForm(map);
};

actions['map-delete'] = (id) => {
  const map = mapById(id);
  if (!map || !isAdmin() || offlineBlocked()) return;
  const docs = (map.files ?? []).map((f) => f.path);
  confirmSheet({
    title: `刪除「${map.title}」？`,
    message: `刪掉就找不回來了。${docs.length ? `${docs.length} 個文件會一起刪掉。` : ''}`,
    confirm: '刪除地鐵圖',
    run: () =>
      void runWrite('刪除地鐵圖', async () => {
        await deleteRow('travel_subway_maps', id);
        state.data.resources!.maps = state.data.resources!.maps.filter((m) => String(m.id) !== id);
      }).then(async (ok) => {
        if (ok) toast((await removeSubwayFiles(docs)) ? '刪除了一張地鐵圖' : `地鐵圖刪掉了，${NOT_CLEAN}`);
      }),
  });
};
