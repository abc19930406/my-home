import test from 'node:test';
import assert from 'node:assert/strict';
import { myMarks, myMustIds, othersWhoWant, statusFor, tracksOwn } from '../../src/lib/trip/marks.ts';
import { canMark, canMarkIn, GUEST, resolveIdentity } from '../../src/lib/trip/permissions.ts';

const mark = (user, spot, extra = {}) => ({ user_id: user, spot_id: spot, user_email: `${user}@example.test`, is_must: true, ...extra });
const marks = [mark('me', 's1'), mark('mei', 's1'), mark('zhe', 's1'), mark('mei', 's2', { is_must: false, visited_at: 'x' })];

test('自己標的', () => {
  assert.equal(myMarks(marks, 'me').get('s1').user_id, 'me');
  assert.equal(myMarks(marks, 'me').has('s2'), false);
  assert.equal(myMarks(marks, null).size, 0);
  assert.equal(myMarks(null, 'me').size, 0);
  assert.deepEqual([...myMustIds(marks, 'mei')], ['s1']); // 只有去過的不算必去
  assert.equal(myMustIds(marks, null).size, 0);
});

test('誰也想去：不含自己，沒有顯示名稱用 @ 前面', () => {
  assert.deepEqual(othersWhoWant(marks, 's1', 'me', { 'mei@example.test': '小美' }), ['小美', 'zhe']);
  assert.deepEqual(othersWhoWant(marks, 's2', 'me', {}), []);
});

const base = { userId: 'u', email: 'u@example.test', adminEmail: 'admin@example.test', allowed: false, tripPermissions: [], countryIds: [] };
const who = {
  admin: resolveIdentity({ ...base, email: 'admin@example.test' }),
  editor: resolveIdentity({ ...base, tripPermissions: [{ trip_id: 't1', can_edit_itinerary: true }] }),
  helper: resolveIdentity({ ...base, tripPermissions: [{ trip_id: 't1' }] }),
  shopper: resolveIdentity({ ...base, countryIds: ['jp'] }),
  friend: resolveIdentity({ ...base, allowed: true }),
  stranger: resolveIdentity(base),
  guest: GUEST,
};

test('誰可以標必去', () => {
  const t1 = { id: 't1', country_id: 'jp' };
  const t2 = { id: 't2', country_id: 'kr' };
  const can = (trip) => Object.keys(who).filter((k) => canMarkIn(who[k], trip));
  assert.deepEqual(can(t1), ['admin', 'editor', 'helper', 'shopper', 'friend']);
  assert.deepEqual(can(t2), ['admin', 'friend']);
  // 不公開的景點只有能編輯那一趟的人能標
  const lodging = { trip_id: 't1', is_private: true };
  assert.deepEqual(Object.keys(who).filter((k) => canMark(who[k], lodging, t1)), ['admin', 'editor']);
});

test('去過記在哪裡：可編輯的人共用，能標的人各記各的，其他人看共用的', () => {
  const t1 = { id: 't1', country_id: 'jp' };
  const t2 = { id: 't2', country_id: 'kr' };
  const own = (trip, mine = null) => Object.keys(who).filter((k) => tracksOwn(who[k], { trip_id: trip.id }, trip, mine));
  assert.deepEqual(own(t1), ['helper', 'shopper', 'friend']);
  // 沒被授權的行程不能標，和訪客一樣看共用的
  assert.deepEqual(own(t2), ['friend']);
  // 權限被收回後，自己標過的仍看得到
  assert.equal(tracksOwn(who.stranger, { trip_id: 't1' }, t1, mark('u', 's1', { visited_at: 'x' })), true);
});

test('看到的去過：朋友不受站長影響，沒讀到標記時當成想去', () => {
  const shared = { status: 'visited' };
  const mine = mark('u', 's1', { is_must: false, visited_at: 'x' });
  assert.equal(statusFor(false, shared, null), 'visited');
  assert.equal(statusFor(false, {}, mine), 'want');
  assert.equal(statusFor(true, shared, null), 'want');
  assert.equal(statusFor(true, shared, mark('u', 's1')), 'want'); // 只標了必去
  assert.equal(statusFor(true, { status: 'want' }, mine), 'visited');
});
