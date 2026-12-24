import test from 'node:test';
import assert from 'node:assert/strict';
import { clampView, FIT, fitSize, MAX_SCALE, zoomAt } from '../../src/lib/trip/photo-zoom.ts';

const stage = { width: 400, height: 800 };
const fit = fitSize({ width: 800, height: 400 }, stage); // 橫的照片

test('等比例塞進畫面，小圖也放到滿', () => {
  assert.deepEqual(fit, { width: 400, height: 200 });
  assert.deepEqual(fitSize({ width: 40, height: 80 }, stage), stage);
  assert.deepEqual(fitSize({ width: 0, height: 0 }, stage), stage);
});

test('沒放大時一定置中，縮放有上下限', () => {
  assert.deepEqual(clampView({ scale: 0.3, x: 90, y: -50 }, fit, stage), FIT);
  assert.equal(clampView({ scale: 99, x: 0, y: 0 }, fit, stage).scale, MAX_SCALE);
});

test('放大後只能拖到邊緣，比畫面矮的方向維持置中', () => {
  assert.deepEqual(clampView({ scale: 2, x: 999, y: 999 }, fit, stage), { scale: 2, x: 200, y: 0 });
});

test('放大時手指下的那一點不動', () => {
  const point = { x: 100, y: 40 };
  const v = zoomAt({ scale: 1, x: 0, y: 0 }, 2.5, point);
  assert.deepEqual([(point.x - v.x) / v.scale, (point.y - v.y) / v.scale], [100, 40]);
});
