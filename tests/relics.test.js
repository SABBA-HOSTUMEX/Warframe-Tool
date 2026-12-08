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
