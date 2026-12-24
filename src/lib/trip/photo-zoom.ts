// 看圖畫面的縮放計算(純函式)。x、y 是圖片中心離畫面中心的距離，point 也以畫面中心為原點。
export interface View { scale: number; x: number; y: number }
export interface Size { width: number; height: number }
export const MAX_SCALE = 8;
export const FIT: View = { scale: 1, x: 0, y: 0 };

// 圖片等比例塞進畫面後的大小
export function fitSize(image: Size, stage: Size): Size {
  if (!image.width || !image.height) return stage;
  const k = Math.min(stage.width / image.width, stage.height / image.height);
  return { width: image.width * k, height: image.height * k };
}

// 不讓圖片被拖出畫面；比畫面窄的那個方向固定置中
export function clampView({ scale, x, y }: View, fit: Size, stage: Size): View {
  const s = Math.min(MAX_SCALE, Math.max(1, scale));
  const limit = (value: number, size: number, room: number) => {
    const max = Math.max(0, (size * s - room) / 2);
    return Math.min(max, Math.max(-max, value)) || 0;
  };
  return { scale: s, x: limit(x, fit.width, stage.width), y: limit(y, fit.height, stage.height) };
}

// 以 point 為中心縮放，手指下的那一點不會跑掉
export function zoomAt(view: View, scale: number, point: { x: number; y: number }): View {
  const s = Math.min(MAX_SCALE, Math.max(1, scale));
  const k = s / view.scale;
  return { scale: s, x: point.x - (point.x - view.x) * k, y: point.y - (point.y - view.y) * k };
}
