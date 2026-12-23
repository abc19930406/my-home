import test from 'node:test';
import assert from 'node:assert/strict';
import { deleteImpactText, moveChoices, validEmail } from '../../src/lib/trip/more.ts';

const trips = [
  { id: 'a', name: '泰國', country_id: 'th' },
  { id: 'b', name: '東京', country_id: 'jp' },
  { id: 'c', name: '沖繩', country_id: 'jp' },
];

test('刪行程的搬移目標：不含自己，同國家排前面', () => {
  assert.deepEqual(moveChoices(trips, 'b').map((t) => t.id), ['c', 'a']);
  assert.deepEqual(moveChoices(trips, 'a').map((t) => t.id), ['b', 'c']);
  assert.deepEqual(moveChoices([trips[0]], 'a'), []);
});

test('刪行程確認文字寫出景點的去向', () => {
  const base = { days: 5, stops: 8, spots: 3, items: 2 };
  assert.match(deleteImpactText({ ...base, target: '沖繩' }), /5 天、8 站.*2 樣收藏退回一般收藏。3 個景點搬到「沖繩」/);
  assert.match(deleteImpactText({ ...base, target: null }), /3 個景點會永久刪除/);
  assert.doesNotMatch(deleteImpactText({ ...base, spots: 0, items: 0, target: null }), /景點|收藏/);
});

test('協作者 Email 格式', () => {
  assert.ok(validEmail('a@b.co'));
  assert.ok(!validEmail('a@b'));
  assert.ok(!validEmail('a b@c.com'));
});
