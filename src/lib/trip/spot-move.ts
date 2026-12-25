// 把景點搬到別趟與復原。批次列和編輯表單共用。
import { insertDaySpots, insertRoutes, moveSpots, readMoveSnapshot, type MoveSnapshot } from './data';
import { sameOwner } from './own-trip';
import { canEditTrip } from './permissions';
import { toast } from './sheet';
import { asNewRows, removeDaySpots, render, spotById, state, tripById, trips } from './store';
import { runWrite } from './write';

// 可以搬過去的行程：有編輯權限、同一位主人、且不是原本那一趟
export const moveTargets = (fromTripId: unknown) =>
  trips().filter((t) => String(t.id) !== String(fromTripId) && sameOwner(t, tripById(fromTripId)) && canEditTrip(state.identity, t));

function place(ids: string[], tripId: string) {
  for (const id of ids) {
    const spot = spotById(id);
    if (spot) spot.trip_id = tripId;
  }
}

interface MoveOptions {
  message?: string;
  button?: HTMLElement;
  after?: () => void; // 搬成功後、顯示提示前(關面板、清掉選取)
}

export async function moveWithUndo(ids: string[], targetId: string, options: MoveOptions = {}): Promise<boolean> {
  const sourceId = String(spotById(ids[0])?.trip_id ?? '');
  const target = tripById(targetId);
  if (!ids.length || !sourceId || !target) return false;

  let snapshot: MoveSnapshot = { daySpots: [], routes: [] };
  const ok = await runWrite(
    '搬移景點',
    async () => {
      snapshot = await readMoveSnapshot(ids);
      await moveSpots(ids, targetId);
      place(ids, targetId);
      removeDaySpots(snapshot.daySpots.map((x) => String(x.id)));
      const gone = new Set(snapshot.routes.map((r) => String(r.id)));
      state.data.routes = state.data.routes.filter((r) => !gone.has(String(r.id)));
      if (state.currentId && ids.includes(state.currentId)) state.currentId = null;
    },
    options.button
  );
  if (!ok) return false;

  options.after?.();
  render();
  toast(options.message ?? `${ids.length} 個搬到「${target.name}」`, () => {
    // 搬回原本的行程後才能放回安排與走法(資料庫要求景點和那一天同一趟)
    void runWrite('復原', async () => {
      await moveSpots(ids, sourceId);
      place(ids, sourceId);
      state.data.daySpots.push(...(await insertDaySpots(asNewRows(snapshot.daySpots))));
      state.data.routes.push(...(await insertRoutes(snapshot.routes)));
    });
  });
  return true;
}
