// 地圖標記的格狀合併(自己寫，不裝套件)：畫面上相距 44px 以內的併成一顆。
import type { LatLng } from './geo.ts';

// Web Mercator：某個縮放層級下的世界像素座標，和 Google 地圖一致
export function worldPixel({ lat, lng }: LatLng, zoom: number): [number, number] {
  const size = 256 * 2 ** zoom;
  const sin = Math.sin((lat * Math.PI) / 180);
  return [((lng + 180) / 360) * size, (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size];
}

// 反向換算：長按地圖時把畫面位置換回經緯度
export function fromWorldPixel(x: number, y: number, zoom: number): LatLng {
  const size = 256 * 2 ** zoom;
  const n = Math.PI - (2 * Math.PI * y) / size;
  return { lat: (180 / Math.PI) * Math.atan(Math.sinh(n)), lng: (x / size) * 360 - 180 };
}

export interface Cluster<T> extends LatLng {
  items: T[];
}

export function cluster<T extends LatLng>(points: T[], zoom: number, cell = 44): Cluster<T>[] {
  const groups: { x: number; y: number; items: T[] }[] = [];
  for (const point of points) {
    const [x, y] = worldPixel(point, zoom);
    const hit = groups.find((g) => Math.abs(g.x - x) < cell && Math.abs(g.y - y) < cell);
    if (hit) hit.items.push(point);
    else groups.push({ x, y, items: [point] });
  }
  return groups.map(({ items }) => ({
    items,
    lat: items.reduce((sum, p) => sum + p.lat, 0) / items.length,
    lng: items.reduce((sum, p) => sum + p.lng, 0) / items.length,
  }));
}

// 同一棟樓之類、放到最大也分不開的一群：改成列出清單
export function isStacked(items: LatLng[]): boolean {
  return items.every((p) => Math.abs(p.lat - items[0].lat) + Math.abs(p.lng - items[0].lng) < 0.0004);
}
