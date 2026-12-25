// 必去的寫入：標、拿掉、復原(ZONE_SPEC 第 5 章)。
import { saveMust } from './data';
import { myMark } from './marks';
import { canMark, canMarkIn } from './permissions';
import { toast } from './sheet';
import { spotById, state, trip, tripById } from './store';
import type { Spot } from './types';
import { actions } from './ui';
import { offlineBlocked, runWrite } from './write';

const mine = (spotId: string) => myMark(state.data.marks, spotId, state.identity.userId);
export const isMust = (s: Spot) => !!mine(String(s.id))?.is_must;

// 訪客也看得到按鈕，按了出現登入。權限被收回的人仍可拿掉自己標過的
export function showMustButton(s: Spot): boolean {
  if (!state.identity.userId) return true;
  return !!state.data.marks && (isMust(s) || canMark(state.identity, s, tripById(s.trip_id)));
}
export const canMarkHere = () => !!state.data.marks && canMarkIn(state.identity, trip());

const setMust = (what: string, spotId: string, on: boolean, button?: HTMLElement) => {
  const userId = state.identity.userId!;
  return runWrite(what, async () => {
    const row = await saveMust(userId, spotId, on, mine(spotId));
    const rest = (state.data.marks ?? []).filter((m) => !(m.user_id === userId && String(m.spot_id) === spotId));
    state.data.marks = row ? [...rest, row] : rest;
  }, button);
};

actions.must = (id, el) => {
  if (!state.identity.userId) return actions.login('', el);
  const s = spotById(id);
  if (!s || offlineBlocked() || !showMustButton(s)) return;
  const on = !isMust(s);
  void setMust(on ? '標成必去' : '拿掉必去', id, on, el).then((ok) => {
    if (ok) toast(on ? `「${s.name}」標成必去` : '拿掉必去', () => void setMust('復原', id, !on));
  });
};
