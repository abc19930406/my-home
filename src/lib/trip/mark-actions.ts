// 必去與去過的寫入：標、拿掉、復原(ZONE_SPEC 第 5 章)。
import { saveMark, updateSpots, type MarkChange } from './data';
import { relocate } from './here-mode';
import { isHostTrip } from './own-trip';
import { canEditTrip, canMark, canMarkIn } from './permissions';
import { toast } from './sheet';
import { mineOn, spotById, state, statusOf, tracksOwn, trip, tripById, upsertSpots } from './store';
import type { Spot } from './types';
import { actions, esc, icon } from './ui';
import { offlineBlocked, runWrite } from './write';

export const isMust = (s: Spot) => !!mineOn(s.id)?.is_must;
const allowed = (s: Spot) => canMark(state.identity, s, tripById(s.trip_id));

// 訪客也看得到按鈕，按了出現登入。權限被收回的人仍可拿掉自己標過的
export function showMustButton(s: Spot): boolean {
  if (!state.identity.userId) return true;
  return !!state.data.marks && (isMust(s) || allowed(s));
}
export const canMarkHere = () => !!state.data.marks && canMarkIn(state.identity, trip());

async function writeMine(s: Spot, change: MarkChange) {
  const userId = state.identity.userId!;
  const id = String(s.id);
  const row = await saveMark(userId, id, change, mineOn(id), allowed(s));
  const rest = (state.data.marks ?? []).filter((m) => !(m.user_id === userId && String(m.spot_id) === id));
  state.data.marks = row ? [...rest, row] : rest;
}

actions.must = (id, el) => {
  if (!state.identity.userId) return actions.login('', el);
  const s = spotById(id);
  if (!s || offlineBlocked() || !showMustButton(s)) return;
  const on = !isMust(s);
  void runWrite(on ? '標成必去' : '拿掉必去', () => writeMine(s, { is_must: on }), el).then((ok) => {
    // 權限被收回的人只能清掉，不能放回去
    if (ok) toast(on ? `「${s.name}」標成必去` : '拿掉必去', allowed(s) ? () => void runWrite('復原', () => writeMine(s, { is_must: !on })) : undefined);
  });
};

// ---- 去過 ----
// 可編輯這一趟的人寫景點上共用的紀錄，其他人寫自己那一份

export function canSeen(s: Spot): boolean {
  if (!tracksOwn(s)) return canEditTrip(state.identity, tripById(s.trip_id));
  return !!state.data.marks && (allowed(s) || !!mineOn(s.id)?.visited_at);
}

// 清單與時間軸右邊的按鈕，圖示下面一律有字，現場才不會按錯
export const actFace = (name: string, label: string) => `${icon(name)}<small>${label}</small>`;
export function seenButton(s: Spot): string {
  if (!canSeen(s)) return '';
  const visited = statusOf(s) === 'visited';
  return `<button type="button" class="ta-act ta-okc" data-a="seen" data-v="${esc(s.id)}" aria-pressed="${visited}" aria-label="${visited ? '去過了' : '到了'}　${esc(s.name)}">${visited ? actFace('circle-check', '去過了') : actFace('check', '到了')}</button>`;
}

// 別人的參考：站長(或行程協作者)去過，自己的紀錄另外算
const RATING_SHORT: Record<string, string> = { recommend: '推薦', maybe: '有空可去', not_recommend: '不推' };
export const ratingText = (s: Spot, mark: string) => (s.rating && RATING_SHORT[s.rating] ? mark + RATING_SHORT[s.rating] : '');
// 朋友的行程裡是站長給的推薦；站長的行程裡是站長去過沒
export const hostPill = (s: Spot) =>
  s.host_pick && !isHostTrip(tripById(s.trip_id))
    ? '<span class="ta-pill">站長推薦</span>'
    : tracksOwn(s) && s.status === 'visited'
      ? `<span class="ta-pill ta-ok">站長去過${esc(ratingText(s, '，'))}</span>`
      : '';

actions.seen = (id, el) => {
  const s = spotById(id);
  if (!s || offlineBlocked() || !canSeen(s)) return;
  const on = statusOf(s) !== 'visited';
  const own = tracksOwn(s);
  const shared = { status: s.status ?? 'want', rating: s.rating ?? null };
  const visited_at = mineOn(id)?.visited_at ?? null;
  const saveShared = (changes: Partial<typeof shared>) => async () => upsertSpots(await updateSpots([id], changes));
  const save = own ? () => writeMine(s, { visited_at: on ? new Date().toISOString() : null }) : saveShared(on ? { status: 'visited' } : { status: 'want', rating: null });
  const undo = own ? () => writeMine(s, { visited_at }) : saveShared(shared);
  void runWrite(on ? '記錄到了' : '改回想去', save, el).then((ok) => {
    if (!ok) return;
    toast(on ? `到「${s.name}」了` : '改回想去', !own || allowed(s) ? () => void runWrite('復原', undo) : undefined);
    if (on) relocate();
  });
};
