import test from 'node:test';
import assert from 'node:assert/strict';
import { isHostTrip, isMine, sameOwner } from '../../src/lib/trip/own-trip.ts';
import { canEditTrip, canMarkIn, canOwnTrip, GUEST, keepsOwnVisits, resolveIdentity } from '../../src/lib/trip/permissions.ts';
import { tracksOwn } from '../../src/lib/trip/marks.ts';
import { moveChoices } from '../../src/lib/trip/more.ts';
import { initialSelection, nextSortOrder, openingTrip } from '../../src/lib/trip-order.ts';

const base = { userId: 'u', email: 'mei@example.test', adminEmail: 'admin@example.test', allowed: false, tripPermissions: [], countryIds: [] };
const who = {
  admin: resolveIdentity({ ...base, email: 'admin@example.test' }),
  editor: resolveIdentity({ ...base, email: 'ed@example.test', tripPermissions: [{ trip_id: 'host', can_edit_itinerary: true }] }),
  shopper: resolveIdentity({ ...base, email: 'shop@example.test', countryIds: ['jp'] }),
  mei: resolveIdentity({ ...base, email: 'Mei@example.test', allowed: true }), // 主人，信箱大小寫不影響
  zhe: resolveIdentity({ ...base, email: 'zhe@example.test', allowed: true }),
  removed: resolveIdentity(base), // 主人被移出名單
  guest: GUEST,
};
const host = { id: 'host', country_id: 'jp' };
const own = { id: 'own', country_id: 'jp', owner_email: 'mei@example.test', share_with_host: true };
const can = (fn, trip) => Object.keys(who).filter((k) => fn(who[k], trip));

test('站長的行程：和沒有主人欄位時一樣', () => {
  for (const trip of [host, { ...host, owner_email: null }]) {
    assert.deepEqual(can(canEditTrip, trip), ['admin', 'editor']);
    assert.deepEqual(can(canOwnTrip, trip), ['admin']);
    assert.deepEqual(can(canMarkIn, trip), ['admin', 'editor', 'shopper', 'mei', 'zhe']);
    assert.deepEqual(can(keepsOwnVisits, trip), ['shopper', 'mei', 'zhe']);
  }
});

test('朋友的行程：只有本人能改，站長就算看得到也不行', () => {
  for (const fn of [canEditTrip, canOwnTrip, canMarkIn]) assert.deepEqual(can(fn, own), ['mei']);
  assert.deepEqual(can((i, t) => tracksOwn(i, t, null), own), []); // 去過用景點上的紀錄
  // 協作者授權指到朋友的行程也沒有用
  const sneaky = resolveIdentity({ ...base, email: 'ed@example.test', allowed: true, tripPermissions: [{ trip_id: 'own', can_edit_itinerary: true }] });
  assert.ok(!canEditTrip(sneaky, own));
});

test('主人的判斷', () => {
  assert.ok(isHostTrip(host) && isHostTrip(null) && !isHostTrip(own));
  assert.ok(isMine(who.mei, own) && isMine(who.removed, own) && !isMine(who.zhe, own) && !isMine(who.mei, host) && !isMine(GUEST, own));
  assert.ok(sameOwner(host, { owner_email: null }) && sameOwner(null, host) && !sameOwner(host, own));
});

test('預設、順序、搬移都不混到別人的行程', () => {
  const countries = [{ id: 'jp' }, { id: 'th' }];
  assert.equal(initialSelection([own, host], countries).tripId, 'host');
  assert.equal(initialSelection([own], countries).tripId, null);
  assert.equal(openingTrip([own, host], 'jp').id, 'host');
  const list = [{ ...host, sort_order: 2 }, { ...own, sort_order: 7 }];
  assert.equal(nextSortOrder(list, 'jp'), 3);
  assert.equal(nextSortOrder(list, 'jp', 'mei@example.test'), 8);
  const second = { ...own, id: 'own2' };
  assert.deepEqual(moveChoices([host, own, second], 'own').map((t) => t.id), ['own2']);
  assert.deepEqual(moveChoices([host, own], 'host'), []);
});
