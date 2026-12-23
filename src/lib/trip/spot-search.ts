// 存過的找不到時，到 Google 地圖找。只在使用者按下按鈕時呼叫 Places，避免費用。
import { initialViewPoints } from './geo';
import { loadGoogle } from './map';
import { openSheet, refreshSheets } from './sheet';
import { spotsOf, state } from './store';
import { draftFromPlace, openSpotForm } from './spot-form';
import { actions, empty, esc } from './ui';
import { offlineBlocked } from './write';

let places: any[] = [];
let message = '';
let seq = 0;

// 以這趟景點所在的範圍優先(不是限制)
function bias() {
  const points = initialViewPoints(
    spotsOf(state.tripId).filter((s) => s.lat != null && s.lng != null).map((s) => ({ lat: Number(s.lat), lng: Number(s.lng) }))
  );
  if (!points.length) return undefined;
  const lats = points.map((p) => p.lat);
  const lngs = points.map((p) => p.lng);
  return { north: Math.max(...lats), south: Math.min(...lats), east: Math.max(...lngs), west: Math.min(...lngs) };
}

function view() {
  const saved = new Set(spotsOf(state.tripId).map((s) => s.place_id));
  return {
    title: '到 Google 地圖找',
    flush: true,
    body: message
      ? `<div class="ta-pad"><p role="status">${esc(message)}</p></div>`
      : places.length
        ? places
            .map(
              (p, i) => `<div class="ta-result"><span><span class="ta-nm">${esc(p.displayName)}</span><span class="ta-mt">${esc(p.formattedAddress)}</span></span>
${saved.has(p.id) ? '<span class="ta-pill ta-g">已存過</span>' : `<button type="button" class="ta-ghost" data-a="add-place" data-v="${i}">加入這趟</button>`}</div>`
            )
            .join('')
        : empty('search-off', '找不到地點', '換個關鍵字試試。'),
    footer: '<button type="button" class="ta-ghost" data-a="add-manual">手動新增</button>',
  };
}

export async function openPlaceSearch(query: string) {
  if (!query || offlineBlocked()) return;
  places = [];
  message = '搜尋中…';
  const current = ++seq;
  openSheet({ live: true, view });
  try {
    const maps = await loadGoogle();
    const { Place } = await maps.importLibrary('places');
    const result = await Place.searchByText({
      textQuery: query,
      fields: ['displayName', 'formattedAddress', 'location', 'id', 'types'],
      locationBias: bias(),
      language: 'zh-TW',
      maxResultCount: 20,
    });
    if (current !== seq) return;
    places = (result.places ?? []).filter((p: any) => p.location);
    message = '';
  } catch (err: any) {
    if (current !== seq) return;
    console.warn('Places 搜尋失敗：', err);
    message = `搜尋失敗：${err?.message || '請稍後再試'}`;
  }
  refreshSheets();
}

actions['add-place'] = (i) => {
  const place = places[Number(i)];
  if (place) openSpotForm({ prefill: draftFromPlace(place.id, place) });
};
actions['add-manual'] = () => openSpotForm({});
