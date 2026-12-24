import test from 'node:test';
import assert from 'node:assert/strict';
import { pickPhotos } from '../../src/lib/photo-drop.ts';

const f = (name, type) => ({ name, type });
const jpg = f('a.jpg', 'image/jpeg');
const png = f('b.png', 'image/png');
const names = (r) => r.photos.map((x) => x.name);

test('多張：全部加入、順序不變、沒有提示', () => {
  const r = pickPhotos([jpg, png]);
  assert.deepEqual(names(r), ['a.jpg', 'b.png']);
  assert.equal(r.note, '');
});

test('不是照片、HEIC 不加入，其他照常', () => {
  const r = pickPhotos([f('票.pdf', 'application/pdf'), f('IMG_1.HEIC', ''), f('c.heic', 'image/heic'), jpg]);
  assert.deepEqual(names(r), ['a.jpg']);
  assert.match(r.note, /2 個檔案沒有加入：HEIC/);
  assert.match(r.note, /「票\.pdf」沒有加入：不是照片/);
});

test('資料夾或讀不到檔案', () => {
  assert.deepEqual(names(pickPhotos([f('資料夾', '')])), []);
  assert.match(pickPhotos([]).note, /讀不到/);
});
