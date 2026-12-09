const test = require('node:test');
const assert = require('node:assert/strict');
const { load, plain } = require('./load');

const win = load(['names.js', 'research.js', 'i18n.js', 'relics.js']);
const R = win.WFRelics;
const I = win.WFI18n;

const LOC = "Venus/Vesper Relay (Follie's Hunt), Rotation A";

/** 最小的原始資料：Follie 的狩獵有一般表與「(Extra)」表（鋼韌之道），API 的部件掉落兩筆地點一模一樣 */
function raw() {
  const table = (chance) => ({ gameMode: "Follie's Hunt", rewards: { A: [{ itemName: 'Follie Chassis Blueprint', chance }] } });
  return {
    relics: [],
    tables: [
      { missionRewards: { Venus: { 'Vesper Relay': table(5), 'Vesper Relay (Extra)': table(6) } } },
      { transientRewards: [] }, { keyRewards: [] }, { cetusBountyRewards: [] }, { deimosRewards: [] },
    ],
    frames: [{
      type: 'Warframe', name: 'Follie',
      components: [{
        name: 'Chassis', uniqueName: '/Lotus/Types/Recipes/WarframeRecipes/FollieChassisBlueprint',
        drops: [{ location: LOC, type: 'Follie Chassis Blueprint', chance: 5 }, { location: LOC, type: 'Follie Chassis Blueprint', chance: 6 }],
      }],
    }],
    weapons: [],
  };
}

test('Follie 的狩獵：掉落表「(Extra)」那份是鋼韌之道，部件掉落地點要標出來', () => {
  const drops = plain(R.build(raw()).items[0].comps[0].drops);
  assert.deepEqual(drops, [
    ["Venus/Vesper Relay (Follie's Hunt) (Steel Path), Rotation A", 6],
    [LOC, 5],
  ]);
});

test('鋼韌之道的掉落地點翻成中文', () => {
  assert.equal(I.source("Venus/Vesper Relay (Follie's Hunt) (Steel Path), Rotation A"), '金星/Vesper 中繼站（Follie 的狩獵）（鋼韌之道），輪次 A');
});

test('沒確認是鋼韌之道的「(Extra)」表不標示', () => {
  const r = raw();
  const m = r.tables[0].missionRewards.Venus;
  r.tables[0].missionRewards = { Ceres: { Exta: { ...m['Vesper Relay'], gameMode: 'Assassination' }, 'Exta (Extra)': { ...m['Vesper Relay (Extra)'], gameMode: 'Assassination' } } };
  const loc = 'Ceres/Exta (Assassination), Rotation A';
  r.frames[0].components[0].drops = [{ location: loc, type: 'Follie Chassis Blueprint', chance: 6 }];
  assert.deepEqual(plain(R.build(r).items[0].comps[0].drops), [[loc, 6]]);
});

/** 不在任何遺物裡的 Prime 武器（佩麗塔叛亂掉落）＋一把一般的 Prime 武器 */
function primeRaw() {
  const bp = (name, location) => ({ name, uniqueName: '/Lotus/Types/Recipes/Weapons/' + name, drops: [{ location, type: 'X', chance: 1 }] });
  const perita = 'The Perita Rebellion, Rotation A';
  return {
    relics: [{ tier: 'Lith', relicName: 'A1', state: 'Intact', rewards: [{ itemName: 'Braton Prime Barrel', chance: 25.33 }] }],
    tables: [
      { missionRewards: {} }, { transientRewards: [] }, { keyRewards: [] }, { cetusBountyRewards: [] }, { deimosRewards: [] },
    ],
    frames: [],
    weapons: [
      {
        category: 'Primary', name: 'Sagek Prime',
        components: [{ ...bp('Barrel', perita), drops: [{ location: perita, type: 'Sagek Prime Barrel', chance: 20 }, { location: 'Lith A1 Relic (Intact)', type: 'Sagek Prime Barrel', chance: 1 }] }],
      },
      {
        category: 'Primary', name: 'Braton Prime',
        components: [{ ...bp('Barrel', ''), drops: [{ location: 'Lith A1 Relic (Intact)', type: 'Braton Prime Barrel', chance: 25.33 }] }],
      },
    ],
  };
}

test('不在遺物裡的 Prime 部件改記任務掉落，並算成可獲取', () => {
  const data = R.build(primeRaw());
  const idx = R.index(data);
  const sagek = idx.byName.get('Sagek Prime');
  assert.deepEqual(plain(sagek.parts[0].drops), [['The Perita Rebellion, Rotation A', 20]]); // 遺物那筆不算
  assert.equal(sagek.parts[0].full, undefined);
  assert.equal(sagek.avail, true);
});

test('從遺物掉的 Prime 部件照舊記遺物全名，不記掉落地點', () => {
  const braton = R.index(R.build(primeRaw())).byName.get('Braton Prime');
  assert.equal(braton.parts[0].full, 'Braton Prime Barrel');
  assert.equal(braton.parts[0].drops, undefined);
});
