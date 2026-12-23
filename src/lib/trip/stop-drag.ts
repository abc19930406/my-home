// 拖曳把手排序(TRIP_REDESIGN_SPEC 4.3)：只有把手吃手勢，其他地方照常捲動。放開才寫入。
import { moveStop } from './stop-actions';
import { render } from './store';
import { $ } from './ui';
import { offlineBlocked } from './write';

const EDGE = 50; // 拖到面板上下邊緣這個距離內自動捲動
const SPEED = 7;

export function bindDrag(list: HTMLElement, panel: HTMLElement) {
  list.addEventListener('pointerdown', (e) => {
    const grip = (e.target as Element).closest<HTMLElement>('[data-grip]');
    if (!grip || e.button !== 0 || offlineBlocked()) return;
    e.preventDefault();
    start(list, panel, grip, e);
  });

  list.addEventListener('keydown', (e) => {
    const grip = (e.target as Element).closest<HTMLElement>('[data-grip]');
    if (!grip || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
    e.preventDefault();
    const id = grip.dataset.grip!;
    void moveStop(id, e.key === 'ArrowUp' ? -1 : 1).then(() => $(`[data-grip="${CSS.escape(id)}"]`)?.focus());
  });
}

function start(list: HTMLElement, panel: HTMLElement, grip: HTMLElement, down: PointerEvent) {
  const items = [...list.children] as HTMLElement[];
  const me = grip.closest<HTMLElement>('.ta-stop')!;
  const from = items.indexOf(me);
  // [上緣, 整塊高度, 景點列中線]
  const rows = items.map((li) => [li.offsetTop, li.offsetHeight, (li.firstElementChild as HTMLElement).offsetHeight / 2]);
  const scrolled = panel.scrollTop;
  let to = from;
  let y = down.clientY;
  let frame = 0;

  grip.setPointerCapture(down.pointerId);
  me.classList.add('ta-drag');
  list.classList.add('ta-moving');

  const move = () => {
    const dy = y - down.clientY + panel.scrollTop - scrolled;
    const center = rows[from][0] + rows[from][2] + dy;
    me.style.transform = `translateY(${dy}px)`;
    to = 0;
    rows.forEach((r, k) => {
      if (k !== from && center > r[0] + r[2] - (k > from ? 6 : -6)) to++;
    });
    items.forEach((li, k) => {
      if (k === from) return;
      const shift = k > from && k <= to ? -rows[from][1] : k < from && k >= to ? rows[from][1] : 0;
      li.style.transform = shift ? `translateY(${shift}px)` : '';
    });
  };
  const tick = () => {
    const box = panel.getBoundingClientRect();
    // 按住但還沒移動時不捲(把手剛好在邊緣附近也不會自己跑)
    if (Math.abs(y - down.clientY) > 8) {
      if (y < box.top + EDGE) panel.scrollTop -= SPEED;
      else if (y > box.bottom - EDGE) panel.scrollTop += SPEED;
    }
    move();
    frame = requestAnimationFrame(tick);
  };

  const onMove = (e: PointerEvent) => (y = e.clientY);
  const end = (e: PointerEvent) => {
    cancelAnimationFrame(frame);
    grip.removeEventListener('pointermove', onMove);
    grip.removeEventListener('pointerup', end);
    grip.removeEventListener('pointercancel', end);
    grip.removeEventListener('lostpointercapture', end);
    if (!me.isConnected) return; // 拖到一半畫面重畫了
    y = e.type === 'pointerup' ? e.clientY : y;
    move();
    items.forEach((li) => (li.style.transform = ''));
    me.classList.remove('ta-drag');
    // 被系統中斷(來電、手勢)不寫入
    if (e.type !== 'pointerup' || to === from) return list.classList.remove('ta-moving');
    // 先照放開的位置排好，等寫入完成重畫；寫不進去也會重畫回原樣
    list.insertBefore(me, items[to > from ? to + 1 : to] ?? null);
    void moveStop(me.dataset.id!, to - from).then((ok) => {
      if (!ok) render();
    });
  };
  grip.addEventListener('pointermove', onMove);
  grip.addEventListener('pointerup', end);
  grip.addEventListener('pointercancel', end);
  grip.addEventListener('lostpointercapture', end);
  tick();
}
