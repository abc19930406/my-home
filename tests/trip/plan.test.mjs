// node --test "tests/trip/*.test.mjs"
// 座標都是公開地標或虛構點(本 repo 公開)。
import test from 'node:test';
import assert from 'node:assert/strict';
import { dateOfDay, formatStay, fullDate, moveItem, routeSegments, suggestNearby, todayDayNumber } from '../../src/lib/trip/plan.ts';

test('日期用當地日曆天，跨月跨年正確', () => {
  assert.equal(fullDate(dateOfDay('2026-12-23', 1)), '12/23（三）');
  assert.equal(fullDate(dateOfDay('2026-12-31', 2)), '1/1（五）');
  assert.equal(dateOfDay('', 1), null);
  assert.equal(dateOfDay(null, 1), null);
});

test('今天是第幾天', () => {
  const days = [1, 2, 3];
  // 深夜與清晨都算同一個當地日期
  assert.equal(todayDayNumber('2026-12-22', days, new Date(2026, 11, 23, 23, 59)), 2);
  assert.equal(todayDayNumber('2026-12-22', days, new Date(2026, 11, 23, 0, 0)), 2);
  assert.equal(todayDayNumber('2026-12-24', days, new Date(2026, 11, 23)), 0);
  assert.equal(todayDayNumber('2026-12-19', days, new Date(2026, 11, 23)), 0);
  assert.equal(todayDayNumber(undefined, days, new Date(2026, 11, 23)), 0);
});

test('整天路線分段：1、5、6、10 站', () => {
  const sizes = (n) => routeSegments(Array.from({ length: n }, (_, i) => i)).map((s) => s.length);
  assert.deepEqual(sizes(1), []);
  assert.deepEqual(sizes(5), [5]);
  assert.deepEqual(sizes(6), [5, 2]);
  assert.deepEqual(sizes(10), [5, 5, 2]);
  const ten = routeSegments(Array.from({ length: 10 }, (_, i) => i));
  assert.equal(ten[0].at(-1), ten[1][0]);
});

test('排序搬移', () => {
  assert.deepEqual(moveItem(['a', 'b', 'c', 'd'], 0, 2), ['b', 'c', 'a', 'd']);
  assert.deepEqual(moveItem(['a', 'b', 'c'], 2, 0), ['c', 'a', 'b']);
});

test('順路建議：範圍內、由近到遠、掛在最近的一站', () => {
  const stops = [{ id: 1, lat: 35.7148, lng: 139.7967 }, { id: 2, lat: 35.7101, lng: 139.8107 }];
  const places = [
    { id: 'far', lat: 35.6586, lng: 139.7454 },
    { id: 'near2', lat: 35.7105, lng: 139.8110 },
    { id: 'near1', lat: 35.7160, lng: 139.7970 },
  ];
  const out = suggestNearby(stops, places);
  assert.deepEqual(out.map((x) => [x.item.id, x.after.id]), [['near2', 2], ['near1', 1]]);
  assert.deepEqual(suggestNearby([], places), []);
});

test('停留時間', () => {
  assert.equal(formatStay(45), '45 分');
  assert.equal(formatStay(60), '1 小時');
  assert.equal(formatStay(90), '1.5 小時');
});
