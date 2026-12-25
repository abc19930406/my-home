// 開啟 Google 地圖的網址(給使用者點的連結)。把貼上的連結解析成地點是 ../maps-link.ts 的事。

export interface MapPlace {
  name: string;
  address?: string | null;
  place_id?: string | null;
  at?: { lat: number; lng: number }; // 商圈沒有地址，直接用中心座標
}

// 有 place_id 時 Google 會直接定位到該店；沒有時用「名稱 + 地址」降低認錯的機率
const query = (p: MapPlace) => encodeURIComponent(p.at ? `${p.at.lat},${p.at.lng}` : p.place_id ? p.name : `${p.name} ${p.address ?? ''}`.trim());

export function searchUrl(p: MapPlace): string {
  const id = p.place_id ? `&query_place_id=${encodeURIComponent(p.place_id)}` : '';
  return `https://www.google.com/maps/search/?api=1&query=${query(p)}${id}`;
}

export function directionsUrl(p: MapPlace): string {
  const id = p.place_id ? `&destination_place_id=${encodeURIComponent(p.place_id)}` : '';
  return `https://www.google.com/maps/dir/?api=1&destination=${query(p)}${id}`;
}

export type TravelMode = 'transit' | 'walking' | 'driving';

const end = (key: 'origin' | 'destination', p: MapPlace) =>
  `&${key}=${query(p)}${p.place_id ? `&${key}_place_id=${encodeURIComponent(p.place_id)}` : ''}`;

// 兩站之間：直接帶入起點、終點與交通方式
export function legUrl(from: MapPlace, to: MapPlace, mode: TravelMode): string {
  return `https://www.google.com/maps/dir/?api=1${end('origin', from)}${end('destination', to)}&travelmode=${mode}`;
}

// 整天路線的一段：中間的點當中途點。大眾運輸不支援中途點，所以不帶 travelmode
export function segmentUrl(places: MapPlace[]): string {
  const middle = places.slice(1, -1);
  let url = `https://www.google.com/maps/dir/?api=1${end('origin', places[0])}${end('destination', places[places.length - 1])}`;
  if (middle.length) url += `&waypoints=${middle.map(query).join('%7C')}`;
  // place_id 要和中途點一一對應，缺一個就整組不帶
  if (middle.length && middle.every((p) => p.place_id)) url += `&waypoint_place_ids=${middle.map((p) => encodeURIComponent(p.place_id!)).join('%7C')}`;
  return url;
}
