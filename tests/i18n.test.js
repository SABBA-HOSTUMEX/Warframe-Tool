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

test('solNode marks railjack nodes as Proxima (API omits "Proxima", case differs)', () => {
  assert.equal(I.solNode('Iota Temple (Earth)'), '地球毗鄰星區/Iota Temple');
  assert.match(I.solNode('Nu-gua Mines (Neptune)'), /^海王星毗鄰星區\//);
  assert.equal(I.solNode('R-9 Cloud (Veil)'), '面紗毗鄰星區/R-9 Cloud');
  assert.equal(I.solNode('Titan (Saturn)').startsWith('土星/'), true);
});

test('invasion reward names', () => {
  assert.equal(I.name('Orokin Reactor'), 'Orokin 反應爐');
  assert.equal(I.name('Orokin Reactor Blueprint'), 'Orokin 反應爐 藍圖');
  assert.equal(I.name('Orokin Catalyst Blueprint'), 'Orokin 催化劑 藍圖');
  assert.equal(I.name('Exilus Adapter Blueprint'), '特殊功能槽連接器 藍圖');
  assert.equal(I.name('Mutalist Alad V Nav Coordinate'), '異融 Alad V 導航座標');
});

test('渡域無盡鋼韌之道的節點（掉落表寫成「Endless: Tier 1 (Hard)」）也翻成中文，模式是鋼韌之道', () => {
  assert.deepEqual({ ...I.mission('Duviri/Endless: Tier 1 (Hard) (Hard)') }, { where: '渡域/無盡：第 1 階', mode: '鋼韌之道' });
  assert.deepEqual({ ...I.mission('Duviri/Endless: Repeated Rewards (Hard) (Hard)') }, { where: '渡域/無盡：重複獎勵', mode: '鋼韌之道' });
  assert.deepEqual({ ...I.mission('Duviri/Endless: Tier 1 (Normal)') }, { where: '渡域/無盡：第 1 階', mode: '一般' });
});
