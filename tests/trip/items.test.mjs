import test from 'node:test';
import assert from 'node:assert/strict';
import { categoryLabel, filterItems, groupByCategory, inScope, myQty, needQty, scopeCountry } from '../../src/lib/trip/items.ts';
import { canAddItem, canEditItem, canWish, GUEST, resolveIdentity } from '../../src/lib/trip/permissions.ts';

const cats = [
  { id: 1, name: '零食', parent_id: null },
  { id: 2, name: '7-11', parent_id: 1 },
  { id: 3, name: '藥妝', parent_id: null },
];
const items = [
  { id: 10, name: '布丁', category_id: 2, country_id: 'jp', trip_id: null, note: '冷藏' },
  { id: 11, name: '洋芋片', category_id: 1, country_id: 'jp', trip_id: 't1' },
  { id: 12, name: '眼藥水', category_id: 3, country_id: 'jp', trip_id: 't2', note: '網友推薦' },
  { id: 13, name: '泰奶', category_id: null, country_id: 'th', trip_id: null },
];
const ids = (list) => list.map((i) => i.id);
const filters = { scope: 'trip', q: '', cat: '', sub: '', recommend: false };

test('範圍：這趟＋一般、這國全部、只看一般、其他國家', () => {
  assert.deepEqual(ids(inScope(items, 'trip', 't1', 'jp')), [10, 11]);
  assert.deepEqual(ids(inScope(items, 'all', 't1', 'jp')), [10, 11, 12]);
  assert.deepEqual(ids(inScope(items, 'general', 't1', 'jp')), [10]);
  assert.deepEqual(ids(inScope(items, 'c:th', 't1', 'jp')), [13]);
  assert.equal(scopeCountry('c:th', 'jp'), 'th');
});

test('分類、子分類、搜尋、網友推薦', () => {
  assert.deepEqual(ids(filterItems(items, { ...filters, cat: '1' }, cats)), [10, 11]);
  assert.deepEqual(ids(filterItems(items, { ...filters, cat: '1', sub: '2' }, cats)), [10]);
  assert.deepEqual(ids(filterItems(items, { ...filters, q: '冷藏' }, cats)), [10]);
  assert.deepEqual(ids(filterItems(items, { ...filters, recommend: true }, cats)), [12]);
  assert.equal(categoryLabel(cats, 2), '零食・7-11');
  assert.equal(categoryLabel(cats, null), '未分類');
  assert.deepEqual(groupByCategory(items, cats).map(([k, v]) => [k, v.length]), [['零食・7-11', 1], ['零食', 1], ['藥妝', 1], ['未分類', 1]]);
});

test('想買數量：站長記在品項上，朋友記在清單裡', () => {
  const item = { id: 10, owner_wishlist: true, owner_quantity: 2 };
  const wishes = [
    { japan_item_id: 10, user_id: 'a', quantity: 3 },
    { japan_item_id: 10, user_id: 'b', quantity: null },
  ];
  const admin = { userId: 'me', isAdmin: true };
  assert.equal(myQty(item, wishes, admin), 2);
  assert.equal(needQty(item, wishes, admin, 'all'), 6);
  assert.equal(needQty(item, wishes, admin, 'a'), 3);
  // 朋友只看得到自己的數量，切換參數對他們沒有作用
  assert.equal(needQty(item, wishes, { userId: 'b', isAdmin: false }, 'all'), 1);
  assert.equal(myQty(item, wishes, { userId: 'c', isAdmin: false }), 0);
});

const who = (extra) => resolveIdentity({ userId: 'u', email: 'u@example.com', adminEmail: 'boss@example.com', allowed: false, tripPermissions: [], countryIds: [], ...extra });

test('收藏權限照規格第 7 章', () => {
  const general = { country_id: 'jp', trip_id: null, created_by: 'x' };
  const ofTrip = { country_id: 'jp', trip_id: 't1', created_by: 'u' };
  const admin = who({ email: 'boss@example.com' });
  const friend = who({ allowed: true });
  const editor = who({ tripPermissions: [{ trip_id: 't1', can_edit_wishlist: true }] });
  const shopper = who({ countryIds: ['jp'] });

  assert.equal(canWish(GUEST, general), false);
  assert.deepEqual([admin, friend, editor, shopper].map((i) => canWish(i, general)), [true, true, false, true]);
  // 朋友名單上的人，限定某趟行程的品項也能標；不在名單的行程協作者只限自己那趟
  assert.deepEqual([admin, friend, editor, shopper].map((i) => canWish(i, ofTrip)), [true, true, true, true]);
  assert.equal(canWish(editor, { ...ofTrip, trip_id: 't2' }), false);
  assert.equal(canWish(who({}), ofTrip), false); // 登入了但不在名單
  assert.deepEqual([admin, friend, editor, shopper].map((i) => canAddItem(i, 'jp')), [true, false, false, true]);
  assert.equal(canAddItem(shopper, 'th'), false);
  assert.equal(canEditItem(shopper, ofTrip), true);
  assert.equal(canEditItem(shopper, general), false); // 別人加的
  assert.equal(canEditItem(friend, ofTrip), false);
  assert.equal(canEditItem(admin, general), true);
});
