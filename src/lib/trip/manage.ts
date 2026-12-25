// 整個網站共用的管理(只有站長)：國家與收藏協作者、景點類型、收藏分類、沒有歸屬的景點。
import { moveSpots } from './data';
import { deleteRow, insertRow, listWhere, updateRow } from './data-more';
import { categoryIds, reorder, validEmail } from './more';
import { closeSheets, confirmSheet, openSheet, popSheet, toast } from './sheet';
import { hostTrips, render, state } from './store';
import type { Category, Country, SpotSubtype, SpotType } from './types';
import { $, actions, empty, esc, icon } from './ui';
import { offlineBlocked, refresh, runWrite } from './write';

const same = (a: unknown, b: unknown) => String(a) === String(b);
const allowed = () => state.identity.isAdmin && !offlineBlocked();

export const act = (action: string, value: unknown, iconName: string, label: string, disabled = false) =>
  `<button type="button" data-a="${action}" data-v="${esc(value)}" aria-label="${esc(label)}"${disabled ? ' disabled' : ''}>${icon(iconName)}</button>`;
const line = (name: string, buttons: string, cls = '') => `<div class="ta-line ${cls}"><span>${name}</span><span class="ta-acts">${buttons}</span></div>`;
const addButton = (action: string, label: string) => `<button type="button" class="ta-main" data-a="${action}">${icon('plus')}${label}</button>`;
const textField = (id: string, label: string, value: unknown = '', extra = '') =>
  `<label class="ta-fld"><span>${label}</span><input id="${id}" value="${esc(value ?? '')}" autocomplete="off" ${extra}></label>`;

// 只有幾個欄位的新增／修改表單。save 回傳錯誤訊息代表沒送出
function form(title: string, body: string, save: (value: (id: string) => string, el: HTMLElement, button: HTMLElement) => Promise<[string, string] | boolean>, done: string) {
  let dirty = false;
  openSheet({
    dirty: () => dirty,
    view: () => ({ title, body, footer: '<button type="button" class="ta-main" data-role="save">儲存</button>' }),
    mount: (el) => {
      el.addEventListener('input', () => (dirty = true));
      $('[data-role="save"]', el)!.addEventListener('click', async (e) => {
        el.querySelectorAll('.ta-err').forEach((n) => n.remove());
        const result = await save((id) => $<HTMLInputElement>(`#${id}`, el)?.value.trim() ?? '', el, e.currentTarget as HTMLElement);
        if (Array.isArray(result)) {
          const input = $(`#${result[0]}`, el)!;
          input.closest('.ta-fld')!.insertAdjacentHTML('beforeend', `<small class="ta-err" role="alert">${result[1]}</small>`);
          return input.focus();
        }
        if (!result) return;
        if (el.isConnected) popSheet(1);
        render();
        toast(done);
      });
    },
  });
}

// 有東西在用就不給刪；送出前再向資料庫查一次
async function assertUnused(table: string, column: string, value: unknown, message: string) {
  if ((await listWhere(table, column, value)).length) throw new Error(message);
}

// 站長看不到朋友的行程，有沒有在用要等資料庫的外鍵擋下來才知道
async function deleteShared(table: string, id: unknown, what: string) {
  try {
    await deleteRow(table, id);
  } catch (err: any) {
    throw new Error(/foreign key constraint/i.test(err?.message ?? '') ? `可能有朋友的行程在用這個${what}，不能刪` : err.message);
  }
}

function confirmDelete(title: string, message: string, label: string, run: () => Promise<void>) {
  confirmSheet({ title, message, confirm: '刪除', run: () => void runWrite(label, run).then((ok) => ok && toast('刪掉了')) });
}

// ---- 國家 ----

const sortedCountries = () => [...state.data.countries].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
const countryById = (id: unknown) => state.data.countries.find((c) => same(c.id, id)) ?? null;

actions.countries = () => {
  if (!state.identity.isAdmin) return;
  openSheet({
    live: true,
    view: () => ({
      title: '國家與收藏協作者',
      body: sortedCountries()
        .map((c, i, list) =>
          line(
            `${esc(c.emoji || '')} ${esc(c.name)}${c.is_default ? '<small>預設國家</small>' : ''}`,
            act('country-move', c.id, 'arrow-up', `${c.name} 上移`, i === 0) +
              act('country-move-down', c.id, 'arrow-down', `${c.name} 下移`, i === list.length - 1) +
              act('country-people', c.id, 'users', `${c.name} 收藏協作者`) +
              act('country-edit', c.id, 'pencil', `修改 ${c.name}`) +
              (!c.is_default ? act('country-delete', c.id, 'trash', `刪除 ${c.name}`) : '')
          )
        )
        .join(''),
      footer: addButton('country-new', '新增國家'),
    }),
  });
};

function moveCountry(id: string, step: number) {
  if (!allowed()) return;
  const changes = reorder(sortedCountries(), id, step);
  if (!changes.length) return;
  void runWrite('調整國家順序', async () => {
    for (const change of changes) Object.assign(countryById(change.id)!, await updateRow<Country>('countries', change.id, { sort_order: change.sort_order }));
  });
}
actions['country-move'] = (id) => moveCountry(id, -1);
actions['country-move-down'] = (id) => moveCountry(id, 1);

function countryForm(country: Country | null) {
  if (!allowed()) return;
  form(
    country ? '修改國家' : '新增國家',
    textField('ta-g-name', '名稱（必填）', country?.name) + textField('ta-g-emoji', '圖示', country?.emoji, 'maxlength="8"'),
    async (value, _el, button) => {
      const fields = { name: value('ta-g-name'), emoji: value('ta-g-emoji') || null };
      if (!fields.name) return ['ta-g-name', '請輸入國家名稱'];
      return runWrite('儲存國家', async () => {
        if (country) Object.assign(countryById(country.id)!, await updateRow<Country>('countries', country.id, fields));
        else {
          const sort_order = Math.max(0, ...state.data.countries.map((c) => c.sort_order ?? 0)) + 1;
          state.data.countries.push(await insertRow<Country>('countries', { ...fields, sort_order }));
        }
      }, button);
    },
    '國家存好了'
  );
}
actions['country-new'] = () => countryForm(null);
actions['country-edit'] = (id) => {
  const country = countryById(id);
  if (country) countryForm(country);
};

actions['country-delete'] = (id) => {
  const country = countryById(id);
  if (!country || country.is_default || !allowed()) return;
  const blocked = '這個國家底下還有行程或收藏，先移走再刪';
  if (state.data.trips.some((t) => same(t.country_id, id)) || state.data.shelf?.items.some((i) => same(i.country_id, id))) return toast(blocked);
  confirmDelete(`刪除國家「${country.name}」？`, '這個國家的商圈和收藏協作者名單也會移除。刪掉就找不回來了。', '刪除國家', async () => {
    await assertUnused('trips', 'country_id', id, blocked);
    await assertUnused('japan_items', 'country_id', id, blocked);
    await deleteShared('countries', id, '國家');
    state.data.countries = state.data.countries.filter((c) => !same(c.id, id));
    state.data.zones = state.data.zones.filter((z) => !same(z.country_id, id));
  });
};

// 收藏協作者：可以在這個國家新增收藏品
interface Member {
  id: string;
  user_email: string;
}
let members: { countryId: string; list: Member[] | null; failed: boolean };

actions['country-people'] = (countryId) => {
  const country = countryById(countryId);
  if (!country || !allowed()) return;
  const current: typeof members = { countryId, list: null, failed: false };
  members = current;
  openSheet({
    live: true,
    view: () => ({
      title: `${country.name} 的收藏協作者`,
      body: `<p class="ta-sub ta-mb">名單上的人可以在這個國家新增收藏品。</p>${
        members.failed
          ? '<p class="ta-sub">讀取失敗，關掉再打開一次。</p>'
          : !members.list
            ? '<div class="ta-sk"></div>'
            : members.list.map((m) => line(esc(m.user_email), act('member-remove', m.id, 'trash', `移除 ${m.user_email}`))).join('') || '<p class="ta-sub">還沒有人。</p>'
      }`,
      footer: members.list ? addButton('member-new', '加一個人') : undefined,
    }),
  });
  listWhere<Member>('country_collaborators', 'country_id', countryId)
    .then((list) => (current.list = list))
    .catch((err) => {
      console.warn('收藏協作者讀取失敗：', err);
      current.failed = true;
    })
    .finally(() => members === current && render());
};

actions['member-new'] = () => {
  if (!members.list || !allowed()) return;
  form(
    '加一個收藏協作者',
    textField('ta-g-email', '對方登入用的 Email', '', 'type="email" inputmode="email"'),
    async (value, _el, button) => {
      const email = value('ta-g-email').toLowerCase();
      if (!validEmail(email)) return ['ta-g-email', '這不是完整的 Email'];
      if (members.list!.some((m) => m.user_email.toLowerCase() === email)) return ['ta-g-email', '這個人已經在名單裡'];
      return runWrite('新增收藏協作者', async () => {
        members.list!.push(await insertRow<Member>('country_collaborators', { country_id: members.countryId, user_email: email }));
      }, button);
    },
    '加好了，對方重新整理後生效'
  );
};

actions['member-remove'] = (id) => {
  const member = members.list?.find((m) => same(m.id, id));
  if (!member || !allowed()) return;
  confirmSheet({
    title: '移除協作者？',
    message: `${member.user_email} 之後不能再在這個國家新增收藏品。`,
    confirm: '移除',
    run: () =>
      void runWrite('移除收藏協作者', async () => {
        await deleteRow('country_collaborators', id);
        members.list = members.list!.filter((m) => !same(m.id, id));
      }).then((ok) => ok && toast('移除了協作者')),
  });
};

// ---- 景點類型 ----

const chainTag = (t: { is_chain_store?: boolean | null }) => (t.is_chain_store ? '<small>連鎖店</small>' : '');
const typeName = (t: SpotType | SpotSubtype) => `${esc(t.emoji || '')} ${esc(t.name)}`;

function typesBody() {
  const { types, subtypes } = state.data;
  return (
    types
      .map(
        (t) =>
          line(
            `<b>${typeName(t)}</b>${chainTag(t)}`,
            act('subtype-new', t.id, 'plus', `${t.name} 新增子類型`) + act('type-delete', t.id, 'trash', `刪除 ${t.name}`)
          ) +
          subtypes
            .filter((s) => same(s.spot_type_id, t.id))
            .map((s) =>
              line(
                typeName(s),
                `<button type="button" class="ta-sw ta-mini" role="switch" aria-checked="${!!s.is_chain_store}" data-a="subtype-chain" data-v="${esc(s.id)}" aria-label="${esc(s.name)} 是連鎖店"><span>連鎖</span><i></i></button>` +
                  act('subtype-delete', s.id, 'trash', `刪除 ${s.name}`),
                'ta-sub-line'
              )
            )
            .join('')
      )
      .join('') || '<p class="ta-sub">還沒有類型。</p>'
  );
}

actions.types = () => {
  if (!state.identity.isAdmin) return;
  openSheet({ live: true, view: () => ({ title: '景點類型', body: typesBody(), footer: addButton('type-new', '新增類型') }) });
};

function typeForm(parent: SpotType | null) {
  if (!allowed()) return;
  form(
    parent ? `新增「${parent.name}」的子類型` : '新增類型',
    `${textField('ta-g-emoji', '圖示（必填）', '', 'maxlength="8"')}${textField('ta-g-name', '名稱（必填）')}
<label class="ta-sw"><span>是連鎖店</span><input type="checkbox" id="ta-g-chain"></label>`,
    async (value, el, button) => {
      const emoji = value('ta-g-emoji');
      const name = value('ta-g-name');
      if (!emoji) return ['ta-g-emoji', '請放一個圖示'];
      if (!name) return ['ta-g-name', '請輸入名稱'];
      const fields = { emoji, name, is_chain_store: $<HTMLInputElement>('#ta-g-chain', el)!.checked };
      return runWrite('新增類型', async () => {
        if (parent) state.data.subtypes.push(await insertRow<SpotSubtype>('spot_subtypes', { ...fields, spot_type_id: parent.id }));
        else state.data.types.push(await insertRow<SpotType>('spot_types', fields));
      }, button);
    },
    '類型加好了'
  );
}
actions['type-new'] = () => typeForm(null);
actions['subtype-new'] = (id) => {
  const parent = state.data.types.find((t) => same(t.id, id));
  if (parent) typeForm(parent);
};

actions['subtype-chain'] = (id, el) => {
  const sub = state.data.subtypes.find((s) => same(s.id, id));
  if (!sub || !allowed()) return;
  void runWrite('改連鎖店設定', async () => void Object.assign(sub, await updateRow<SpotSubtype>('spot_subtypes', id, { is_chain_store: !sub.is_chain_store })), el);
};

actions['type-delete'] = (id) => {
  const type = state.data.types.find((t) => same(t.id, id));
  if (!type || !allowed()) return;
  const used = state.data.spots.filter((s) => same(s.spot_type_id, id)).length;
  const blocked = used ? `有 ${used} 個景點在用這個類型，先改掉再刪` : '有景點在用這個類型，先改掉再刪';
  if (used) return toast(blocked);
  confirmDelete(`刪除類型「${type.name}」？`, '底下的子類型會一起刪掉。', '刪除類型', async () => {
    await assertUnused('spots', 'spot_type_id', id, blocked);
    await deleteShared('spot_types', id, '類型');
    state.data.types = state.data.types.filter((t) => !same(t.id, id));
    state.data.subtypes = state.data.subtypes.filter((s) => !same(s.spot_type_id, id));
  });
};

actions['subtype-delete'] = (id) => {
  const sub = state.data.subtypes.find((s) => same(s.id, id));
  if (!sub || !allowed()) return;
  const used = state.data.spots.filter((s) => same(s.spot_subtype_id, id)).length;
  const blocked = used ? `有 ${used} 個景點在用這個子類型，先改掉再刪` : '有景點在用這個子類型，先改掉再刪';
  if (used) return toast(blocked);
  confirmDelete(`刪除子類型「${sub.name}」？`, '刪掉就找不回來了。', '刪除子類型', async () => {
    await assertUnused('spots', 'spot_subtype_id', id, blocked);
    await deleteShared('spot_subtypes', id, '子類型');
    state.data.subtypes = state.data.subtypes.filter((s) => !same(s.id, id));
  });
};

// ---- 收藏分類 ----

const categories = () => state.data.shelf?.categories ?? [];
const categoryById = (id: unknown) => categories().find((c) => same(c.id, id)) ?? null;

function categoriesBody() {
  const shelf = state.data.shelf;
  if (!shelf) return '<p class="ta-sub">收藏讀取失敗，重新整理再試。</p>';
  const rows = shelf.categories
    .filter((c) => !c.parent_id)
    .map(
      (main) =>
        line(
          `<b>${esc(main.name)}</b>`,
          act('cat-new', main.id, 'plus', `${main.name} 新增子分類`) + act('cat-delete', main.id, 'trash', `刪除 ${main.name}`)
        ) +
        shelf.categories
          .filter((c) => same(c.parent_id, main.id))
          .map((c) => line(esc(c.name), act('cat-delete', c.id, 'trash', `刪除 ${c.name}`), 'ta-sub-line'))
          .join('')
    )
    .join('');
  return `<button type="button" class="ta-sw ta-mb" role="switch" aria-checked="${shelf.explorePublic}" data-a="explore-public"><span>讓訪客看到「探索日本」<small>關掉時只有你看得到</small></span><i></i></button>${rows || '<p class="ta-sub">還沒有分類。</p>'}`;
}

actions.categories = () => {
  if (!state.identity.isAdmin) return;
  openSheet({ live: true, view: () => ({ title: '收藏分類', body: categoriesBody(), footer: state.data.shelf ? addButton('cat-new', '新增主分類') : undefined }) });
};

actions['explore-public'] = (_, el) => {
  const shelf = state.data.shelf;
  if (!shelf || !allowed()) return;
  const next = !shelf.explorePublic;
  void runWrite('改探索公開設定', async () => {
    await updateRow('status', 1, { japan_explore_public: next });
    shelf.explorePublic = next;
  }, el);
};

actions['cat-new'] = (parentId) => {
  const parent = parentId ? categoryById(parentId) : null;
  if (!state.data.shelf || !allowed()) return;
  form(
    parent ? `新增「${parent.name}」的子分類` : '新增主分類',
    textField('ta-g-name', '名稱（必填）'),
    async (value, _el, button) => {
      const name = value('ta-g-name');
      if (!name) return ['ta-g-name', '請輸入分類名稱'];
      // 排序值沿用舊頁面：主分類排最後、子分類固定 10
      const sort_order = parent ? 10 : Math.max(0, ...categories().filter((c) => !c.parent_id).map((c) => c.sort_order ?? 0)) + 1;
      return runWrite('新增分類', async () => {
        state.data.shelf!.categories.push(await insertRow<Category>('japan_categories', { name, parent_id: parent?.id ?? null, sort_order }));
      }, button);
    },
    '分類加好了'
  );
};

// 資料庫規則：收藏的分類會清空(收藏本身保留)，子分類會跟著主分類刪掉
actions['cat-delete'] = (id) => {
  const category = categoryById(id);
  if (!category || !allowed()) return;
  const ids = categoryIds(categories(), id);
  const used = state.data.shelf!.items.filter((i) => ids.includes(String(i.category_id))).length;
  const message = [
    ids.length > 1 ? `底下 ${ids.length - 1} 個子分類會一起刪掉。` : '',
    used ? `${used} 樣收藏會變成沒有分類，收藏本身不會刪。` : '',
    '刪掉就找不回來了。',
  ].join('');
  confirmDelete(`刪除分類「${category.name}」？`, message, '刪除分類', async () => {
    await deleteRow('japan_categories', id);
    const shelf = state.data.shelf!;
    shelf.categories = shelf.categories.filter((c) => !ids.includes(String(c.id)));
    for (const item of shelf.items) if (ids.includes(String(item.category_id))) item.category_id = null;
    // 收藏頁正在篩被刪掉的分類時回到全部
    if (ids.includes(state.items.cat)) state.items.cat = '';
    if (ids.includes(state.items.sub)) state.items.sub = '';
  });
};

// ---- 沒有歸屬的景點 ----

export const orphanSpots = () => state.data.spots.filter((s) => !s.trip_id);
const picked = new Set<string>();

actions.orphans = () => {
  if (!state.identity.isAdmin) return;
  picked.clear();
  openSheet({
    live: true,
    view: () => {
      const spots = orphanSpots();
      const count = spots.filter((s) => picked.has(String(s.id))).length;
      return {
        title: '沒有歸屬的景點',
        body: spots.length
          ? `<button type="button" class="ta-link ta-mb" data-a="orphan-all">${count === spots.length ? '全部取消' : '全選'}</button>${spots
              .map((s) => {
                const on = picked.has(String(s.id));
                return `<button type="button" class="ta-line ta-w" data-a="orphan-pick" data-v="${esc(s.id)}" aria-pressed="${on}">${icon(on ? 'square-check' : 'square')}<span>${esc(s.name)}${s.address ? `<small>${esc(s.address)}</small>` : ''}</span></button>`;
              })
              .join('')}`
          : empty('map-pin', '都有歸屬了', '每個景點都在某一趟行程裡。'),
        footer: count ? `<button type="button" class="ta-main" data-a="orphan-move">把 ${count} 個搬到行程</button>` : undefined,
      };
    },
  });
};

actions['orphan-pick'] = (id) => {
  if (!picked.delete(id)) picked.add(id);
  render();
};
actions['orphan-all'] = () => {
  const ids = orphanSpots().map((s) => String(s.id));
  const all = ids.every((id) => picked.has(id));
  picked.clear();
  if (!all) ids.forEach((id) => picked.add(id));
  render();
};

actions['orphan-move'] = () => {
  const ids = orphanSpots().map((s) => String(s.id)).filter((id) => picked.has(id));
  const targets = hostTrips();
  if (!ids.length || !targets.length || !allowed()) return;
  openSheet({
    view: () => ({
      title: `搬 ${ids.length} 個景點`,
      body: `<label class="ta-fld"><span>搬到</span><select id="ta-g-trip">${targets.map((t) => `<option value="${esc(t.id)}"${same(t.id, state.tripId) ? ' selected' : ''}>${esc(t.name)}</option>`).join('')}</select></label>`,
      footer: '<button type="button" class="ta-main" data-role="move">搬過去</button>',
    }),
    mount: (el) => {
      $('[data-role="move"]', el)!.addEventListener('click', async (e) => {
        const target = $<HTMLSelectElement>('#ta-g-trip', el)!.value;
        const ok = await runWrite('搬景點', async () => {
          await moveSpots(ids, target);
          picked.clear();
          await refresh();
        }, e.currentTarget as HTMLElement);
        if (!ok) return;
        closeSheets();
        toast(`搬了 ${ids.length} 個景點`);
      });
    },
  });
};

actions['import-page'] = () => window.location.assign('/import');
