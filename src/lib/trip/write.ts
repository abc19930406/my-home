// 所有寫入都走 runWrite：離線不送、不重複送出、失敗時重讀資料讓畫面還原並說明。
import { render, saveCache, state } from './store';
import { toast } from './sheet';

let busy = false;
let mark = 0;
// 每次寫入開始與結束都會變；前後相同代表這段期間沒有寫入
export const writeMark = () => mark;
let reload: () => Promise<void> = async () => {};
export const setReload = (fn: typeof reload) => (reload = fn);
export const refresh = () => reload();

export const offlineBlocked = () => {
  if (state.offline) toast('目前沒有連線，這個動作先沒有執行');
  return state.offline;
};

// job 只在寫入成功後才改 state；what 是動作名稱，例如「刪除景點」
export async function runWrite(what: string, job: () => Promise<void>, button?: HTMLElement | null): Promise<boolean> {
  if (offlineBlocked() || busy) return false;
  busy = true;
  mark++;
  button?.setAttribute('disabled', '');
  try {
    await job();
    saveCache();
    render();
    return true;
  } catch (err: any) {
    console.warn(`${what}失敗：`, err);
    await reload().catch(() => {});
    render();
    toast(`${what}沒有完成：${err?.message || err}`);
    return false;
  } finally {
    busy = false;
    mark++;
    button?.removeAttribute('disabled');
  }
}
