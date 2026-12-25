import test from 'node:test';
import assert from 'node:assert/strict';
import { canStartOwn, isGiven, isHostTrip, isMine, sameOwner, tripToOpen, whoSees, withoutTrips } from '../../src/lib/trip/own-trip.ts';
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

test('誰能開自己的行程：只有朋友名單上的人', () => {
  assert.deepEqual(Object.keys(who).filter((k) => canStartOwn(who[k])), ['mei', 'zhe']);
  assert.equal(whoSees(host, '只有站長'), '只有站長');
  assert.equal(whoSees(own, '只有站長'), '網站上只有你看得到');
});

test('先開哪一趟：上次開的 → 自己最新的 → 站長的預設', () => {
  const countries = [{ id: 'jp', name: '日本' }];
  const older = { ...own, id: 'old', created_at: '2026-12-01' };
  const newer = { ...own, id: 'new', created_at: '2026-12-20' };
  const list = [host, newer, older];
  assert.equal(tripToOpen(true, list, countries, 'old'), 'old');
  assert.equal(tripToOpen(true, list, countries, 'host'), 'host');
  assert.equal(tripToOpen(true, list, countries, '已刪除'), 'new');
  assert.equal(tripToOpen(true, [host], countries, null), 'host');
  assert.equal(tripToOpen(false, list, countries, 'old'), 'host'); // 站長、訪客不看上次開的
  assert.equal(tripToOpen(true, [], countries, null), null);
});

test('離線備存：拿掉一趟時，底下的資料一起拿掉', () => {
  const data = {
    countries: [], types: [], subtypes: [], zones: [{ id: 'z' }], shelf: null, marks: null,
    trips: [host, own],
    spots: [{ id: 'a', trip_id: 'host' }, { id: 'b', trip_id: 'own' }, { id: 'c', trip_id: null }],
    days: [{ id: 'd1', trip_id: 'host' }, { id: 'd2', trip_id: 'own' }],
    daySpots: [{ id: 1, day_id: 'd1', spot_id: 'a' }, { id: 2, day_id: 'd2', zone_id: 'z' }],
    routes: [{ origin_spot_id: 'a', destination_spot_id: 'a' }, { origin_spot_id: 'b', destination_spot_id: 'b' }],
    schedules: { host: '2027-01-01', own: '2027-02-01' },
    notes: [{ id: 'n', trip_id: 'own' }],
    resources: { coupons: [], maps: [], tripCategories: [{ trip_id: 'own' }, { trip_id: 'host' }] },
  };
  const left = withoutTrips(data, (t) => !isHostTrip(t));
  assert.ok(!JSON.stringify({ ...left, zones: [] }).includes('"own"') && !JSON.stringify(left).includes('"b"'));
  assert.deepEqual([left.spots.length, left.days.length, left.daySpots.length, left.routes.length, left.notes.length, left.resources.tripCategories.length], [2, 1, 1, 1, 0, 1]);
  assert.equal(withoutTrips(data, () => false), data);
});

test('還沒打開過的「站長給的」最先開，自己複製的不算', () => {
  const countries = [{ id: 'jp', name: '日本' }];
  const mine = { ...own, id: 'mine', created_at: '2026-12-26', copied_from: 'host', copy_batch: null };
  const gift1 = { ...own, id: 'g1', created_at: '2026-12-20', copy_batch: 'b1' };
  const gift2 = { ...own, id: 'g2', created_at: '2026-12-21', copy_batch: 'b2' };
  const list = [host, mine, gift1, gift2];
  assert.deepEqual(list.map(isGiven), [false, false, true, true]);
  assert.equal(isGiven({ ...host, copy_batch: 'x' }), false);
  assert.equal(tripToOpen(true, list, countries, 'mine', []), 'g2');
  assert.equal(tripToOpen(true, list, countries, 'mine', ['g2']), 'g1');
  assert.equal(tripToOpen(true, list, countries, 'mine', ['g1', 'g2']), 'mine');
  assert.equal(tripToOpen(false, list, countries, null, []), 'host');
});
