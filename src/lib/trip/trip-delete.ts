// 刪除行程：先決定景點的去向，再確認(TRIP_REDESIGN_SPEC 4.11)。
import { deleteSpots, moveSpots } from './data';
import { deleteTrip, listWhere, spotIdsOfTrip } from './data-more';
import { clearNoteFiles, removeNoteFiles } from './data-notes';
import { deleteImpactText, moveChoices } from './more';
import { notesOf } from './notes';
import { isHostTrip } from './own-trip';
import { canOwnTrip } from './permissions';
import { closeSheets, confirmSheet, openSheet, toast } from './sheet';
import { daysOf, openFirstTrip, removeSpots, setTrip, rowsOf, spotsOf, state, tripById, trips } from './store';
import type { TripNote } from './types';
import { $, actions, esc } from './ui';
import { offlineBlocked, refresh, runWrite } from './write';

const DELETE = 'delete';

// 朋友刪自己的：行程刪掉後他就沒有權限清附件，所以先清附件；留下的景點由資料庫跟著行程一起刪
async function removeOwn(tripId: string, target: string | null, ids: string[]) {
  const moved = target && ids.length ? '景點已搬走，' : '';
  if (target && ids.length) await moveSpots(ids, target);
  if (!(await clearNoteFiles(tripId))) throw new Error(`${moved}注意事項的附件沒有刪掉，行程還在，請再刪一次`);
  try {
    await deleteTrip(tripId);
  } catch (err: any) {
    throw new Error(`${moved}注意事項的附件已經刪掉，但行程還在（${err.message}）`);
  }
  if (!target) removeSpots(ids);
}

async function removeHost(tripId: string, target: string | null, ids: string[]) {
  const files = (await listWhere<TripNote>('trip_notes', 'trip_id', tripId)).flatMap((n) => n.files.map((f) => f.path));
  if (target && ids.length) await moveSpots(ids, target);
  try {
    await deleteTrip(tripId);
  } catch (err: any) {
    throw new Error(target && ids.length ? `景點已搬走，但行程沒有刪掉（${err.message}）` : err.message);
  }
  // 注意事項會跟著行程刪掉，附件要另外清
  if (!(await removeNoteFiles(files))) console.warn('行程已刪除，注意事項的附件沒有刪乾淨');
  // 「一起刪除」先刪行程再刪景點：中途失敗時景點只是變成沒有歸屬，還救得回來
  if (!target) {
    try {
      for (let i = 0; i < ids.length; i += 100) await deleteSpots(ids.slice(i, i + 100));
      removeSpots(ids);
    } catch (err) {
      console.warn('刪景點失敗：', err);
      throw new Error('行程已刪除，但景點沒有刪完，剩下的在「沒有歸屬的景點」');
    }
  }
}

async function remove(tripId: string, choice: string) {
  const ids = await spotIdsOfTrip(tripId);
  const target = choice === DELETE ? null : choice;
  await (isHostTrip(tripById(tripId)) ? removeHost : removeOwn)(tripId, target, ids);
  state.data.trips = state.data.trips.filter((t) => String(t.id) !== tripId);
  if (target) setTrip(target);
  else openFirstTrip();
  await refresh();
}

actions['trip-delete'] = (tripId) => {
  const t = tripById(tripId);
  if (!t || !canOwnTrip(state.identity, t) || offlineBlocked()) return;
  const choices = moveChoices(trips(), tripId);
  if (!choices.length && isHostTrip(t)) return toast('只剩這一趟行程，不能刪除');
  let choice = choices.length ? String(choices[0].id) : DELETE;
  const count = spotsOf(tripId).length;
  openSheet({
    view: () => ({
      title: `刪除「${t.name}」`,
      body: count
        ? `<label class="ta-fld"><span>${count} 個景點要怎麼處理</span><select id="ta-x-to">${choices.map((c) => `<option value="${esc(c.id)}"${String(c.id) === choice ? ' selected' : ''}>搬到「${esc(c.name)}」</option>`).join('')}<option value="${DELETE}"${choice === DELETE ? ' selected' : ''}>連景點一起刪除</option></select></label>`
        : '<p>這一趟沒有景點。</p>',
      footer: '<button type="button" class="ta-main ta-danger" data-role="next">下一步</button>',
    }),
    mount: (el) => {
      $<HTMLSelectElement>('#ta-x-to', el)?.addEventListener('change', (e) => (choice = (e.target as HTMLSelectElement).value));
      $('[data-role="next"]', el)!.addEventListener('click', () => {
        const days = daysOf(tripId);
        const target = choice === DELETE ? null : (tripById(choice)?.name ?? '');
        confirmSheet({
          title: `刪除「${t.name}」？`,
          message: deleteImpactText({
            days: days.length,
            stops: days.reduce((n, d) => n + rowsOf(d.id).length, 0),
            spots: count,
            items: state.data.shelf?.items.filter((i) => String(i.trip_id) === tripId).length ?? 0,
            notes: notesOf(tripId).length,
            target,
            own: !isHostTrip(t),
          }),
          confirm: '刪除行程',
          run: () =>
            void runWrite('刪除行程', () => remove(tripId, count || !choices.length ? choice : String(choices[0].id))).then((ok) => {
              // 失敗時景點可能已經搬走了，面板上的數字會過時，一律收起來
              closeSheets();
              if (ok) toast('刪除了一趟行程');
            }),
        });
      });
    },
  });
};
