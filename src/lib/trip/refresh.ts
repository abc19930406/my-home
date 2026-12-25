// 重新整理：離開一段時間再回來自動更新，以及「更多」裡的按鈕。
// 平常只重讀資料，畫面停在原位；網站有新版時才整頁重新載入。
import { assetsIn, hasNewAssets } from './more';
import { onSheetsClosed, sheetOpen, toast } from './sheet';
import { render, state } from './store';
import { actions } from './ui';
import { writeMark } from './write';

const STALE = 5 * 60 * 1000;
const TICK = 5 * 1000;
const FROZEN = 30 * 1000; // 計時器停了這麼久，代表剛才在背景被凍結
const TIMEOUT = 15 * 1000; // 剛回來時舊連線可能已斷但不回報，不可一直等
const TRIES = 6; // 剛回來時網路常常還沒接上，隔幾秒再試

// quiet 讀取：ready() 為 false 時不套用結果；讀取失敗時畫面維持原狀
export type QuietLoad = (ready: () => boolean) => Promise<'ok' | 'failed' | 'skipped'>;

// 從背景回到畫面時要做的事
const backs: (() => void)[] = [];
export const onBack = (fn: () => void) => void backs.push(fn);

export function initRefresh(load: QuietLoad) {
  const assets = assetsIn(document.documentElement.outerHTML);
  let tries = 0;
  let tickedAt = Date.now();
  let due = false; // 該更新但還沒更新(當時開著面板、正在寫入)
  let running = false;

  const newVersion = async () => {
    try {
      const res = await fetch(window.location.pathname, { cache: 'no-store', signal: AbortSignal.timeout(8000) });
      return res.ok && hasNewAssets(assets, assetsIn(await res.text()));
    } catch {
      return false;
    }
  };

  const away = () => document.hidden && !document.hasFocus();
  // 開著面板、批次選取、調整商圈、拖曳排序時不打斷
  const idle = () => !sheetOpen() && !state.selection && !state.draft && !document.querySelector('.ta-moving');

  // 讀取期間有寫入時，讀到的可能是寫入前的內容，不可蓋回去
  async function run(allowed: () => boolean) {
    running = true;
    const mark = writeMark();
    try {
      let expired = false;
      const timeout = new Promise<'failed'>((done) => setTimeout(() => ((expired = true), done('failed')), TIMEOUT));
      const [result, newer] = await Promise.all([
        Promise.race([load(() => !expired && allowed() && writeMark() === mark), timeout]),
        newVersion(),
      ]);
      if (newer && allowed() && writeMark() === mark) window.location.reload();
      return result;
    } finally {
      running = false;
    }
  }

  async function auto() {
    if (!due || running || away() || state.phase !== 'ready' || !idle()) return;
    const result = await run(idle);
    if (result === 'ok' || (result === 'failed' && --tries <= 0)) due = false;
  }

  // 回到畫面：看資料放了多久，不看「何時離開」。手機從主畫面開啟時，離開的事件可能等回來才送達，甚至沒有
  function back() {
    if (away()) return;
    for (const fn of backs) fn();
    if (Date.now() - state.loadedAt > STALE) {
      due = true;
      tries = TRIES;
    }
    void auto();
  }

  document.addEventListener('visibilitychange', back);
  window.addEventListener('pageshow', back);
  window.addEventListener('focus', back);
  window.setInterval(() => {
    const frozen = Date.now() - tickedAt > FROZEN;
    tickedAt = Date.now();
    if (frozen) back();
    else void auto();
  }, TICK);
  onSheetsClosed(() => void auto());

  actions.refresh = async (_value, el) => {
    if (running) return toast('正在更新，請稍等');
    el.setAttribute('disabled', '');
    const note = el.querySelector('small');
    if (note) note.textContent = '更新中…';
    const result = await run(() => true);
    if (result === 'ok') due = false;
    else render(); // 把按鈕換回原樣
    toast(result === 'ok' ? '已更新' : result === 'failed' ? '更新失敗，請確認網路後再試一次' : '剛才有其他動作，請再按一次');
  };
}
