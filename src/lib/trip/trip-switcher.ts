// 行程切換：依國家分組；站長可設預設、調順序、新增行程(TRIP_REDESIGN_SPEC 4.1)。
// 朋友另有「我的行程」，可以開自己的(FRIEND_TRIP_SPEC 2.1)。
import { nextSortOrder } from '../trip-order';
import { insertDays, insertSchedule, insertTrip, updateTrip } from './data';
import { canStartOwn, isGiven, isHostTrip, ONLY_ME } from './own-trip';
import { closeSheets, openSheet, popSheet, toast } from './sheet';
import { daysOf, hostTrips, ownerName, ownsTrips, render, setTrip, spotsOf, state, tripById, trips, setStartDate } from './store';
import type { Trip } from './types';
import { $, actions, esc, icon, menu } from './ui';
import { offlineBlocked, runWrite } from './write';

function switcherView() {
  const admin = state.identity.isAdmin;
  const owns = ownsTrips();
  const list = hostTrips();
  const owned = trips().filter((t) => !isHostTrip(t)); // 朋友看到的是自己的，站長看到的是別人分享的
  const row = (t: Trip) => {
    const days = daysOf(t.id).length;
    const here = String(t.id) === String(state.tripId);
    const order = admin && isHostTrip(t);
    return `<div class="ta-trw${here ? ' ta-on' : ''}"><button type="button" class="ta-tr" data-a="go-trip" data-v="${esc(t.id)}"><span>${esc(t.emoji || '🧳')}</span>
<span><span class="ta-nm">${esc(t.name)}</span><span class="ta-mt">${days ? `${days} 天、` : '還沒排天數、'}${spotsOf(t.id).length} 個景點${admin && t.is_default ? ' <span class="ta-pill ta-g">預設</span>' : ''}${admin && !isHostTrip(t) ? ` <span class="ta-pill ta-g">${esc(ownerName(t))}</span>` : ''}${owns && isGiven(t) ? ' <span class="ta-pill ta-ok">站長給的</span>' : ''}</span></span>${here ? icon('check') : '<span></span>'}</button>
${order ? `<button type="button" class="ta-addd ta-muted" data-a="trip-menu" data-v="${esc(t.id)}" aria-label="${esc(t.name)} 的順序與預設">${icon('dots-vertical')}</button>` : ''}</div>`;
  };
  const groups = state.data.countries.map((c) => {
    const rows = list.filter((t) => String(t.country_id) === String(c.id)).map(row);
    return `<h3 class="ta-grp">${owns ? '站長的行程・' : ''}${esc(c.emoji || '🌍')} ${esc(c.name)}<span></span></h3>${rows.join('') || '<p class="ta-sub ta-pad-x">這個國家還沒有行程</p>'}`;
  });
  if (owns) {
    const alone = owned.length && !owned.some((t) => t.share_with_host);
    groups.unshift(`<h3 class="ta-grp ta-mineh">我的行程<span>${alone ? ONLY_ME : ''}</span></h3>${owned.map(row).join('') || '<p class="ta-sub ta-pad-x">還沒有。可以開一趟，自己排天數、設出發日。</p>'}`);
  } else if (owned.length) {
    groups.push(`<h3 class="ta-grp">朋友分享給你看的<span></span></h3>${owned.map(row).join('')}`);
  }
  const add = admin ? '新增行程' : canStartOwn(state.identity) ? '開一趟我的行程' : '';
  return {
    title: '換一趟行程',
    flush: true,
    body: groups.join(''),
    footer: add ? `<button type="button" class="ta-ghost" data-a="new-trip">${icon('plus')}${add}</button>` : undefined,
  };
}

actions.trips = () => openSheet({ live: true, view: switcherView });

actions['go-trip'] = (id) => {
  closeSheets();
  if (String(id) !== String(state.tripId)) {
    setTrip(String(id));
    const panel = $('.ta-panel');
    if (panel) panel.scrollTop = 0;
  }
  render();
};

// 往前或往後移：整國重新編號 1…n，順便修掉重複或空白的序號
async function move(id: string, step: number) {
  const trip = tripById(id);
  if (!trip) return;
  const list = hostTrips().filter((t) => String(t.country_id) === String(trip.country_id));
  const from = list.findIndex((t) => String(t.id) === id);
  const to = from + step;
  if (to < 0 || to >= list.length) return toast(step < 0 ? '已經在最前面' : '已經在最後面');
  [list[from], list[to]] = [list[to], list[from]];
  await runWrite('調整順序', async () => {
    for (const [i, t] of list.entries()) {
      if (t.sort_order !== i + 1) Object.assign(t, await updateTrip(String(t.id), { sort_order: i + 1 }));
    }
  });
  popSheet(1);
}

// 資料庫限制全站只能有一筆預設，所以要先取消舊的
async function toggleDefault(id: string) {
  const previous = state.data.trips.find((t) => t.is_default);
  const removing = previous && String(previous.id) === id;
  const ok = await runWrite('設定預設行程', async () => {
    if (previous) Object.assign(previous, await updateTrip(String(previous.id), { is_default: false }));
    if (!removing) Object.assign(tripById(id)!, await updateTrip(id, { is_default: true }));
  });
  popSheet(1);
  if (ok) toast(removing ? '已取消預設行程' : '已設成預設行程');
}

actions['trip-menu'] = (id) => {
  if (offlineBlocked()) return;
  openSheet({
    view: () => {
      const trip = tripById(id);
      if (!trip) return null;
      return {
        title: trip.name,
        body: menu([
          ['trip-default', 'star', trip.is_default ? '取消預設行程' : '設成預設行程', '打開頁面先看到這一趟', id],
          ['trip-up', 'arrow-up', '往前移', '', id],
          ['trip-down', 'arrow-down', '往後移', '', id],
        ]),
      };
    },
  });
};
actions['trip-default'] = (id) => void toggleDefault(id);
actions['trip-up'] = (id) => void move(id, -1);
actions['trip-down'] = (id) => void move(id, 1);

actions['new-trip'] = () => {
  const { isAdmin, email } = state.identity;
  // 朋友開的是自己的，資料庫只收本人的小寫信箱
  const owner = isAdmin ? null : email!.toLowerCase();
  if (!(isAdmin || canStartOwn(state.identity)) || offlineBlocked()) return;
  const current = tripById(state.tripId)?.country_id;
  let dirty = false;
  openSheet({
    dirty: () => dirty,
    view: () => ({
      title: owner ? '開一趟我的行程' : '新增行程',
      body: `<div class="ta-two ta-emoji"><label class="ta-fld"><span>圖示</span><input id="ta-n-emoji" value="🧳" maxlength="8"></label>
<label class="ta-fld"><span>名稱（必填）</span><input id="ta-n-name" placeholder="例如 2027 京都賞櫻" autocomplete="off"></label></div>
<label class="ta-fld"><span>國家</span><select id="ta-n-country">${state.data.countries.map((c) => `<option value="${esc(c.id)}"${String(c.id) === String(current) ? ' selected' : ''}>${esc(c.emoji || '')} ${esc(c.name)}</option>`).join('')}</select></label>
<label class="ta-fld"><span>幾天</span><input id="ta-n-days" type="number" inputmode="numeric" min="0" max="60" value="5"></label>
<label class="ta-fld"><span>出發日（選填）</span><input id="ta-n-start" type="date"><small class="ta-sub">${owner ? ONLY_ME : '只有站長和這趟的協作者看得到'}</small></label>`,
      footer: '<button type="button" class="ta-main" data-role="create">建立</button>',
    }),
    mount: (el) => {
      el.addEventListener('input', () => (dirty = true));
      const create = $<HTMLButtonElement>('[data-role="create"]', el)!;
      create.addEventListener('click', async () => {
        const input = $<HTMLInputElement>('#ta-n-name', el)!;
        const name = input.value.trim();
        if (!name) {
          input.closest('.ta-fld')!.querySelector('.ta-err')?.remove();
          input.closest('.ta-fld')!.insertAdjacentHTML('beforeend', '<small class="ta-err" role="alert">請輸入行程名稱</small>');
          return input.focus();
        }
        const countryId = $<HTMLSelectElement>('#ta-n-country', el)!.value;
        const emoji = $<HTMLInputElement>('#ta-n-emoji', el)!.value.trim() || '🧳';
        const count = Math.min(60, Math.max(0, Math.floor(Number($<HTMLInputElement>('#ta-n-days', el)!.value) || 0)));
        const startDate = $<HTMLInputElement>('#ta-n-start', el)!.value;
        let madeId = '';
        const failed: string[] = [];
        const ok = await runWrite('新增行程', async () => {
          const trip = await insertTrip({ name, emoji, country_id: countryId, sort_order: nextSortOrder(state.data.trips, countryId, owner), ...(owner ? { owner_email: owner } : {}) });
          madeId = String(trip.id);
          state.data.trips.push(trip);
          // 行程已經建好了，天數失敗不可整個算失敗，否則會誘使重複建立
          try {
            state.data.days.push(...(await insertDays(madeId, Array.from({ length: count }, (_, i) => i + 1))));
          } catch (err) {
            console.warn('開天數失敗：', err);
            failed.push('天數');
          }
          if (startDate) {
            try {
              await insertSchedule(madeId, startDate);
              setStartDate(madeId, startDate);
            } catch (err) {
              console.warn('儲存出發日失敗：', err);
              failed.push('出發日');
            }
          }
        }, create);
        if (!ok) return;
        closeSheets();
        setTrip(madeId);
        if (owner) state.tab = 'plan';
        render();
        toast(failed.length ? `已建立「${name}」，但${failed.join('和')}沒有存成功` : `已建立「${name}」`);
      });
    },
  });
};
