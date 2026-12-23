// 選取多個景點之後的動作。
import { deleteSpots, updateSpots, type SpotInput } from './data';
import { confirmSheet, openSheet, popSheet, toast } from './sheet';
import { statusOf } from './spot-filter';
import { removeSpots, render, spotById, state, upsertSpots } from './store';
import { openSchedule } from './spot-detail';
import { moveTargets, moveWithUndo } from './spot-move';
import type { Spot } from './types';
import { $, actions, esc, icon } from './ui';
import { offlineBlocked, runWrite } from './write';

const selected = () => [...(state.selection ?? [])].map((id) => spotById(id)).filter((s): s is Spot => !!s);

// 依原本的值分組寫回，復原用
async function restore(before: { id: string; values: SpotInput }[]) {
  const groups = new Map<string, { ids: string[]; values: SpotInput }>();
  for (const { id, values } of before) {
    const key = JSON.stringify(values);
    const group = groups.get(key);
    if (group) group.ids.push(id);
    else groups.set(key, { ids: [id], values });
  }
  for (const { ids, values } of groups.values()) {
    let rows = await updateSpots(ids, values);
    // 改回住宿類型時觸發器會設成不公開；原本是公開的要再改回來
    if (values.is_private === false && rows.some((r) => r.is_private)) rows = await updateSpots(ids, { is_private: false });
    upsertSpots(rows);
  }
}

function applyToSelection(what: string, message: (n: number) => string, changes: SpotInput, keys: (keyof SpotInput)[], button?: HTMLElement) {
  const spots = selected();
  if (!spots.length) return Promise.resolve(false);
  const ids = spots.map((s) => String(s.id));
  const before = spots.map((s) => ({
    id: String(s.id),
    values: Object.fromEntries(keys.map((k) => [k, k === 'status' ? statusOf(s) : k === 'is_private' ? s.is_private === true : (s[k as keyof Spot] ?? null)])) as SpotInput,
  }));
  return runWrite(what, async () => upsertSpots(await updateSpots(ids, changes)), button).then((ok) => {
    if (!ok) return false;
    state.selection = null;
    render();
    toast(message(ids.length), () => void runWrite('復原', () => restore(before)));
    return true;
  });
}

actions['bulk-day'] = () => openSchedule(selected().map((s) => String(s.id)));

actions['bulk-move'] = () => {
  const count = selected().length;
  if (!count || offlineBlocked()) return;
  openSheet({
    view: () => ({
      title: `把 ${count} 個景點搬到`,
      flush: true,
      body:
        moveTargets(state.tripId)
          .map((t) => `<button type="button" class="ta-tr" data-a="move-to" data-v="${esc(t.id)}"><span>${esc(t.emoji || '🧳')}</span><span><span class="ta-nm">${esc(t.name)}</span><span class="ta-mt">${state.data.spots.filter((s) => String(s.trip_id) === String(t.id)).length} 個景點</span></span>${icon('arrow-right-circle')}</button>`)
          .join('') +
        '<p class="ta-sub ta-pad-x">已排進某天的會移出那一天；和沒一起搬的景點之間存的走法會移除。</p>',
    }),
  });
};

actions['move-to'] = (tripId, el) => {
  void moveWithUndo(selected().map((s) => String(s.id)), tripId, {
    button: el,
    after: () => {
      popSheet(1);
      state.selection = null;
    },
  });
};

actions['bulk-type'] = () => {
  const count = selected().length;
  if (!count || offlineBlocked()) return;
  const first = state.data.types[0];
  const subs = (typeId: string) =>
    `<option value="">先不選</option>${state.data.subtypes.filter((s) => String(s.spot_type_id) === typeId).map((s) => `<option value="${esc(s.id)}">${esc(s.emoji || '')} ${esc(s.name)}</option>`).join('')}`;
  openSheet({
    view: () => ({
      title: `${count} 個景點的類型`,
      body: `<label class="ta-fld"><span>類型</span><select id="ta-b-type">${state.data.types.map((t) => `<option value="${esc(t.id)}">${esc(t.emoji || '')} ${esc(t.name)}</option>`).join('')}</select></label>
<label class="ta-fld"><span>子類型</span><select id="ta-b-sub">${subs(String(first?.id ?? ''))}</select></label>`,
      footer: '<button type="button" class="ta-main" data-role="apply">套用</button>',
    }),
    mount: (el) => {
      const type = $<HTMLSelectElement>('#ta-b-type', el)!;
      const sub = $<HTMLSelectElement>('#ta-b-sub', el)!;
      type.addEventListener('change', () => (sub.innerHTML = subs(type.value)));
      const apply = $('[data-role="apply"]', el)!;
      apply.addEventListener('click', () => {
        const lodging = !!state.data.types.find((t) => String(t.id) === type.value)?.is_lodging;
        applyToSelection(
          '改類型',
          (n) => `改好 ${n} 個`,
          { spot_type_id: type.value || null, spot_subtype_id: sub.value || null, ...(lodging ? { is_private: true } : {}) },
          ['spot_type_id', 'spot_subtype_id', 'is_private'],
          apply
        ).then((ok) => {
          if (ok) popSheet(1);
        });
      });
    },
  });
};

actions['bulk-done'] = (_, el) => {
  if (!offlineBlocked()) void applyToSelection('標成去過', (n) => `${n} 個標成去過`, { status: 'visited' }, ['status', 'rating'], el);
};

actions['bulk-delete'] = () => {
  const spots = selected();
  if (!spots.length || offlineBlocked()) return;
  const ids = spots.map((s) => String(s.id));
  const stops = state.data.daySpots.filter((x) => ids.includes(String(x.spot_id))).length;
  confirmSheet({
    title: `刪除 ${ids.length} 個景點？`,
    message: `刪掉就找不回來了。${stops ? `其中有 ${stops} 站排在行程裡，也會一起移除。` : ''}`,
    confirm: `刪除 ${ids.length} 個`,
    run: () =>
      void runWrite('刪除景點', async () => {
        await deleteSpots(ids);
        removeSpots(ids);
      }).then((ok) => {
        if (!ok) return;
        state.selection = null;
        render();
        toast(`刪除了 ${ids.length} 個景點`);
      }),
  });
};
