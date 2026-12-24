// 重新整理：離開一段時間再回來自動更新，以及「更多」裡的按鈕。
// 平常只重讀資料，畫面停在原位；網站有新版時才整頁重新載入。
import { assetsIn, hasNewAssets } from './more';
import { onSheetsClosed, sheetOpen, toast } from './sheet';
import { render, state } from './store';
import { actions } from './ui';
import { writeMark } from './write';

const AWAY = 5 * 60 * 1000;

// quiet 讀取：ready() 為 false 時不套用結果；讀取失敗時畫面維持原狀
export type QuietLoad = (ready: () => boolean) => Promise<'ok' | 'failed' | 'skipped'>;

export function initRefresh(load: QuietLoad) {
  const assets = assetsIn(document.documentElement.outerHTML);
  let hiddenAt = 0;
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

  // 開著面板、批次選取、拖曳排序時不打斷
  const idle = () => !sheetOpen() && !state.selection && !document.querySelector('.ta-moving');

  // 讀取期間有寫入時，讀到的可能是寫入前的內容，不可蓋回去
  async function run(allowed: () => boolean) {
    running = true;
    const mark = writeMark();
    try {
      const [result, newer] = await Promise.all([load(() => allowed() && writeMark() === mark), newVersion()]);
      if (newer && allowed() && writeMark() === mark) window.location.reload();
      return result;
    } finally {
      running = false;
    }
  }

  async function auto() {
    if (!due || running || document.hidden || state.phase !== 'ready' || !idle()) return;
    if ((await run(idle)) === 'ok') due = false;
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      hiddenAt = Date.now();
      return;
    }
    if (hiddenAt && Date.now() - hiddenAt > AWAY) due = true;
    void auto();
  });
  onSheetsClosed(() => void auto());

  actions.refresh = async (_value, el) => {
    if (running) return;
    el.setAttribute('disabled', '');
    const note = el.querySelector('small');
    if (note) note.textContent = '更新中…';
    const result = await run(() => true);
    if (result === 'ok') due = false;
    else render(); // 把按鈕換回原樣
    toast(result === 'ok' ? '已更新' : result === 'failed' ? '更新失敗，請確認網路後再試一次' : '剛才有其他動作，請再按一次');
  };
}
