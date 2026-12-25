import test from 'node:test';
import assert from 'node:assert/strict';
import { circleEdges, moodOf, zoneBook, zoneOf } from '../../src/lib/trip/zone.ts';
import { between } from '../../src/lib/trip/geo.ts';

const asakusa = { id: 'a', name: '淺草', lat: 35.7125, lng: 139.7955, radius_m: 900 };
const ueno = { id: 'u', name: '上野', lat: 35.7085, lng: 139.774, radius_m: 900 };
const at = (id, lat, lng, extra = {}) => ({ id, name: id, lat, lng, ...extra });
const north = (z, meters) => z.lat + meters / 111195;

test('範圍邊界：剛好在內、超出一點就不算', () => {
  assert.equal(zoneOf(at('in', north(asakusa, 898), asakusa.lng), [asakusa])?.id, 'a');
  assert.equal(zoneOf(at('out', north(asakusa, 902), asakusa.lng), [asakusa]), null);
});

test('兩區重疊時取中心最近的，和半徑大小、順序無關', () => {
  const wide = { ...ueno, radius_m: 6000 };
  const temple = at('t', 35.7148, 139.7967);
  assert.equal(zoneOf(temple, [asakusa, wide]).id, 'a');
  assert.equal(zoneOf(temple, [wide, asakusa]).id, 'a');
  assert.equal(zoneOf(temple, [wide]).id, 'u');
});

test('沒有座標、沒有商圈(別的國家)都不屬於任何一區', () => {
  assert.equal(zoneOf(at('x', null, null), [asakusa]), null);
  assert.equal(zoneOf(at('x', 35.7125, 139.7955), []), null);
});

test('住宿與不公開的不列進商圈；空的商圈不列', () => {
  const spots = [
    at('temple', 35.7148, 139.7967),
    at('hotel', 35.713, 139.795, { spot_type_id: 'lodging' }),
    at('secret', 35.713, 139.795, { is_private: true }),
    at('far', 26.2, 127.7),
  ];
  const book = zoneBook(spots, [ueno, asakusa], (s) => s.spot_type_id === 'lodging');
  assert.deepEqual(book.zones.map((z) => z.id), ['a']);
  assert.deepEqual(book.spots('a').map((s) => s.id), ['temple']);
  assert.deepEqual(book.spots('u'), []);
  assert.equal(book.of(spots[1]).id, 'a');
  assert.equal(book.of(spots[3]), null);
});

test('縮小範圍，景點就不再歸在這一區', () => {
  const spots = [at('near', north(asakusa, 200), asakusa.lng), at('edge', north(asakusa, 800), asakusa.lng)];
  const count = (radius_m) => zoneBook(spots, [{ ...asakusa, radius_m }], () => false).spots('a').length;
  assert.deepEqual([count(900), count(500), count(100)], [2, 1, 0]);
});

test('現在想做什麼：類型改名時對不到也不報錯', () => {
  assert.equal(moodOf('飲食', '拉麵'), 'eat');
  assert.equal(moodOf('飲食', '咖啡廳'), 'cafe');
  assert.equal(moodOf('購物', ''), 'shop');
  assert.equal(moodOf('景點', '神社'), 'see');
  assert.equal(moodOf('美食', '拉麵'), null);
  assert.equal(moodOf('住宿', ''), null);
});

test('圓的四個端點離中心都是半徑', () => {
  for (const p of circleEdges(asakusa, 900)) assert.ok(Math.abs(between(asakusa, p) - 900) < 10);
});
