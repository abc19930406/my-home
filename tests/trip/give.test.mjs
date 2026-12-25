// 複製給朋友：會給哪些景點要和資料庫的 copy_trip 一致
import assert from 'node:assert/strict';
import test from 'node:test';
import { giveMessage, resultText, spotsToGive } from '../../src/lib/trip/give-rules.ts';

const data = {
  spots: [
    { id: 'a', trip_id: 't' },
    { id: 'b', trip_id: 't' },
    { id: 'c', trip_id: 't' },
    { id: 'room', trip_id: 't', is_private: true },
    { id: 'x', trip_id: 'other' },
  ],
  days: [{ id: 'd1', trip_id: 't' }, { id: 'd9', trip_id: 'other' }],
  daySpots: [
    { day_id: 'd1', spot_id: 'b' },
    { day_id: 'd1', spot_id: 'room' },
    { day_id: 'd1', spot_id: null, zone_id: 'z' },
    { day_id: 'd9', spot_id: 'c' },
  ],
};
const must = new Set(['a', 'room', 'x']);
const ids = (choice) => spotsToGive('t', data, must, choice).map((s) => s.id).join();

test('不公開的一律不給，也不會給到別趟的', () => {
  assert.equal(ids({}), 'a,b,c');
  assert.equal(ids({ ids: new Set(['c', 'room', 'x']) }), 'c');
  assert.equal(ids({ ids: new Set(['room']) }), '');
});

test('只給必去；一起給天數時，排進這一趟的點也要給', () => {
  assert.equal(ids({ onlyMust: true }), 'a');
  assert.equal(ids({ onlyMust: true, days: true }), 'a,b');
});

test('完成畫面的文字', () => {
  const row = { is_new: true, spot_count: 303, day_count: 6 };
  assert.equal(resultText('小美', row), '小美：拿到 303 個景點、6 天安排');
  assert.equal(resultText('小美', { ...row, day_count: 0 }), '小美：拿到 303 個景點');
  assert.equal(resultText('小美', { is_new: false, spot_count: 1, day_count: 0 }), '小美：補了 1 個景點');
  assert.equal(resultText('小美', { is_new: false, spot_count: 0, day_count: 0 }), '小美：沒有新的景點要補');
  assert.match(giveMessage('東京行', true, 'https://x/trip'), /「東京行」的行程.*\n.*Google 登入.*\nhttps:\/\/x\/trip$/);
});
