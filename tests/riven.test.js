const test = require('node:test');
const assert = require('node:assert/strict');
const { load, plain } = require('./load');

const win = load(['riven.js']);
const V = win.WFRiven;
const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, a + ' ≠ ' + b);

const CC = { tag: 'WeaponCritChanceMod', base8: 149.994, unit: '%', reverse: false };
const MS = { tag: 'WeaponFireIterationsMod', base8: 90, unit: '%', reverse: false };
const DMG = { tag: 'WeaponDamageAmountMod', base8: 164.9997, unit: '%', reverse: false };
const RECOIL = { tag: 'WeaponRecoilReductionMod', base8: -90, unit: '%', reverse: false };
const AMMOEFF = { tag: 'WeaponAmmoEfficiency', base8: -45, unit: '%', reverse: true, spliced: true };
const CORPUS = { tag: 'WeaponFactionDamageCorpus', base8: 0.45, unit: 'x', reverse: false };
const WPD = { tag: 'WeaponWeakpointDamage', base8: 225, unit: '%', reverse: false, spliced: true };
const TYPE = {
  stats: [CC, MS, DMG, RECOIL, AMMOEFF, CORPUS, WPD],
  recipes: [{ a: 'WeaponDamageAmountMod', b: 'WeaponFireIterationsMod', out: 'WeaponWeakpointDamage' }],
};

test('L：各種正負詞條組合的倍率', () => {
  assert.deepEqual(plain(V.L(2, 0)), { pos: 0.99, neg: 0 });
  assert.deepEqual(plain(V.L(3, 1)), { pos: 0.9375, neg: -0.75 });
  assert.deepEqual(plain(V.L(2, 1)), { pos: 1.2375, neg: -0.495 });
  assert.equal(V.L(1, 0), null);
});

test('範圍：8 級步槍暴擊（2 正）＝ 基礎 × 1.2 × 0.99 × 0.9～1.1', () => {
  const r = V.range(CC, 8, 2, 0, false);
  near(r.lo, 149.994 * 1.2 * 0.99 * 0.9);
  near(r.hi, 149.994 * 1.2 * 0.99 * 1.1);
});

test('範圍：等級越低數值越低（0 級 ＝ 8 級的 1/9）', () => {
  near(V.range(CC, 0, 2, 0, false).hi, V.range(CC, 8, 2, 0, false).hi / 9);
});

test('負面詞條：後坐力當負面時數值為正（增加後坐力），一般詞條當負面時為負', () => {
  const r = V.range(RECOIL, 8, 3, 1, true);
  near(r.hi, -90 * 1.2 * -0.75 * 1.1);
  assert.ok(r.hi > 0);
  assert.ok(V.range(CC, 8, 3, 1, true).hi < 0);
});

test('反轉符號：彈藥效率正面顯示為正值，輸入 +45 可算出位置', () => {
  const r = V.range(AMMOEFF, 8, 2, 0, false);
  assert.ok(r.lo > 0 && r.hi > 0);
  const mid = 45 * 1.2 * 0.99;
  near(V.position(AMMOEFF, 8, 2, 0, false, mid).u, 0.5);
});

test('陣營傷害顯示為倍率 ×(1＋v)', () => {
  const r = V.range(CORPUS, 8, 2, 0, false);
  near(r.hi, 1 + 0.45 * 1.2 * 0.99 * 1.1);
  near(V.fromDisplay(CORPUS, 1.45), 0.45);
  const curse = V.range(CORPUS, 8, 2, 1, true);
  assert.ok(curse.hi < 1);
});

test('位置：中間值 0.5、上下限 0/1、超出範圍 ok=false；負面詞條打正數也能算', () => {
  const mid = 149.994 * 1.2 * 0.99;
  near(V.position(CC, 8, 2, 0, false, mid).u, 0.5);
  near(V.position(CC, 8, 2, 0, false, mid * 0.9).u, 0);
  assert.equal(V.position(CC, 8, 2, 0, false, mid * 1.3).ok, false);
  assert.equal(V.position(CC, 8, 2, 0, false, mid).ok, true);
  const neg = 149.994 * 1.2 * 0.75;
  near(V.position(CC, 8, 3, 1, true, neg).u, 0.5);
  near(V.position(CC, 8, 3, 1, true, -neg).u, 0.5);
});

test('容許誤差依遊戲顯示的位數：陣營負面顯示 ×0.64、穿透顯示 +2.7 的下限卡不算超出範圍', () => {
  // 3 正 1 負的陣營負面：下限 ×(1 − 0.45×1.2×0.75×0.9) = ×0.6355，遊戲顯示 ×0.64
  assert.equal(V.position(CORPUS, 8, 3, 1, true, 0.64).ok, true);
  const PT = { tag: 'WeaponPunctureDepthMod', base8: 2.7, unit: 'm', reverse: false };
  // 3 正 1 負的穿透正面下限 2.7×1.2×0.9375×0.9 = 2.734，遊戲顯示 +2.7
  assert.equal(V.position(PT, 8, 3, 1, false, 2.7).ok, true);
  assert.equal(V.position(PT, 8, 3, 1, false, 2.5).ok, false);
});

test('陣營傷害正負欄位要對：正面要大於 ×1、負面要小於 ×1，打錯（例如 0.47）不能算出看似正常的位置', () => {
  assert.equal(V.position(CORPUS, 8, 2, 0, false, 0.47).ok, false);
  assert.equal(V.position(CORPUS, 8, 2, 1, true, 1.38).ok, false);
  assert.equal(V.position(CORPUS, 8, 2, 0, false, 1 + 0.45 * 1.2 * 0.99).ok, true);
});

test('拼接：傷害＋多重射擊 → 弱點傷害，沿用較高的隨機值', () => {
  const dmgVal = 164.9997 * 1.2 * 0.99 * 0.95; // u = 0.25
  const msVal = 90 * 1.2 * 0.99 * 1.05; // u = 0.75
  const s = plain(V.splices(TYPE, [
    { tag: 'WeaponDamageAmountMod', neg: false, value: dmgVal },
    { tag: 'WeaponFireIterationsMod', neg: false, value: msVal },
  ], 8));
  assert.equal(s.length, 1);
  assert.equal(s[0].out, 'WeaponWeakpointDamage');
  near(s[0].u, 0.75);
  near(s[0].value, 225 * 1.2 * 0.99 * 1.05);
  near(s[0].range.hi, 225 * 1.2 * 0.99 * 1.1);
  assert.equal(s[0].replacementNeg, false);
});

test('拼接：沒輸入數值時只給範圍；用到負面詞條時補的隨機詞條是負面', () => {
  const s = plain(V.splices(TYPE, [
    { tag: 'WeaponDamageAmountMod', neg: false, value: null },
    { tag: 'WeaponCritChanceMod', neg: false, value: null },
    { tag: 'WeaponFireIterationsMod', neg: true, value: null },
  ], 8));
  assert.equal(s.length, 1);
  assert.equal(s[0].value, null);
  assert.equal(s[0].replacementNeg, true);
  near(s[0].range.hi, 225 * 1.2 * 1.2375 * 1.1); // 2 正 1 負：拼接詞條佔正面位置
});

test('拼接：卡上已經有拼接詞條就不能再拼', () => {
  const s = V.splices(TYPE, [
    { tag: 'WeaponDamageAmountMod', neg: false, value: null },
    { tag: 'WeaponFireIterationsMod', neg: false, value: null },
    { tag: 'WeaponAmmoEfficiency', neg: false, value: null },
  ], 8);
  assert.equal(s.length, 0);
});

// ── 由紫卡名稱反推正面詞條
const A = (tag, prefix, suffix, extra) => Object.assign({ tag, prefix, suffix }, extra);
const NAMED = {
  stats: [
    A('CC', 'crita', 'cron'), A('CD', 'acri', 'tis'), A('DMG', 'visi', 'ata'), A('MS', 'sati', 'can'),
    A('AE', 'parci', 'pia', { spliced: true }), A('HR', 'parci', 'pia', { spliced: true }),
    A('WP', 'eni', 'vo', { spliced: true }), A('NEG', '', '', { negOnly: true }),
  ],
  recipes: [],
};
const names = (s) => plain(V.parseName(NAMED, s)).map((c) => c.slice().sort().join('+')).sort();

test('名稱：兩個詞條＝字首＋字尾（Critatis → 暴擊率＋暴擊傷害）', () => {
  assert.deepEqual(names('Critatis'), ['CC+CD']);
});

test('名稱：三個詞條用連字號（Visi-critatis），大小寫不拘', () => {
  assert.deepEqual(names('visi-CRITATIS'), ['CC+CD+DMG']);
});

test('名稱：前面帶武器名稱時只看最後一段', () => {
  assert.deepEqual(names('Rubico Prime  Critaata'), ['CC+DMG']);
});

test('名稱：共用字首字尾的詞條列出所有可能', () => {
  assert.deepEqual(names('Critapia'), ['AE+CC', 'CC+HR']);
});

test('名稱：同一個詞條不會出現兩次、拼接詞條最多一個', () => {
  assert.deepEqual(names('Crita-critacron'), []);
  assert.deepEqual(names('Parci-enivo'), []);
});

test('名稱：對不上任何詞條、只有一段、或超過三個詞條時回傳空陣列', () => {
  assert.deepEqual(names('Foobar'), []);
  assert.deepEqual(names('Crita'), []);
  assert.deepEqual(names('Visi-sati-critatis'), []);
  assert.deepEqual(names(''), []);
});
