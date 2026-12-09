const test = require('node:test');
const assert = require('node:assert/strict');
const { load, plain } = require('./load');

const V = load(['names.js', 'research.js', 'i18n.js', 'lich.js']).WFLich.valence;
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' ≠ ' + b);

test('轉嫁融合：較高的加成 × 1.1', () => {
  near(V.fuse(40, 30), 44);
  near(V.fuse(30, 40), 44); // 誰是主武器都一樣
  near(V.fuse(44, 25), 48.4);
});

test('轉嫁融合：算出來 ≥ 58% 進位成 60%，超過上限也是 60%', () => {
  assert.equal(V.fuse(53, 25), 60); // 58.3
  assert.equal(V.fuse(60, 60), 60);
  near(V.fuse(52, 25), 57.2); // 不到 58，不進位
});

test('材料至少 52.8% 才能一次融合到 60%', () => {
  assert.equal(V.minDonor(), 52.8);
  assert.equal(V.fuse(25, 52.8), 60);
  assert.ok(V.fuse(25, 52.7) < 60);
});

test('連續融合路線：用同樣的材料融合到 60%', () => {
  assert.deepEqual(plain(V.chain(40, 40)).map((x) => Math.round(x * 10) / 10), [44, 48.4, 53.2, 60]);
  assert.deepEqual(plain(V.chain(60, 30)), []);
});
