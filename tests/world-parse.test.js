const test = require('node:test');
const assert = require('node:assert/strict');
const { load, plain } = require('./load');
const ws = require('./fixtures/worldstate.json');

const win = load(['world-names.js', 'world-parse.js']);
const P = win.WFWorldParse;
const iso = (ms) => new Date(ms).toISOString();

test('一般裂縫：節點、任務類型、敵人、等級都轉成跟 warframestat 一樣的格式', () => {
  const f = plain(P.parse(ws).fissures).find((x) => x.id === '6b15111683e0aecbc9c9603c');
  assert.deepEqual(f, {
    id: '6b15111683e0aecbc9c9603c',
    activation: iso(1796542742149),
    expiry: iso(1796549031067),
    node: 'Teshub (Void)',
    missionType: 'Extermination',
    enemy: 'Orokin',
    tier: 'Axi',
    isHard: false,
    isStorm: false,
  });
});

test('鋼韌之道與鎮魂／全能等級', () => {
  const list = plain(P.parse(ws).fissures);
  const omnia = list.find((x) => x.id === '6b15181e128cd0f7258adbfd');
  assert.equal(omnia.tier, 'Omnia');
  assert.equal(omnia.isHard, true);
  assert.equal(omnia.missionType, 'Void Cascade');
  assert.equal(omnia.node, 'Tuvul Commons (Zariman)');
  assert.equal(list.find((x) => x.id === '6b151e7230430d6046ccce56').tier, 'Requiem');
});

test('九重天風暴：任務類型與敵人從節點表取得', () => {
  const s = plain(P.parse(ws).fissures).find((x) => x.id === '6b1511520277f2b2727fea28');
  assert.deepEqual(s, {
    id: '6b1511520277f2b2727fea28',
    activation: iso(1796545203356),
    expiry: iso(1796550603356),
    node: 'Sovereign Grasp (Neptune)',
    missionType: 'Volatile',
    enemy: 'Corpus',
    tier: 'Neo',
    isHard: false,
    isStorm: true,
  });
});

test('入侵：進攻方是 Faction、防守方是 DefenderFaction，獎勵轉成英文名稱，進度 (1 + Count/Goal) × 50', () => {
  const inv = plain(P.parse(ws).invasions).find((x) => x.id === '6b1410af8d4d898b047f2767');
  assert.deepEqual(inv, {
    id: '6b1410af8d4d898b047f2767',
    activation: iso(1796477883380),
    node: 'Selkie (Sedna)',
    attacker: { faction: 'Corpus', reward: { countedItems: [{ type: 'Dera Vandal Receiver', count: 1 }], items: [] } },
    defender: { faction: 'Grineer', reward: { countedItems: [{ type: 'Sheev Hilt', count: 1 }], items: [] } },
    vsInfestation: false,
    completion: (1 + 28739 / 38000) * 50,
    completed: false,
  });
});

test('對上 Infested 的入侵：進攻方沒有獎勵，進度乘 100', () => {
  const inv = plain(P.parse(ws).invasions).find((x) => x.id === '6b15127fe110541afd7ad538');
  assert.equal(inv.attacker.faction, 'Infested');
  assert.deepEqual(inv.attacker.reward, { countedItems: [], items: [] });
  assert.deepEqual(inv.defender.reward.countedItems, [{ type: 'Fieldron', count: 3 }]);
  assert.equal(inv.vsInfestation, true);
  assert.equal(inv.completion, 100);
});

test('對照表查不到時：節點與任務類型用原始代碼，物品從路徑推出名稱', () => {
  const at = { $date: { $numberLong: '1796549031067' } };
  const out = plain(P.parse({
    ActiveMissions: [{ _id: { $oid: 'x1' }, Activation: at, Expiry: at, Node: 'SolNode9999', MissionType: 'MT_BRAND_NEW', Modifier: 'VoidT2' }],
    Invasions: [{
      _id: { $oid: 'i1' }, Faction: 'FC_GRINEER', DefenderFaction: 'FC_CORPUS', Node: 'SolNode9999', Count: 0, Goal: 100, Completed: true, Activation: at,
      AttackerReward: { countedItems: [{ ItemType: '/Lotus/Types/Items/Research/NewThingComponent', ItemCount: 2 }] },
      DefenderReward: { items: ['/Lotus/Types/Recipes/Weapons/WeaponParts/DeraVandalBarrel'] },
    }],
  }));
  assert.equal(out.fissures[0].node, 'SolNode9999');
  assert.equal(out.fissures[0].missionType, 'MT_BRAND_NEW');
  assert.equal(out.fissures[0].tier, 'Meso');
  assert.deepEqual(out.invasions[0].attacker.reward.countedItems, [{ type: 'New Thing Component', count: 2 }]);
  assert.deepEqual(out.invasions[0].defender.reward.items, ['Dera Vandal Barrel']);
  assert.equal(out.invasions[0].completed, true);
});

test('不是世界狀態的資料會丟出錯誤（讓呼叫端改用備援來源）', () => {
  assert.throws(() => P.parse(null));
  assert.throws(() => P.parse({ error: 'x' }));
});
