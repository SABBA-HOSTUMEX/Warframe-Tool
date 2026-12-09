const test = require('node:test');
const assert = require('node:assert/strict');
const { load, plain } = require('./load');

const win = load(['names.js', 'research.js', 'i18n.js', 'relics.js', 'personal.js', 'wishlist.js']);
const P = win.WFPersonal;
const W = win.WFWish;
const T = (s) => Date.parse(s);

test('每日重置＝UTC 0:00，每週重置＝週一 UTC 0:00', () => {
  // 2026-12-09 是週三
  assert.equal(P.lastReset('daily', T('2026-12-09T13:00:00Z')), T('2026-12-09T00:00:00Z'));
  assert.equal(P.lastReset('weekly', T('2026-12-09T13:00:00Z')), T('2026-12-07T00:00:00Z')); // 週一
  assert.equal(P.lastReset('weekly', T('2026-12-07T00:00:00Z')), T('2026-12-07T00:00:00Z')); // 週一 0 點整
  assert.equal(P.lastReset('weekly', T('2026-12-06T23:59:00Z')), T('2026-11-30T00:00:00Z')); // 週日還在上一週
  assert.equal(P.nextReset('weekly', T('2026-12-09T13:00:00Z')), T('2026-12-14T00:00:00Z'));
  assert.equal(P.nextReset('daily', T('2026-12-09T13:00:00Z')), T('2026-12-10T00:00:00Z'));
});

test('待辦：重置後就變回未完成，一次性的不會重置', () => {
  const now = T('2026-12-09T13:00:00Z');
  assert.equal(P.isDone({ every: 'daily', done: T('2026-12-09T01:00:00Z') }, now), true);
  assert.equal(P.isDone({ every: 'daily', done: T('2026-12-08T23:00:00Z') }, now), false);
  assert.equal(P.isDone({ every: 'weekly', done: T('2026-12-07T05:00:00Z') }, now), true);
  assert.equal(P.isDone({ every: 'weekly', done: T('2026-12-06T05:00:00Z') }, now), false);
  assert.equal(P.isDone({ every: 'once', done: T('2020-01-01T00:00:00Z') }, now), true);
  assert.equal(P.isDone({ every: 'once', done: 0 }, now), false);
});

test('備份：匯出再匯入，只收白名單裡的欄位', () => {
  P.write(P.K.wish, { 'item:Mag Prime': { have: ['x'] } });
  P.write('wf.world.v1', { rules: [1], seen: { a: 1 } });
  const out = P.exportAll(0);
  assert.equal(out.data['wf.world.v1'].seen, undefined); // 執行中的紀錄不帶
  assert.deepEqual(plain(out.data[P.K.wish]), { 'item:Mag Prime': { have: ['x'] } });

  const bad = P.importAll(JSON.stringify({ app: 'wf-tool', data: { 'wf.relicdata.v8': { evil: 1 }, 'other': { a: 1 } } }));
  assert.equal(bad.ok, false);
  assert.equal(P.importAll('not json').ok, false);
  assert.equal(P.importAll(JSON.stringify({ app: 'x', data: {} })).ok, false);

  P.write(P.K.wish, {});
  const good = P.importAll(JSON.stringify(out));
  assert.equal(good.ok, true);
  assert.deepEqual(plain(P.read(P.K.wish, null)), { 'item:Mag Prime': { have: ['x'] } });
});

test('願望清單：加入、移除、標記已有的部件', () => {
  P.write(P.K.wish, {});
  assert.equal(W.toggle('item', 'Mag Prime'), true);
  assert.equal(W.has('item', 'Mag Prime'), true);
  W.setHave('item', 'Mag Prime', 'Mag Prime Systems Blueprint', true);
  assert.deepEqual(plain(W.entries()), [{ key: 'item:Mag Prime', type: 'item', name: 'Mag Prime', have: ['Mag Prime Systems Blueprint'] }]);
  W.setHave('item', 'Mag Prime', 'Mag Prime Systems Blueprint', false);
  assert.deepEqual(plain(W.entries()[0].have), []);
  assert.equal(W.toggle('item', 'Mag Prime'), false);
  assert.deepEqual(plain(W.entries()), []);
});

test('Baro 商品的部件算在對應的願望上', () => {
  const list = [{ type: 'item', name: 'Mag Prime', have: [] }, { type: 'arcane', name: 'Arcane Energize', have: [] }];
  const hits = W.baroHits(list, [{ item: 'Mag Prime Systems' }, { item: 'Magnus Prime' }, { item: 'Arcane Energize' }, { item: 'Forma' }]);
  assert.deepEqual(plain(hits), [{ item: 'Mag Prime Systems', wish: 'Mag Prime' }, { item: 'Arcane Energize', wish: 'Arcane Energize' }]);
});

/** 最小的遺物資料：Mag Prime 的兩個部件，一個在可獲取的遺物（另有入庫的），一個只在 Varzia 販售的遺物 */
function ctxFor() {
  const data = win.WFRelics.build({
    relics: [
      { tier: 'Lith', relicName: 'A1', state: 'Intact', rewards: [{ itemName: 'Mag Prime Systems Blueprint', chance: 11 }, { itemName: 'Forma Blueprint', chance: 25.33 }] },
      { tier: 'Lith', relicName: 'B2', state: 'Intact', rewards: [{ itemName: 'Mag Prime Systems Blueprint', chance: 2 }, { itemName: 'Forma Blueprint', chance: 25.33 }] },
      { tier: 'Neo', relicName: 'C3', state: 'Intact', rewards: [{ itemName: 'Mag Prime Chassis Blueprint', chance: 2 }, { itemName: 'Forma Blueprint', chance: 25.33 }] },
    ],
    tables: [
      { missionRewards: { Earth: { Lith: { gameMode: 'Survival', rewards: { A: [{ itemName: 'Lith A1 Relic', chance: 10 }] } } } } },
      { transientRewards: [] }, { keyRewards: [] }, { cetusBountyRewards: [] }, { deimosRewards: [] },
    ],
    frames: [{
      type: 'Warframe', name: 'Mag Prime',
      components: [
        { name: 'Systems', uniqueName: '/Lotus/Types/Recipes/A', drops: [{ location: 'Lith A1 Relic (Intact)', type: 'Mag Prime Systems Blueprint', chance: 11 }] },
        { name: 'Chassis', uniqueName: '/Lotus/Types/Recipes/B', drops: [{ location: 'Neo C3 Relic (Intact)', type: 'Mag Prime Chassis Blueprint', chance: 2 }] },
      ],
    }],
    weapons: [],
  });
  const index = win.WFRelics.index(data);
  return { index, data, refine: 0, inv: { 'Lith A1': { n: 2, r: 0 } }, sale: (n) => n === 'Neo C3', tierOpen: (t) => (t === 'Lith' ? 4 : 0), owned: {} };
}

test('Prime 願望：遺物來源、已有的部件不再列、Varzia 販售算可獲取', () => {
  const ctx = ctxFor();
  const e = { type: 'item', name: 'Mag Prime', have: [] };
  const st = W.itemStatus(e, ctx);
  const sys = st.parts.find((p) => p.label === 'Mag Prime Systems Blueprint');
  const cha = st.parts.find((p) => p.label === 'Mag Prime Chassis Blueprint');
  assert.deepEqual(plain(sys.sources.map((s) => [s.name, s.avail, s.own, s.open])), [['Lith A1', true, 2, 4], ['Lith B2', false, 0, 4]]);
  assert.equal(sys.obtainable, true);
  assert.deepEqual(plain(cha.sources.map((s) => [s.name, s.avail, s.sale])), [['Neo C3', false, true]]);
  assert.equal(cha.obtainable, true);
  assert.equal(st.status, 'sale'); // 兩個部件都拿得到，但機體只能靠 Varzia 購買，所以整體標「Varzia 販售」

  const w = W.wantedRelics([e], ctx);
  assert.deepEqual([...w.keys()].sort(), ['Lith A1', 'Neo C3']); // 入庫的 Lith B2 不列
  const w2 = W.wantedRelics([{ ...e, have: ['Mag Prime Systems Blueprint'] }], ctx);
  assert.deepEqual([...w2.keys()], ['Neo C3']);
  assert.equal(W.itemStatus({ ...e, have: ['Mag Prime Systems Blueprint', 'Mag Prime Chassis Blueprint'] }, ctx).status, 'owned');
  assert.equal(W.itemStatus(e, { ...ctx, owned: { 'Mag Prime': true } }).status, 'owned');
});

test('這一輪 Varzia 的遺物裡有願望上的 Prime', () => {
  const ctx = ctxFor();
  const list = [{ type: 'item', name: 'Mag Prime', have: [] }, { type: 'item', name: 'Ash Prime', have: [] }];
  assert.deepEqual(plain(W.resurgenceHits(list, ['Neo C3'], ctx.index)), ['Mag Prime']);
  assert.deepEqual(plain(W.resurgenceHits(list, ['Lith Z9'], ctx.index)), []);
});

test('Baro 解析：官方與 warframestat 兩種格式；願望商品只提醒一次，下次到站再提醒', () => {
  const win2 = load(['world-names.js', 'baro.js', 'personal.js', 'wishlist.js']);
  const B = win2.WFBaro;
  const now = T('2026-12-12T00:00:00Z');
  const official = {
    Activation: { $date: { $numberLong: String(T('2026-12-11T14:00:00Z')) } },
    Expiry: { $date: { $numberLong: String(T('2026-12-13T14:00:00Z')) } },
    Node: 'MercuryHUB',
    Manifest: [{ ItemType: '/Lotus/Types/Items/Foo/BarPrimeBlueprint', PrimePrice: 300, RegularPrice: 100000 }],
  };
  const a = B.parse(official, now);
  assert.equal(a.here, true);
  assert.equal(a.location, 'Larunda Relay (Mercury)');
  assert.deepEqual(plain(a.items), [{ item: 'Bar Prime Blueprint', ducats: 300, credits: 100000 }]);

  const b = B.parse({ activation: '2026-12-11T14:00:00.000Z', expiry: '2026-12-13T14:00:00.000Z', location: 'X', inventory: [{ item: 'Mag Prime Systems', ducats: 350, credits: 150000 }] }, T('2026-12-10T00:00:00Z'));
  assert.equal(b.away, true);
  assert.equal(b.here, false);

  const list = [{ type: 'item', name: 'Mag Prime', have: [] }];
  const d = B.parse({ activation: '2026-12-11T14:00:00.000Z', expiry: '2026-12-13T14:00:00.000Z', location: 'X', inventory: [{ item: 'Mag Prime Systems', ducats: 350, credits: 150000 }] }, now);
  const r1 = B.newHits(list, d, {});
  assert.deepEqual(plain(r1.hits), [{ item: 'Mag Prime Systems', wish: 'Mag Prime' }]);
  assert.deepEqual(plain(B.newHits(list, d, r1.seen).hits), []); // 同一次到站不重複提醒
  const d2 = { ...d, start: d.start + 14 * 86400000 };
  assert.equal(B.newHits(list, d2, r1.seen).hits.length, 1); // 下次到站再提醒
  assert.deepEqual(plain(B.newHits(list, { ...d, here: false }, {}).hits), []); // 不在站就不提醒
});
