// 優惠券與地鐵圖(全站共用；只有站長能增刪)，以及每趟行程要顯示哪些地鐵圖分類。
import { safeHttpUrl } from '../escape-html';
import { uploadPhoto } from './data';
import { deleteRow, insertRow, updateRow } from './data-more';
import { activeCategories } from './more';
import { confirmSheet, openSheet, popSheet, toast } from './sheet';
import { canEdit, render, state } from './store';
import type { Coupon, SubwayMap, TripCategory } from './types';
import { $, actions, chip, empty, esc, externalLink, icon, linkify } from './ui';
import { offlineBlocked, runWrite } from './write';

const FAILED = '<p class="ta-sub">讀取失敗，重新整理再試。</p>';
const isAdmin = () => state.identity.isAdmin;

export const mapCategories = () =>
  [...new Set((state.data.resources?.maps ?? []).map((m) => m.category))].sort((a, b) => a.localeCompare(b, 'zh-Hant'));

// ---- 表單裡的圖片欄位：按儲存才上傳 ----

const photoHtml = `<div class="ta-fld"><span>圖片</span><div class="ta-photos" data-slot="photo"></div>
<label class="ta-ghost ta-w">${icon('camera')}拍照或選照片<input type="file" accept="image/*" data-role="file" hidden></label></div>`;

function photoField(initial: string, changed: () => void) {
  let url = initial;
  let file: File | null = null;
  let preview = '';
  const release = () => preview && URL.revokeObjectURL(preview);
  const draw = (el: HTMLElement) => {
    const src = preview || safeHttpUrl(url);
    $('[data-slot="photo"]', el)!.innerHTML = src
      ? `<span><img src="${esc(src)}" alt=""><button type="button" data-role="remove" aria-label="移除圖片">${icon('x')}</button></span>`
      : '';
    $('[data-role="remove"]', el)?.addEventListener('click', () => {
      release();
      preview = url = '';
      file = null;
      changed();
      draw(el);
    });
  };
  return {
    release,
    has: () => !!(file || url),
    mount(el: HTMLElement) {
      draw(el);
      $<HTMLInputElement>('[data-role="file"]', el)!.addEventListener('change', (e) => {
        const input = e.target as HTMLInputElement;
        const next = input.files?.[0];
        input.value = '';
        if (!next || !next.type.startsWith('image/')) return;
        release();
        file = next;
        preview = URL.createObjectURL(next);
        changed();
        draw(el);
      });
    },
    async save(bucket: string): Promise<string | null> {
      if (file) {
        url = await uploadPhoto(file, bucket);
        file = null;
      }
      return url || null;
    },
  };
}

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
      const image = safeHttpUrl(c.image_url);
      const link = safeHttpUrl(c.link_url);
      return `<article class="ta-coupon">${image ? `<button type="button" data-a="photo" data-v="${esc(image)}" aria-label="放大 ${esc(c.title)}"><img src="${esc(image)}" alt="" loading="lazy"></button>` : ''}
<div><p class="ta-nm">${esc(c.title)}</p>${c.description ? `<p class="ta-note ta-sub">${linkify(c.description)}</p>` : ''}${link ? externalLink(link, 'ta-link', `前往查看 ${icon('external-link')}`) : ''}</div>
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
  const photo = photoField(coupon?.image_url ?? '', () => (dirty = true));
  openSheet({
    dirty: () => dirty,
    closed: photo.release,
    view: () => ({
      title: coupon ? '修改優惠券' : '新增優惠券',
      body: `${textField('ta-c-title', '名稱（必填）', coupon?.title)}
<label class="ta-fld"><span>說明</span><textarea id="ta-c-desc">${esc(coupon?.description ?? '')}</textarea></label>
${textField('ta-c-link', '網址', coupon?.link_url, 'type="url" inputmode="url"')}${photoHtml}`,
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
          const row = { ...fields, image_url: await photo.save('travel_coupons') };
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
<p class="ta-sub ta-mb">${canEdit() ? '點分類決定這一趟顯示哪些圖，大家都看得到。' : '點分類只影響你現在看到的。'}</p>`;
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
              const image = safeHttpUrl(m.image_url);
              const link = safeHttpUrl(m.external_url);
              return `<figure>${image ? `<button type="button" data-a="photo" data-v="${esc(image)}" aria-label="放大 ${esc(m.title)}"><img src="${esc(image)}" alt="" loading="lazy"></button>` : ''}
<figcaption><span>${esc(m.title)}</span><span class="ta-acts">${link ? externalLink(link, '', icon('external-link')) : ''}${isAdmin() ? `<button type="button" data-a="map-delete" data-v="${esc(m.id)}" aria-label="刪除 ${esc(m.title)}">${icon('trash')}</button>` : ''}</span></figcaption></figure>`;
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

actions['map-new'] = () => {
  if (!isAdmin() || offlineBlocked()) return;
  let dirty = false;
  const photo = photoField('', () => (dirty = true));
  openSheet({
    dirty: () => dirty,
    closed: photo.release,
    view: () => ({
      title: '上傳地鐵圖',
      body: `${textField('ta-m-title', '名稱（必填）', '')}
${textField('ta-m-cat', '分類（必填）', shown?.only, 'list="ta-m-cats" placeholder="例如 東京"')}<datalist id="ta-m-cats">${mapCategories().map((c) => `<option value="${esc(c)}">`).join('')}</datalist>
${textField('ta-m-link', '原始網址', '', 'type="url" inputmode="url"')}${photoHtml}`,
      footer: '<button type="button" class="ta-main" data-role="save">上傳</button>',
    }),
    mount: (el) => {
      photo.mount(el);
      el.addEventListener('input', () => (dirty = true));
      $('[data-role="save"]', el)!.addEventListener('click', async (e) => {
        el.querySelectorAll('.ta-err').forEach((n) => n.remove());
        const title = valueOf(el, 'ta-m-title');
        const category = valueOf(el, 'ta-m-cat');
        const link = valueOf(el, 'ta-m-link');
        if (!title) return fieldError(el, 'ta-m-title', '請輸入名稱');
        if (!category) return fieldError(el, 'ta-m-cat', '請輸入分類');
        if (link && !/^https?:\/\//i.test(link)) return fieldError(el, 'ta-m-link', '網址要以 http 開頭');
        if (!photo.has()) return toast('請先選一張圖片');
        const ok = await runWrite('上傳地鐵圖', async () => {
          const image_url = await photo.save('travel_subway_maps');
          state.data.resources!.maps.push(await insertRow<SubwayMap>('travel_subway_maps', { title, category, external_url: link || null, image_url: image_url! }));
        }, e.currentTarget as HTMLElement);
        if (!ok) return;
        if (el.isConnected) popSheet(1);
        toast('地鐵圖上傳好了');
      });
    },
  });
};

actions['map-delete'] = (id) => {
  const map = state.data.resources?.maps.find((m) => String(m.id) === id);
  if (!map || !isAdmin() || offlineBlocked()) return;
  confirmSheet({
    title: `刪除「${map.title}」？`,
    message: '刪掉就找不回來了。',
    confirm: '刪除地鐵圖',
    run: () =>
      void runWrite('刪除地鐵圖', async () => {
        await deleteRow('travel_subway_maps', id);
        state.data.resources!.maps = state.data.resources!.maps.filter((m) => String(m.id) !== id);
      }).then((ok) => ok && toast('刪除了一張地鐵圖')),
  });
};
