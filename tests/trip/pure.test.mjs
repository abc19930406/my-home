// node --test tests/trip/
// 地址與座標都是虛構或公開地標，不可放實際行程的住宿資料(本 repo 公開)。
import test from 'node:test';
import assert from 'node:assert/strict';
import { areaOf, compareAreaGroups, OTHER_AREA } from '../../src/lib/trip/area.ts';
import { between, formatDistance, initialViewPoints, nearby } from '../../src/lib/trip/geo.ts';
import { cluster, fromWorldPixel, isStacked, worldPixel } from '../../src/lib/trip/cluster.ts';
import { directionsUrl, searchUrl } from '../../src/lib/trip/maps-url.ts';
import { canEditTrip, resolveIdentity } from '../../src/lib/trip/permissions.ts';

test('areaOf：日文、英文、泰文地址', () => {
  assert.equal(areaOf('日本〒111-0032 東京都台東区浅草2丁目'), '台東區');
  assert.equal(areaOf('日本〒111-0032 Tokyo, Taito City, Asakusa, 1-chōme−1'), '台東區');
  assert.equal(areaOf('2 Chome-3 Asakusa, Taito City, Tokyo 111-0032日本'), '台東區');
  assert.equal(areaOf('1-2 Mihama, Chatan, Nakagami District, Okinawa 904-0115日本'), '北谷');
  assert.equal(areaOf('999 Rama I Rd, Khet Pathum Wan, Bangkok 10330 泰國'), '暹羅');
  assert.equal(areaOf('神奈川県足柄下郡箱根町湯本'), '箱根');
  assert.equal(areaOf('123 Nowhere'), OTHER_AREA);
  assert.equal(areaOf(''), OTHER_AREA);
  assert.equal(areaOf(null), OTHER_AREA);
});

test('地區分組：多到少，其他地區最後', () => {
  const groups = [[OTHER_AREA, 99], ['甲', 1], ['乙', 5]];
  assert.deepEqual(groups.sort(compareAreaGroups).map((g) => g[0]), ['乙', '甲', OTHER_AREA]);
});

test('距離格式', () => {
  assert.equal(formatDistance(3), '10 公尺');
  assert.equal(formatDistance(444), '440 公尺');
  assert.equal(formatDistance(1234), '1.2 公里');
  assert.equal(formatDistance(12345), '12 公里');
  assert.ok(Math.abs(between({ lat: 35, lng: 139 }, { lat: 36, lng: 139 }) - 111195) < 100);
});

test('首次視野排除遠處的點，點少時全收', () => {
  const near = Array.from({ length: 20 }, (_, i) => ({ lat: 35.68 + i * 0.001, lng: 139.76 }));
  const far = { lat: 35.1, lng: 138.9 };
  const view = initialViewPoints([...near, far]);
  assert.ok(!view.includes(far));
  assert.equal(view.length, 20);
  assert.equal(initialViewPoints([near[0], far]).length, 2);
});

test('附近景點：依距離、有上限', () => {
  const origin = { lat: 35, lng: 139 };
  const list = [{ lat: 35.005, lng: 139 }, { lat: 35.001, lng: 139 }, { lat: 35.1, lng: 139 }];
  assert.deepEqual(nearby(origin, list).map((x) => x.item), [list[1], list[0]]);
  assert.equal(nearby(origin, list, 1000, 1).length, 1);
});

test('合併標記：遠看併成一顆，放大後分開', () => {
  const points = [{ lat: 35.68, lng: 139.76 }, { lat: 35.681, lng: 139.761 }];
  assert.equal(cluster(points, 10).length, 1);
  assert.equal(cluster(points, 18).length, 2);
  assert.equal(cluster([], 10).length, 0);
  assert.ok(!isStacked(points));
  assert.ok(isStacked([points[0], { ...points[0] }]));
  assert.deepEqual(worldPixel({ lat: 0, lng: 0 }, 0), [128, 128]);
});

test('世界像素可以換回經緯度', () => {
  const back = fromWorldPixel(...worldPixel({ lat: 35.68, lng: 139.76 }, 14), 14);
  assert.ok(Math.abs(back.lat - 35.68) < 1e-9 && Math.abs(back.lng - 139.76) < 1e-9);
});

test('Google 地圖網址', () => {
  const withId = { name: '淺草寺', address: '東京', place_id: 'abc' };
  assert.equal(searchUrl(withId), `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('淺草寺')}&query_place_id=abc`);
  assert.ok(directionsUrl(withId).endsWith('&destination_place_id=abc'));
  const noId = { name: 'A&B', address: 'x y' };
  assert.equal(searchUrl(noId), 'https://www.google.com/maps/search/?api=1&query=A%26B%20x%20y');
});

test('身份與權限', () => {
  const base = { userId: 'u1', email: 'a@example.com', adminEmail: 'boss@example.com', allowed: false, tripPermissions: [], countryIds: [] };
  assert.equal(resolveIdentity({ ...base, userId: null }).role, 'guest');
  assert.equal(resolveIdentity(base).role, 'stranger');
  assert.equal(resolveIdentity({ ...base, allowed: true }).role, 'friend');
  assert.equal(resolveIdentity({ ...base, countryIds: ['c1'] }).role, 'shopper');
  const editor = resolveIdentity({ ...base, tripPermissions: [{ trip_id: 't1', can_edit_itinerary: true }] });
  assert.equal(editor.role, 'editor');
  assert.ok(canEditTrip(editor, { id: 't1' }));
  assert.ok(!canEditTrip(editor, { id: 't2' }));
  const wishOnly = resolveIdentity({ ...base, tripPermissions: [{ trip_id: 't1', can_edit_wishlist: true }] });
  assert.equal(wishOnly.role, 'friend');
  assert.ok(!canEditTrip(wishOnly, { id: 't1' }));
  const admin = resolveIdentity({ ...base, email: 'boss@example.com' });
  assert.ok(admin.isAdmin && canEditTrip(admin, { id: 'anything' }) && canEditTrip(admin, null));
  assert.ok(!resolveIdentity({ ...base, adminEmail: '', email: '' }).isAdmin);
});
