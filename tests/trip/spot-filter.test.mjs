import test from 'node:test';
import assert from 'node:assert/strict';
import { countActiveFilters, filterSpots, groupSpots, MUST, NO_FILTERS, NO_TYPE, pickable, splitForMap } from '../../src/lib/trip/spot-filter.ts';

const spot = (id, extra = {}) => ({ id, trip_id: 't', name: `店${id}`, lat: 35, lng: 139, status: 'want', ...extra });
const spots = [
  spot('1', { spot_type_id: 'food', note: '必吃拉麵' }),
  spot('2', { spot_type_id: 'shop', chain: true }),
  spot('3', { status: 'visited' }),
  spot('4', { spot_type_id: 'shop', chain: true, scheduled: true, lat: null }),
];
const info = {
  area: (s) => (s.id === '3' ? '其他地區' : '台東區'),
  typeLabel: (s) => s.spot_type_id || '未分類',
  subLabel: () => '',
  isScheduled: (s) => !!s.scheduled,
  isPlanned: (s) => !!s.scheduled || !!s.covered,
  zone: (s) => s.zone ?? '',
  isChain: (s) => !!s.chain,
  isMust: (s) => !!s.must,
  status: (s) => s.status || 'want',
};
const ids = (list) => list.map((s) => s.id);
const run = (f) => ids(filterSpots(spots, { ...NO_FILTERS, ...f }, info));

test('預設只看想去', () => assert.deepEqual(run({}), ['1', '2', '4']));
test('類型、未分類、已排', () => {
  assert.deepEqual(run({ typeId: 'shop' }), ['2', '4']);
  assert.deepEqual(run({ typeId: NO_TYPE, status: 'all' }), ['3']);
  assert.deepEqual(run({ scheduled: 'in' }), ['4']);
  assert.deepEqual(run({ scheduled: 'out' }), ['1', '2']);
});
test('搜尋忽略其他篩選', () => {
  assert.deepEqual(run({ q: '拉麵', typeId: 'shop' }), ['1']);
  assert.deepEqual(run({ q: '店3' }), ['3']);
});
test('已套用的篩選數', () => assert.equal(countActiveFilters({ ...NO_FILTERS, status: 'all', area: '台東區' }), 2));
test('地圖：連鎖店預設不標，沒座標的不算', () => {
  const base = { showChain: false, searching: false, currentId: null };
  const hidden = splitForMap(spots, info, base);
  assert.deepEqual([ids(hidden.shown), hidden.hiddenChains], [['1', '3'], 1]);
  assert.equal(splitForMap(spots, info, { ...base, searching: true }).hiddenChains, 0);
  assert.equal(splitForMap(spots, info, { ...base, currentId: '2' }).hiddenChains, 0);
});
test('分組：多到少，其他地區最後', () => {
  assert.deepEqual(groupSpots(spots, 'area', info).map((g) => [g[0], g[1].length]), [['台東區', 3], ['其他地區', 1]]);
  assert.equal(groupSpots(spots, 'sub', info)[0][0], 'shop（沒選子類型）');
});
test('從地圖挑：去過的、當天已有的、沒座標的不列；連鎖店看開關，排過別天的照列', () => {
  const list = [...spots, spot('5', { scheduled: true }), spot('6', { chain: true, scheduled: true })];
  assert.deepEqual(ids(pickable(list, new Set(), info, false)), ['1', '5', '6']);
  assert.deepEqual(ids(pickable(list, new Set(['1', '6']), info, true)), ['2', '5']);
});
test('我的必去：可篩選，同一組裡排前面，其他維持原順序', () => {
  const list = [spot('a'), spot('b', { must: true }), spot('c', { status: 'visited', must: true }), spot('d'), spot('e', { must: true })];
  assert.deepEqual(ids(filterSpots(list, { ...NO_FILTERS, typeId: MUST }, info)), ['b', 'e']);
  assert.deepEqual(ids(filterSpots(list, { ...NO_FILTERS, typeId: MUST, status: 'all' }, info)), ['b', 'c', 'e']);
  assert.deepEqual(ids(groupSpots(list, 'area', info)[0][1]), ['b', 'c', 'e', 'a', 'd']);
});

test('依商圈分組，不在商圈裡的固定最後；已排商圈裡的視為有安排', () => {
  const list = [{ id: 1, name: 'a' }, { id: 2, name: 'b' }, { id: 3, name: 'c', zone: '淺草', covered: true }];
  assert.deepEqual(groupSpots(list, 'zone', info).map(([k, v]) => [k, v.length]), [['淺草', 1], ['不在商圈裡', 2]]);
  assert.deepEqual(filterSpots(list, { ...NO_FILTERS, scheduled: 'out' }, info).map((s) => s.id), [1, 2]);
  assert.deepEqual(filterSpots(list, { ...NO_FILTERS, scheduled: 'in' }, info).map((s) => s.id), [3]);
});
