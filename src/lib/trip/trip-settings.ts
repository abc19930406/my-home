// 行程設定(行程主人)、協作者(只有站長的行程)。資料庫端由 trips／trip_collaborators 的 RLS 把關。
import { nextSortOrder } from '../trip-order';
import { updateTrip, saveSchedule } from './data';
import { deleteCollaborator, insertCollaborator, listCollaborators, updateCollaborator } from './data-more';
import { validEmail } from './more';
import { isHostTrip, whoSees } from './own-trip';
import { canOwnTrip } from './permissions';
import { confirmSheet, openSheet, popSheet, toast } from './sheet';
import { render, setStartDate, startDateOf, state, tripById } from './store';
import type { Collaborator } from './types';
import { $, actions, esc, icon, menu } from './ui';
import { offlineBlocked, runWrite } from './write';

const field = (label: string, control: string, hint = '') =>
  `<label class="ta-fld"><span>${label}</span>${control}${hint ? `<small class="ta-sub">${hint}</small>` : ''}</label>`;

// ---- 行程設定 ----

actions['trip-settings'] = () => {
  const tripId = state.tripId;
  const t = tripById(tripId);
  if (!t || !tripId || !canOwnTrip(state.identity, t) || offlineBlocked()) return;
  const host = isHostTrip(t);
  const before = startDateOf(tripId);
  let dirty = false;
  openSheet({
    dirty: () => dirty,
    view: () => ({
      title: '行程設定',
      body: `<div class="ta-two ta-emoji">${field('圖示', `<input id="ta-t-emoji" value="${esc(t.emoji || '🧳')}" maxlength="8">`)}${field('名稱（必填）', `<input id="ta-t-name" value="${esc(t.name)}" autocomplete="off">`)}</div>
${field('描述', `<textarea id="ta-t-desc" rows="2">${esc(t.description ?? '')}</textarea>`)}
${field('出發日', `<input type="date" id="ta-t-start" value="${esc(before)}">`, whoSees(t, '只有你和這趟的協作者看得到'))}
${field('國家', `<select id="ta-t-country">${state.data.countries.map((c) => `<option value="${esc(c.id)}"${String(c.id) === String(t.country_id) ? ' selected' : ''}>${esc(c.emoji || '')} ${esc(c.name)}</option>`).join('')}</select>`)}
${host ? '' : `<button type="button" class="ta-sw ta-mb" role="switch" id="ta-t-share" aria-checked="${!!t.share_with_host}"><span>讓站長也看得到<br><small>他只能看，不能改；住宿、日期和注意事項仍看不到</small></span><i></i></button>`}
${menu([
  host && ['collaborators', 'users', '一起規劃的人', '誰可以改這一趟', tripId],
  ['trip-delete', 'trash', '刪除行程', '會先問景點要搬到哪裡', tripId],
])}`,
      footer: '<button type="button" class="ta-main" data-role="save">儲存</button>',
    }),
    mount: (el) => {
      const value = (name: string) => $<HTMLInputElement>(`#ta-t-${name}`, el)!.value.trim();
      const share = $('#ta-t-share', el);
      el.addEventListener('input', () => (dirty = true));
      share?.addEventListener('click', () => {
        share.setAttribute('aria-checked', String(share.getAttribute('aria-checked') !== 'true'));
        dirty = true;
      });
      $('[data-role="save"]', el)!.addEventListener('click', async (e) => {
        const name = value('name');
        if (!name) {
          const input = $('#ta-t-name', el)!;
          input.closest('.ta-fld')!.querySelector('.ta-err')?.remove();
          input.insertAdjacentHTML('afterend', '<small class="ta-err" role="alert">請輸入行程名稱</small>');
          return input.focus();
        }
        const countryId = value('country');
        const startDate = value('start');
        const moved = String(countryId) !== String(t.country_id);
        const changes = {
          name,
          emoji: value('emoji') || '🧳',
          description: value('desc') || null,
          country_id: countryId,
          // 換國家時排到新國家的最後
          ...(moved ? { sort_order: nextSortOrder(state.data.trips, countryId, t.owner_email || null) } : {}),
          ...(share ? { share_with_host: share.getAttribute('aria-checked') === 'true' } : {}),
        };
        const ok = await runWrite('儲存行程設定', async () => {
          Object.assign(tripById(tripId)!, await updateTrip(tripId, changes));
          if (startDate !== before) {
            await saveSchedule(tripId, startDate || null);
            setStartDate(tripId, startDate);
          }
        }, e.currentTarget as HTMLElement);
        if (!ok) return;
        if (el.isConnected) popSheet(1);
        toast('行程設定存好了');
      });
    },
  });
};

// ---- 一起規劃的人 ----

const PERMS: [keyof Pick<Collaborator, 'can_edit_itinerary' | 'can_edit_wishlist'>, string][] = [
  ['can_edit_itinerary', '可編輯行程'],
  ['can_edit_wishlist', '可調整想買清單'],
];

interface People {
  tripId: string;
  list: Collaborator[] | null;
  failed: boolean;
  email: string;
  perms: Record<string, boolean>;
}
let people: People;

const toggle = (label: string, on: boolean, action: string, value: string, key: string) =>
  `<button type="button" class="ta-sw" role="switch" aria-checked="${on}" data-a="${action}" data-v="${esc(value)}" data-k="${key}"><span>${label}</span><i></i></button>`;

function peopleBody() {
  if (people.failed) return '<p class="ta-sub">讀取失敗，關掉再打開一次。</p>';
  if (!people.list) return '<div class="ta-sk"></div><div class="ta-sk"></div>';
  const rows = people.list.map(
    (c) => `<div class="ta-person"><div><b>${esc(c.user_email)}</b><button type="button" class="ta-addd ta-muted" data-a="col-remove" data-v="${esc(c.id)}" aria-label="移除 ${esc(c.user_email)}">${icon('trash')}</button></div>
${PERMS.map(([key, label]) => toggle(label, !!c[key], 'col-toggle', String(c.id), key)).join('')}</div>`
  );
  return `${rows.join('') || '<p class="ta-sub ta-mb">這一趟還沒有協作者。</p>'}
<form class="ta-person" data-role="add" novalidate>${field('加一個人（對方登入用的 Email）', `<input type="email" id="ta-col-email" inputmode="email" autocomplete="off" value="${esc(people.email)}">`)}
${PERMS.map(([key, label]) => toggle(label, people.perms[key], 'col-new', '', key)).join('')}
<button type="submit" class="ta-ghost ta-w ta-mt8">${icon('plus')}加入</button></form>`;
}

async function addPerson(el: HTMLElement) {
  const input = $('#ta-col-email', el)!;
  const email = people.email.trim().toLowerCase();
  input.closest('.ta-fld')!.querySelector('.ta-err')?.remove();
  const fail = (message: string) => {
    input.insertAdjacentHTML('afterend', `<small class="ta-err" role="alert">${message}</small>`);
    input.focus();
  };
  if (!validEmail(email)) return fail('這不是完整的 Email');
  if (people.list!.some((c) => c.user_email.toLowerCase() === email)) return fail('這個人已經在名單裡');
  const ok = await runWrite('新增協作者', async () => {
    const saved = await insertCollaborator({ trip_id: people.tripId, user_email: email, ...people.perms });
    people.list!.push(saved);
    people.email = '';
    people.perms = { can_edit_itinerary: false, can_edit_wishlist: false };
  });
  if (ok) toast('加好了，對方重新整理後生效');
}

actions.collaborators = (tripId) => {
  if (!state.identity.isAdmin || !isHostTrip(tripById(tripId)) || offlineBlocked()) return;
  const current: People = { tripId, list: null, failed: false, email: '', perms: { can_edit_itinerary: false, can_edit_wishlist: false } };
  people = current;
  openSheet({
    live: true,
    view: () => ({ title: '一起規劃的人', body: peopleBody() }),
    mount: (el) => {
      $('#ta-col-email', el)?.addEventListener('input', (e) => (people.email = (e.target as HTMLInputElement).value));
      $('[data-role="add"]', el)?.addEventListener('submit', (e) => {
        e.preventDefault();
        void addPerson(el);
      });
    },
  });
  listCollaborators(tripId)
    .then((list) => (current.list = list))
    .catch((err) => {
      console.warn('協作者讀取失敗：', err);
      current.failed = true;
    })
    .finally(() => people === current && render());
};

actions['col-new'] = (_, el) => {
  const key = el.dataset.k!;
  people.perms[key] = !people.perms[key];
  render();
};

actions['col-toggle'] = (id, el) => {
  const person = people.list?.find((c) => String(c.id) === id);
  const key = el.dataset.k as (typeof PERMS)[number][0];
  if (!person) return;
  void runWrite('改權限', async () => void Object.assign(person, await updateCollaborator(id, { [key]: !person[key] })), el);
};

actions['col-remove'] = (id) => {
  const person = people.list?.find((c) => String(c.id) === id);
  if (!person || offlineBlocked()) return;
  confirmSheet({
    title: '移除協作者？',
    message: `${person.user_email} 之後不能再改這一趟。`,
    confirm: '移除',
    run: () =>
      void runWrite('移除協作者', async () => {
        await deleteCollaborator(id);
        people.list = people.list!.filter((c) => String(c.id) !== id);
      }).then((ok) => ok && toast('移除了協作者')),
  });
};
