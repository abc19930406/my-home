// 行程頁的寫入：每一站的選單(時間、順序、移到別天、移出)、天的管理。
import {
  deleteDaySpots, deleteDays, fetchDaySpots, insertDaySpots, insertDays, saveDayOrder, updateDay, updateDaySpots, updateSpots,
  upsertDays,
} from './data';
import { moveItem } from './plan';
import { confirmSheet, openSheet, popSheet, toast } from './sheet';
import { asNewRows, daysOf, nextIndex, removeDaySpots, rowsOf, spotById, state, stopCount, stopOf, todayOf, upsertDaySpots, upsertSpots } from './store';
import type { DaySpot, Spot, TripDay } from './types';
import { $, actions, chip, esc, menu } from './ui';
import { offlineBlocked, runWrite } from './write';

const stopById = (id: unknown) => state.data.daySpots.find((x) => String(x.id) === String(id)) ?? null;
const dayById = (id: unknown) => state.data.days.find((d) => String(d.id) === String(id)) ?? null;
const currentDay = () => daysOf(state.tripId).find((d) => d.day_number === state.day) ?? null;
const stopName = (x: DaySpot) => stopOf(x)?.name ?? '這一站';

// ---- 順序 ----

// 先重讀那一天(別人可能改過時間或到了)，再一次寫回全部順序。ids 是整天(含商圈)的新順序
async function reorder(dayId: string, ids: string[], what = '調整順序'): Promise<boolean> {
  return runWrite(what, async () => {
    const fresh = new Map((await fetchDaySpots(dayId)).map((r) => [String(r.id), r]));
    if (fresh.size !== ids.length || !ids.every((id) => fresh.has(id))) throw new Error('這一天剛被改過，請再排一次');
    upsertDaySpots(await saveDayOrder(ids.map((id, i) => ({ ...fresh.get(id)!, order_index: i }))));
  });
}

export async function moveStop(stopId: string, step: number): Promise<boolean> {
  const x = stopById(stopId);
  if (!x || offlineBlocked()) return false;
  const before = rowsOf(x.day_id).map((s) => String(s.id));
  const from = before.indexOf(String(stopId));
  const to = Math.max(0, Math.min(before.length - 1, from + step));
  if (from < 0 || to === from) return false;
  const ok = await reorder(String(x.day_id), moveItem(before, from, to));
  if (ok) toast(`改成第 ${to + 1} 站`, () => void reorder(String(x.day_id), before, '復原'));
  return ok;
}

actions['stop-up'] = (id) => {
  popSheet(1);
  void moveStop(id, -1);
};
actions['stop-down'] = (id) => {
  popSheet(1);
  void moveStop(id, 1);
};

// ---- 到了 ----

// done 寫在「那一天那一站」上；景點狀態跟著改，第二步寫不進去就把第一步撤掉
async function writeDone(stopId: string, done: boolean, status: Spot['status'] | null) {
  const before = !!stopById(stopId)?.is_done;
  upsertDaySpots(await updateDaySpots([stopId], { is_done: done }));
  if (!status) return;
  try {
    upsertSpots(await updateSpots([String(stopById(stopId)!.spot_id)], { status }));
  } catch (err) {
    upsertDaySpots(await updateDaySpots([stopId], { is_done: before }));
    throw err;
  }
}

export function setDone(stopId: string, done: boolean, el?: HTMLElement): Promise<boolean> {
  const x = stopById(stopId);
  if (!x) return Promise.resolve(false);
  const spot = spotById(x.spot_id);
  const old = spot ? spot.status || 'want' : null;
  // 到了：想去的改成去過了。改回還沒到：別天也沒到過同一個景點，才改回想去
  const elsewhere = state.data.daySpots.some((d) => d.is_done && String(d.id) !== stopId && String(d.spot_id) === String(x.spot_id));
  const status = done ? (old === 'want' ? 'visited' : null) : old === 'visited' && !elsewhere ? 'want' : null;
  return runWrite(done ? '記錄到了' : '改回還沒到', () => writeDone(stopId, done, status), el).then((ok) => {
    if (!ok) return false;
    if (done) {
      const panel = $('.ta-panel');
      if (panel) panel.scrollTop = 0;
    }
    const message = !done ? '改回還沒到' : x.zone_id != null ? `${stopName(x)}逛完了` : `到「${stopName(x)}」了`;
    toast(message, () => void runWrite('復原', () => writeDone(stopId, !done, status ? old : null)));
    return true;
  });
}

actions.arrive = (id, el) => void setDone(id, true, el);
actions['stop-done'] = (id) => {
  popSheet(1);
  void setDone(id, true);
};
actions['stop-undone'] = (id) => {
  popSheet(1);
  void setDone(id, false);
};

// ---- 每一站的選單 ----

actions['stop-menu'] = (id) => {
  if (offlineBlocked()) return;
  openSheet({
    view: () => {
      const x = stopById(id);
      if (!x) return null;
      const zone = x.zone_id != null;
      const stops = rowsOf(x.day_id);
      const i = stops.findIndex((s) => String(s.id) === id);
      const time = [x.arrival_time && `${String(x.arrival_time).slice(0, 5)} 到`, x.stay_minutes && `停 ${x.stay_minutes} 分`].filter(Boolean).join('，');
      return {
        title: stopName(x),
        body: menu([
          ['stop-time', 'clock', time ? '修改時間' : '記下時間', esc(time), id],
          i > 0 && ['stop-up', 'arrow-up', '往前移一站', '', id],
          i < stops.length - 1 && ['stop-down', 'arrow-down', '往後移一站', '', id],
          x.is_done
            ? ['stop-undone', 'arrow-back-up', '改回還沒到', '', id]
            : todayOf(state.tripId) === dayById(x.day_id)?.day_number && ['stop-done', 'check', zone ? '這區逛完了' : '標成到過', '', id],
          daysOf(state.tripId).length > 1 && ['stop-move', 'calendar', '移到別天', '', id],
          ['stop-remove', 'x', '移出這一天', zone ? '商圈和裡面的景點都還在' : '景點還是留在景點清單', id],
        ]),
      };
    },
  });
};

actions['stop-time'] = (id) => {
  const x = stopById(id);
  if (!x) return;
  popSheet(1);
  let dirty = false;
  openSheet({
    dirty: () => dirty,
    view: () => ({
      title: '抵達與停留時間',
      body: `<p class="ta-sub">只是記錄，不會自動推算後面的行程。</p>
<div class="ta-two"><label class="ta-fld"><span>抵達</span><input type="time" id="ta-s-at" value="${esc(String(x.arrival_time ?? '').slice(0, 5))}"></label>
<label class="ta-fld"><span>停留幾分鐘</span><input type="number" inputmode="numeric" min="0" max="1440" step="5" id="ta-s-min" value="${esc(x.stay_minutes ?? '')}"></label></div>
<div class="ta-wrap">${[30, 60, 90, 120, 180].map((n) => chip(n < 60 ? `${n} 分` : `${n / 60} 小時`, 'stay-chip', String(n), false)).join('')}</div>`,
      footer: '<button type="button" class="ta-ghost" data-role="clear">清除</button><button type="button" class="ta-main" data-role="save">儲存</button>',
    }),
    mount: (el) => {
      const at = $<HTMLInputElement>('#ta-s-at', el)!;
      const min = $<HTMLInputElement>('#ta-s-min', el)!;
      el.addEventListener('input', () => (dirty = true));
      el.addEventListener('click', (e) => {
        const quick = (e.target as Element).closest<HTMLElement>('[data-a="stay-chip"]');
        if (!quick) return;
        min.value = quick.dataset.v!;
        dirty = true;
      });
      const save = async (arrival: string | null, stay: number | null, message: string, button: HTMLElement) => {
        const before = { arrival_time: x.arrival_time ?? null, stay_minutes: x.stay_minutes ?? null };
        const write = (changes: typeof before) => async () => upsertDaySpots(await updateDaySpots([id], changes));
        if (!(await runWrite('記錄時間', write({ arrival_time: arrival, stay_minutes: stay }), button))) return;
        if (el.isConnected) popSheet(1);
        toast(message, () => void runWrite('復原', write(before)));
      };
      $('[data-role="save"]', el)!.addEventListener('click', (e) => {
        const stay = Math.min(1440, Math.max(0, Math.floor(Number(min.value) || 0)));
        void save(at.value || null, stay || null, '時間記好了', e.currentTarget as HTMLElement);
      });
      $('[data-role="clear"]', el)!.addEventListener('click', (e) => void save(null, null, '清除了時間', e.currentTarget as HTMLElement));
    },
  });
};

let moving = '';

actions['stop-move'] = (id) => {
  moving = id;
  popSheet(1);
  openSheet({
    view: () => {
      const x = stopById(moving);
      if (!x) return null;
      return {
        title: '移到哪一天',
        flush: true,
        body: daysOf(state.tripId)
          .filter((d) => String(d.id) !== String(x.day_id))
          .map((d) => `<button type="button" class="ta-tr" data-a="stop-move-to" data-v="${esc(d.id)}"><span class="ta-daynum">${d.day_number}</span><span><span class="ta-nm">${esc(d.title || `第 ${d.day_number} 天`)}</span><span class="ta-mt">${stopCount(rowsOf(d.id))}</span></span><span></span></button>`)
          .join(''),
      };
    },
  });
};

actions['stop-move-to'] = (dayId, el) => {
  const x = stopById(moving);
  const day = dayById(dayId);
  if (!x || !day) return;
  const there = rowsOf(dayId);
  if (x.zone_id != null ? there.some((s) => String(s.zone_id) === String(x.zone_id)) : there.some((s) => String(s.spot_id) === String(x.spot_id))) {
    return toast(`第 ${day.day_number} 天已經有這${x.zone_id != null ? '一區' : '個景點'}`);
  }
  const id = String(x.id);
  const before = { day_id: x.day_id, order_index: x.order_index };
  const next = { day_id: dayId, order_index: nextIndex(dayId) };
  const write = (changes: typeof before) => async () => upsertDaySpots(await updateDaySpots([id], changes));
  void runWrite('移到別天', write(next), el).then((ok) => {
    if (!ok) return;
    popSheet(1);
    toast(`移到第 ${day.day_number} 天`, () => void runWrite('復原', write(before)));
  });
};

actions['stop-remove'] = (id) => {
  const x = stopById(id);
  if (!x) return;
  popSheet(1);
  void runWrite('移出這一天', async () => {
    await deleteDaySpots([id]);
    removeDaySpots([id]);
  }).then((ok) => {
    if (ok) toast('已移出這一天', () => void runWrite('復原', async () => void state.data.daySpots.push(...(await insertDaySpots(asNewRows([x]))))));
  });
};

// ---- 天的管理 ----

const dropDays = (ids: string[]) => {
  state.data.days = state.data.days.filter((d) => !ids.includes(String(d.id)));
  state.data.daySpots = state.data.daySpots.filter((x) => !ids.includes(String(x.day_id)));
};

actions['add-day'] = (_, el) => {
  const tripId = state.tripId;
  if (!tripId) return;
  const n = Math.max(0, ...daysOf(tripId).map((d) => d.day_number)) + 1;
  let made: string[] = [];
  const from = state.day;
  void runWrite('新增一天', async () => {
    const days = await insertDays(tripId, [n]);
    made = days.map((d) => String(d.id));
    state.data.days.push(...days);
    state.day = n;
  }, el).then((ok) => {
    if (ok) toast(`新增第 ${n} 天`, () => void runWrite('復原', async () => {
      await deleteDays(made);
      dropDays(made);
      if (state.tripId === tripId) state.day = from;
    }));
  });
};

actions['day-menu'] = () => {
  if (offlineBlocked()) return;
  const day = currentDay();
  if (!day) return;
  let dirty = false;
  openSheet({
    dirty: () => dirty,
    view: () => {
      const days = daysOf(state.tripId);
      const i = days.findIndex((d) => String(d.id) === String(day.id));
      const count = rowsOf(day.id).length;
      return {
        title: `第 ${day.day_number} 天`,
        body: `<label class="ta-fld"><span>這天的標題</span><input id="ta-d-title" value="${esc(day.title ?? '')}" placeholder="例如 美麗海水族館與古宇利島" autocomplete="off">
<small class="ta-sub">訪客看得到，不要寫住宿名稱或地址</small></label><button type="button" class="ta-main ta-w ta-mb" data-role="title">儲存標題</button>
${menu([
          i > 0 && ['day-earlier', 'arrow-left', '和前一天對調'],
          i < days.length - 1 && ['day-later', 'arrow-right', '和後一天對調'],
          ['day-delete', 'trash', '刪除這一天', count ? `裡面 ${count} 站會移出，景點仍保留` : ''],
        ])}`,
      };
    },
    mount: (el) => {
      el.addEventListener('input', () => (dirty = true));
      $('[data-role="title"]', el)!.addEventListener('click', async (e) => {
        const id = String(day.id);
        const before = day.title ?? null;
        const title = $<HTMLInputElement>('#ta-d-title', el)!.value.trim() || null;
        const write = (value: string | null) => async () => void Object.assign(dayById(id)!, await updateDay(id, { title: value }));
        if (!(await runWrite('儲存標題', write(title), e.currentTarget as HTMLElement))) return;
        if (el.isConnected) popSheet(1);
        toast('標題改好了', () => void runWrite('復原', write(before)));
      });
    },
  });
};

// 對調兩天的編號；標題和景點跟著那一天走
async function swapDays(step: number) {
  popSheet(1);
  const days = daysOf(state.tripId);
  const i = days.findIndex((d) => d.day_number === state.day);
  const day = days[i];
  const other = days[i + step];
  if (!day || !other) return;
  const swap = (what: string) => {
    const a = dayById(day.id)!;
    const b = dayById(other.id)!;
    return runWrite(what, async () => {
      const saved = await upsertDays([{ ...a, day_number: b.day_number }, { ...b, day_number: a.day_number }]);
      for (const row of saved) Object.assign(dayById(row.id)!, row);
      state.day = dayById(day.id)!.day_number;
    });
  };
  if (await swap('對調天數')) toast(`移到第 ${state.day} 天`, () => void swap('復原'));
}

actions['day-earlier'] = () => void swapDays(-1);
actions['day-later'] = () => void swapDays(1);

// 刪掉之後，後面的天數往前補
async function removeDay(day: TripDay, undoable: boolean) {
  const tripId = day.trip_id;
  const { day_number: n, title } = day;
  // 一個指令寫完，避免只改到一半留下缺號
  const renumber = async (days: TripDay[], step: number) => {
    if (!days.length) return;
    for (const row of await upsertDays(days.map((d) => ({ ...d, day_number: d.day_number + step })))) Object.assign(dayById(row.id)!, row);
  };
  const ok = await runWrite('刪除這一天', async () => {
    await deleteDays([String(day.id)]);
    dropDays([String(day.id)]);
    await renumber(daysOf(tripId).filter((d) => d.day_number > n), -1);
    state.day = Math.min(n, daysOf(tripId).length);
  });
  if (!ok) return;
  if (!undoable) return toast(`刪除了第 ${n} 天`);
  toast(`刪除了第 ${n} 天`, () =>
    void runWrite('復原', async () => {
      await renumber(daysOf(tripId).filter((d) => d.day_number >= n), 1);
      const [made] = await insertDays(tripId, [n]);
      state.data.days.push(title ? await updateDay(String(made.id), { title }) : made);
      state.day = n;
    })
  );
}

actions['day-delete'] = () => {
  const day = currentDay();
  if (!day) return;
  popSheet(1);
  const count = rowsOf(day.id).length;
  if (!count) return void removeDay(day, true);
  confirmSheet({
    title: `刪除第 ${day.day_number} 天？`,
    message: `裡面 ${count} 站會移出行程，景點仍保留在清單，記下的時間會一起消失。後面的天數往前補。`,
    confirm: '刪除這一天',
    run: () => void removeDay(day, false),
  });
};
