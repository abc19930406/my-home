import test from 'node:test';
import assert from 'node:assert/strict';
import { FIRST, metersTo, nearestFirst, placement } from '../../src/lib/trip/here.ts';

const zone = { id: 'z', country_id: 'jp', name: '淺草', lat: 35.7125, lng: 139.7955, radius_m: 900 };
const north = (meters) => ({ lat: zone.lat + meters / 111195, lng: zone.lng });
const kind = (meters, accuracy = 20) => placement({ at: north(meters), accuracy }, zone).kind;

test('離邊緣 1.5 公里以內才依距離排', () => {
  assert.equal(kind(0), 'near');
  assert.equal(kind(2390), 'near');
  assert.equal(kind(2410), 'far');
  assert.equal(placement({ at: north(500), accuracy: 20 }, zone).outside, 0); // 在範圍裡
  assert.ok(Math.abs(placement({ at: north(12900), accuracy: 20 }, zone).outside - 12000) < 20);
});

test('誤差太大不排；再大也確定很遠時照樣說很遠', () => {
  assert.equal(kind(0, 1000), 'near');
  assert.equal(kind(0, 3000), 'coarse');
  assert.equal(kind(4000, 3000), 'coarse');
  assert.equal(kind(2000000, 3000), 'far');
});

test('近到遠，不改動原本的陣列；沒有座標的排最後', () => {
  const spots = [{ id: 'far', ...north(800) }, { id: 'none', lat: null, lng: null }, { id: 'near', ...north(100) }];
  assert.deepEqual(nearestFirst(spots, north(0)).map((s) => s.id), ['near', 'far', 'none']);
  assert.equal(spots[0].id, 'far');
  assert.ok(Math.abs(metersTo(north(0), spots[2]) - 100) < 1);
  assert.equal(FIRST, 6);
});
