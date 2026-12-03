const test = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./load');

const I = load(['names.js', 'research.js', 'i18n.js']).WFI18n;

test('tier names', () => {
  assert.equal(I.tier('Requiem'), '鎮魂');
  assert.equal(I.tier('Omnia'), '全能');
  assert.equal(I.tier('Axi'), '後紀');
});

test('fissure mission types', () => {
  assert.equal(I.modeName('Extermination'), '殲滅');
  assert.equal(I.modeName('Volatile'), '爆發');
  assert.equal(I.modeName('Survival'), '生存');
  assert.equal(I.modeName('Nonexistent'), 'Nonexistent');
});

test('solNode', () => {
  assert.equal(I.solNode('Hieracon (Pluto)'), '冥王星/Hieracon');
  assert.match(I.solNode('Sover Strait (Earth Proxima)'), /^地球毗鄰星區\//);
  assert.equal(I.solNode('Calabash (Veil Proxima)'), '面紗毗鄰星區/Calabash');
  assert.match(I.solNode('Stribog (Void)'), /\/Stribog$/);
  assert.equal(I.solNode('no parens'), 'no parens');
});

test('faction', () => {
  assert.equal(I.faction('The Murmur'), '喃喃者');
  assert.equal(I.faction('Grineer'), 'Grineer');
});

test('relic still uses tier names', () => {
  assert.equal(I.relic('Lith A1'), '古紀 A1');
});
