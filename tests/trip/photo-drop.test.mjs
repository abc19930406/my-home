import test from 'node:test';
import assert from 'node:assert/strict';
import { fileTypeOf, pickFiles, pickPhotos } from '../../src/lib/photo-drop.ts';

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

test('附件：文件與圖片都收，格式看副檔名', () => {
  const file = (name, type = '', size = 100) => ({ name, type, size });
  const r = pickFiles([file('保單.PDF'), file('表.xlsx'), file('a.jpg', 'image/jpeg'), file('壞.exe'), file('b.heic'), file('大.pdf', 'application/pdf', 21 * 1024 * 1024), file('空.txt', 'text/plain', 0)]);
  assert.deepEqual(names(r), ['保單.PDF', '表.xlsx', 'a.jpg']);
  assert.match(r.note, /「壞\.exe」沒有加入：只能放/);
  assert.match(r.note, /「b\.heic」沒有加入：HEIC/);
  assert.match(r.note, /「大\.pdf」沒有加入：超過 20MB/);
  assert.match(r.note, /「空\.txt」沒有加入：檔案是空的/);
  assert.equal(fileTypeOf({ name: '網頁.html', type: 'application/pdf' }), null); // 不能冒充
  assert.deepEqual(fileTypeOf({ name: '掃描', type: 'application/pdf' }), { ext: 'pdf', type: 'application/pdf' });
});
