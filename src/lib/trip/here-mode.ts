// 「我在這裡」的開關與重新定位(ZONE_SPEC 3.4)。不持續追蹤，只在按下、從背景回來、標「到了」之後、按重新定位時抓一次。
// 位置只放在這個檔案的變數裡，離開商圈頁就清掉。
import type { Fix } from './here';
import { showMe } from './map';
import { getPosition, type PositionError } from './position';
import { onBack } from './refresh';
import { render, state } from './store';
import { $, actions } from './ui';

const GAP = 10 * 1000; // 從背景回來時，這麼短的時間內不重抓
const SETTLE = 400; // 停止捲動多久才算停下來

interface Here {
  zoneId: string;
  fix: Fix | null;
  error: PositionError | null; // 最近一次有沒有抓到；fix 還在就沿用上一次的
  busy: boolean;
  more: boolean; // 「再看 N 個」按過了
}

let here: Here | null = null;
let triedAt = 0;

export const hereNow = () => here;

// 每次畫畫面前呼叫：離開那個商圈(返回、換分頁、換行程)就關掉
export function syncHere() {
  if (here && here.zoneId !== state.zoneId) stopHere();
}

function stopHere() {
  here = null;
  showMe(null);
}

async function locateHere(again: boolean, wait = false) {
  const mine = here;
  if (!mine || mine.busy) return;
  mine.busy = true;
  if (!wait) render();
  let fix: Fix | null = null;
  let error: PositionError | null = null;
  try {
    fix = await getPosition(again);
  } catch (reason) {
    error = reason as PositionError;
  }
  triedAt = Date.now();
  if (wait) await settled();
  mine.busy = false;
  if (here !== mine) return;
  mine.error = error;
  if (fix) {
    mine.fix = fix;
    showMe(fix.at);
  }
  render();
}

export function startHere() {
  if (!state.zoneId) return;
  here = { zoneId: state.zoneId, fix: null, error: null, busy: false, more: false };
  void locateHere(false);
}

// 標「到了」之後：人已經換了位置
export const relocate = () => void locateHere(true, true);

export function showFirst() {
  if (here) here.more = false;
}

// ---- 手指正在捲動時不重排 ----

let touching = 0;
let scrolledAt = 0;
const touch = (e: TouchEvent) => (touching = e.touches.length);
for (const type of ['touchstart', 'touchend', 'touchcancel'] as const) document.addEventListener(type, touch, { capture: true, passive: true });
document.addEventListener('scroll', () => (scrolledAt = Date.now()), { capture: true, passive: true });

async function settled() {
  while (touching || Date.now() - scrolledAt < SETTLE) await new Promise((done) => setTimeout(done, 100));
}

onBack(() => {
  touching = 0; // 鎖定螢幕時收不到手指離開
  if (here && Date.now() - triedAt > GAP) relocate();
});

actions.here = () => {
  if (here) {
    stopHere();
    render();
  } else startHere();
  const panel = $('.ta-panel');
  if (panel) panel.scrollTop = 0;
};
actions['here-again'] = () => void locateHere(!!here?.fix);
actions['here-more'] = () => {
  if (here) here.more = true;
  render();
};
