// 全螢幕看圖：置中顯示，兩指縮放、點一下放大到那個位置、放大後拖著看；電腦可用滾輪。
import { safeHttpUrl } from '../escape-html';
import { clampView, FIT, fitSize, zoomAt, type View } from './photo-zoom';
import { openSheet } from './sheet';
import { $, actions, esc } from './ui';

const TAP_SCALE = 2.5;
const TAP_MOVE = 8; // 手指移動小於這個距離才算點一下

export function openPhoto(url: unknown, title = '照片') {
  const src = safeHttpUrl(url);
  if (!src) return;
  openSheet({
    full: true,
    view: () => ({
      title,
      body: `<div class="ta-stage"><img src="${esc(src)}" alt="${esc(title)}" draggable="false"></div><p class="ta-stagehint">點一下或用兩指放大，放大後可以拖著看</p>`,
    }),
    mount: (el) => bindZoom($('.ta-stage', el)!, $<HTMLImageElement>('.ta-stage img', el)!),
  });
}

function bindZoom(stage: HTMLElement, img: HTMLImageElement) {
  let view: View = FIT;
  const fingers = new Map<number, { x: number; y: number }>();
  let moved = 0;
  let pinched = false;

  const apply = (next: View) => {
    const box = { width: stage.clientWidth, height: stage.clientHeight };
    const fit = fitSize({ width: img.naturalWidth, height: img.naturalHeight }, box);
    view = clampView(next, fit, box);
    img.style.width = `${fit.width}px`;
    img.style.height = `${fit.height}px`;
    img.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.scale})`;
    stage.classList.toggle('ta-zoomed', view.scale > 1);
  };
  // 換成以畫面中心為原點的座標
  const at = (e: MouseEvent) => {
    const r = stage.getBoundingClientRect();
    return { x: e.clientX - r.left - r.width / 2, y: e.clientY - r.top - r.height / 2 };
  };
  // 兩指的中點與距離；只有一指時距離是 0
  const grip = () => {
    const [a, b = a] = [...fingers.values()];
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, gap: Math.hypot(a.x - b.x, a.y - b.y) };
  };

  img.addEventListener('load', () => apply(view));
  img.addEventListener('error', () => (stage.innerHTML = '<p>圖片讀不到，關掉再打開試試。</p>'));
  stage.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    if (!fingers.size) {
      moved = 0;
      pinched = false;
    }
    fingers.set(e.pointerId, at(e));
    if (fingers.size > 1) pinched = true;
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', (e) => {
    if (!fingers.has(e.pointerId)) return;
    const before = grip();
    fingers.set(e.pointerId, at(e));
    const now = grip();
    moved += Math.hypot(now.x - before.x, now.y - before.y);
    if (!pinched && moved < TAP_MOVE) return;
    const zoomed = before.gap && now.gap ? zoomAt(view, view.scale * (now.gap / before.gap), before) : view;
    apply({ ...zoomed, x: zoomed.x + now.x - before.x, y: zoomed.y + now.y - before.y });
  });
  const lift = (e: PointerEvent) => {
    if (!fingers.delete(e.pointerId) || fingers.size || e.type !== 'pointerup' || pinched || moved >= TAP_MOVE) return;
    apply(view.scale > 1 ? FIT : zoomAt(view, TAP_SCALE, at(e)));
  };
  stage.addEventListener('pointerup', lift);
  stage.addEventListener('pointercancel', lift);
  stage.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      apply(zoomAt(view, view.scale * Math.exp(-e.deltaY / 300), at(e)));
    },
    { passive: false }
  );
  // 手機轉向時重新置中
  new ResizeObserver(() => apply(view)).observe(stage);
}

actions.photo = (url) => openPhoto(url);
