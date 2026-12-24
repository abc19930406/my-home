import test from 'node:test';
import assert from 'node:assert/strict';
import { activeCategories, assetsIn, categoryIds, emptiedCategory, hasNewAssets, imagesOf, updatedText, reorder, deleteImpactText, moveChoices, routesByPair, validEmail } from '../../src/lib/trip/more.ts';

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
  assert.match(deleteImpactText({ ...base, notes: 2, target: null }), /2 則注意事項和附件會永久刪除/);
  assert.doesNotMatch(deleteImpactText({ ...base, spots: 0, items: 0, target: null }), /景點|收藏/);
});

test('協作者 Email 格式', () => {
  assert.ok(validEmail('a@b.co'));
  assert.ok(!validEmail('a@b'));
  assert.ok(!validEmail('a b@c.com'));
});

test('地鐵圖分類只取這一趟的', () => {
  const rows = [{ id: 1, trip_id: 'a', category: '東京' }, { id: 2, trip_id: 'b', category: '曼谷' }];
  assert.deepEqual([...activeCategories(rows, 'a')], ['東京']);
  assert.deepEqual([...activeCategories(rows, 'x')], []);
});

test('走法依起訖分組，方向不同算兩組，看不到景點的略過', () => {
  const r = (from, to) => ({ origin_spot_id: from, destination_spot_id: to, mode: '地鐵' });
  const pairs = routesByPair([r(1, 2), r(1, 2), r(2, 1), r(1, 9)], new Set(['1', '2']));
  assert.deepEqual(pairs.map((p) => [p.from, p.to, p.routes.length]), [['1', '2', 2], ['2', '1', 1]]);
});

test('調整國家順序：對調相鄰、重新編號、只回傳有變的', () => {
  const list = [{ id: 'a', sort_order: 0 }, { id: 'b', sort_order: 1 }, { id: 'c', sort_order: 5 }];
  assert.deepEqual(reorder(list, 'b', -1), [{ id: 'b', sort_order: 0 }, { id: 'a', sort_order: 1 }, { id: 'c', sort_order: 2 }]);
  assert.deepEqual(reorder(list, 'a', -1), []);
  assert.deepEqual(reorder(list, 'x', 1), []);
});

test('分類連同子分類', () => {
  const list = [{ id: 1, parent_id: null }, { id: 2, parent_id: 1 }, { id: 3, parent_id: null }];
  assert.deepEqual(categoryIds(list, '1'), ['1', '2']);
  assert.deepEqual(categoryIds(list, '2'), ['2']);
});

test('更新時間：今天只寫時間，其他天帶日期', () => {
  const at = new Date(2026, 11, 24, 9, 5).getTime();
  assert.equal(updatedText(at, new Date(2026, 11, 24, 23, 0).getTime()), '9:05 更新');
  assert.equal(updatedText(at, new Date(2026, 11, 25, 0, 1).getTime()), '12/24 9:05 更新');
  assert.equal(updatedText(0), '重新讀取最新內容');
});

test('網站新版：出現沒看過的檔名才算', () => {
  const page = (js, css) => `<link rel="stylesheet" href="/_astro/${css}.css"><script type="module" src="/_astro/${js}.js"></script>`;
  const now = [...assetsIn(page('a1', 'c1')), '/_astro/lazy.js'];
  assert.deepEqual(assetsIn(page('a1', 'c1')), ['/_astro/c1.css', '/_astro/a1.js']);
  assert.equal(hasNewAssets(now, assetsIn(page('a1', 'c1'))), false);
  assert.equal(hasNewAssets(now, assetsIn(page('a2', 'c1'))), true);
  assert.equal(hasNewAssets(now, assetsIn('<p>錯誤頁</p>')), false);
});

test('全部照片：舊資料只有封面、舊版改過封面或移除時以封面為準', () => {
  assert.deepEqual(imagesOf(null), []);
  assert.deepEqual(imagesOf({ image_url: 'a' }), ['a']);
  assert.deepEqual(imagesOf({ image_url: 'a', images: ['a', 'b'] }), ['a', 'b']);
  assert.deepEqual(imagesOf({ image_url: 'c', images: ['a', 'b'] }), ['c']);
  assert.deepEqual(imagesOf({ image_url: null, images: ['a'] }), []);
});

test('emptiedCategory：舊分類還有別的圖、沒改分類時不動引用', () => {
  const maps = [{ id: 1, category: '東京' }, { id: 2, category: '大阪' }, { id: 3, category: '大阪' }];
  assert.equal(emptiedCategory(maps, '1', '關東'), '東京');
  assert.equal(emptiedCategory(maps, '2', '關西'), null);
  assert.equal(emptiedCategory(maps, '1', '東京'), null);
  assert.equal(emptiedCategory(maps, '9', '東京'), null);
});
