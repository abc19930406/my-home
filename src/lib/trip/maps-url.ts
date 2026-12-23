// 開啟 Google 地圖的網址(給使用者點的連結)。把貼上的連結解析成地點是 ../maps-link.ts 的事。

export interface MapPlace {
  name: string;
  address?: string | null;
  place_id?: string | null;
}

// 有 place_id 時 Google 會直接定位到該店；沒有時用「名稱 + 地址」降低認錯的機率
const query = (p: MapPlace) => encodeURIComponent(p.place_id ? p.name : `${p.name} ${p.address ?? ''}`.trim());

export function searchUrl(p: MapPlace): string {
  const id = p.place_id ? `&query_place_id=${encodeURIComponent(p.place_id)}` : '';
  return `https://www.google.com/maps/search/?api=1&query=${query(p)}${id}`;
}

export function directionsUrl(p: MapPlace): string {
  const id = p.place_id ? `&destination_place_id=${encodeURIComponent(p.place_id)}` : '';
  return `https://www.google.com/maps/dir/?api=1&destination=${query(p)}${id}`;
}
