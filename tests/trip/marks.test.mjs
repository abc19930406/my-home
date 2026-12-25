import test from 'node:test';
import assert from 'node:assert/strict';
import { myMark, myMustIds, othersWhoWant } from '../../src/lib/trip/marks.ts';
import { canMark, canMarkIn, GUEST, resolveIdentity } from '../../src/lib/trip/permissions.ts';

const mark = (user, spot, extra = {}) => ({ user_id: user, spot_id: spot, user_email: `${user}@example.test`, is_must: true, ...extra });
const marks = [mark('me', 's1'), mark('mei', 's1'), mark('zhe', 's1'), mark('mei', 's2', { is_must: false, visited_at: 'x' })];

test('自己標的', () => {
  assert.equal(myMark(marks, 's1', 'me').user_id, 'me');
  assert.equal(myMark(marks, 's2', 'me'), null);
  assert.equal(myMark(marks, 's1', null), null);
  assert.equal(myMark(null, 's1', 'me'), null);
  assert.deepEqual([...myMustIds(marks, 'mei')], ['s1']); // 只有去過的不算必去
  assert.equal(myMustIds(marks, null).size, 0);
});

test('誰也想去：不含自己，沒有顯示名稱用 @ 前面', () => {
  assert.deepEqual(othersWhoWant(marks, 's1', 'me', { 'mei@example.test': '小美' }), ['小美', 'zhe']);
  assert.deepEqual(othersWhoWant(marks, 's2', 'me', {}), []);
});

test('誰可以標必去', () => {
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
  const t1 = { id: 't1', country_id: 'jp' };
  const t2 = { id: 't2', country_id: 'kr' };
  const can = (trip) => Object.keys(who).filter((k) => canMarkIn(who[k], trip));
  assert.deepEqual(can(t1), ['admin', 'editor', 'helper', 'shopper', 'friend']);
  assert.deepEqual(can(t2), ['admin', 'friend']);
  // 不公開的景點只有能編輯那一趟的人能標
  const lodging = { trip_id: 't1', is_private: true };
  assert.deepEqual(Object.keys(who).filter((k) => canMark(who[k], lodging, t1)), ['admin', 'editor']);
});
