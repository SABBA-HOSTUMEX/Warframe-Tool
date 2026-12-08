const test = require('node:test');
const assert = require('node:assert/strict');
const { load, plain } = require('./load');

const W = load(['world-data.js']).WFWorld;

const F = (o) => ({ id: 'f1', tier: 'Axi', missionType: 'Survival', isHard: false, isStorm: false, expiry: '2026-12-04T10:00:00Z', ...o });
const now = Date.parse('2026-12-04T09:00:00Z');
const ANY = { tiers: [], modes: [], type: '' };

test('modeOf', () => {
  assert.equal(W.modeOf(F()), 'normal');
  assert.equal(W.modeOf(F({ isHard: true })), 'hard');
  assert.equal(W.modeOf(F({ isStorm: true, isHard: true })), 'storm');
});

test('matchRule', () => {
  assert.ok(W.matchRule(F(), ANY));
  assert.ok(W.matchRule(F({ isHard: true }), { tiers: ['Axi'], modes: ['hard'], type: 'Survival' }));
  assert.ok(!W.matchRule(F(), { tiers: ['Axi'], modes: ['hard'], type: '' }));
  assert.ok(!W.matchRule(F(), { tiers: ['Lith'], modes: [], type: '' }));
  assert.ok(!W.matchRule(F(), { tiers: [], modes: [], type: 'Defense' }));
});

test('groupFissures orders tiers and expiry, drops expired', () => {
  const g = W.groupFissures([
    F({ id: 'a', tier: 'Requiem' }), F({ id: 'b', expiry: '2026-12-04T09:30:00Z' }),
    F({ id: 'c' }), F({ id: 'old', expiry: '2026-12-04T08:00:00Z' }),
  ], ANY, now);
  assert.deepEqual(plain(g.map((x) => x.tier)), ['Axi', 'Requiem']);
  assert.deepEqual(plain(g[0].items.map((x) => x.id)), ['b', 'c']);
});

test('groupFissures applies the filter', () => {
  const g = W.groupFissures([F({ id: 'a', tier: 'Lith' }), F({ id: 'b' })], { tiers: ['Lith'], modes: [], type: '' }, now);
  assert.deepEqual(plain(g.map((x) => x.tier)), ['Lith']);
});

test('rewardsOf handles infested attacker', () => {
  const r = W.rewardsOf({
    attacker: { faction: 'Infested' },
    defender: { faction: 'Corpus', reward: { countedItems: [{ type: 'Fieldron', count: 3 }], items: ['Orokin Reactor Blueprint'] } },
  });
  assert.equal(r.attacker.faction, 'Infested');
  assert.deepEqual(plain(r.attacker.items), []);
  assert.deepEqual(plain(r.defender.items), [{ name: 'Fieldron', count: 3 }, { name: 'Orokin Reactor Blueprint', count: 1 }]);
});

test('watchKeyOf', () => {
  assert.equal(W.watchKeyOf('Karak Wraith Barrel'), 'Karak Wraith');
  assert.equal(W.watchKeyOf('Orokin Reactor Blueprint'), 'Orokin Reactor');
  assert.equal(W.watchKeyOf('Some New Thing'), 'Some New Thing');
});

test('WATCH has the three groups from the spec', () => {
  assert.deepEqual(plain(W.WATCH.map((g) => g.group)), ['特殊藍圖', '武器', '資源']);
  assert.equal(W.WATCH[1].keys.length, 7);
});

const INV = {
  id: 'i1', completed: false,
  attacker: { faction: 'Grineer', reward: { countedItems: [], items: ['Karak Wraith Stock'] } },
  defender: { faction: 'Corpus', reward: { countedItems: [{ type: 'Fieldron', count: 3 }], items: [] } },
};

test('invasionMatches', () => {
  assert.deepEqual(plain(W.invasionMatches(INV, new Set(['Karak Wraith', 'Forma']))), ['Karak Wraith']);
  assert.deepEqual(plain(W.invasionMatches(INV, new Set())), []);
});

test('newAlerts reports unseen matches on first run, then not again', () => {
  const rules = [{ tiers: ['Axi'], modes: [], type: '' }];
  const watched = new Set(['Karak Wraith']);
  const a = W.newAlerts({}, now, [F()], [INV], rules, watched);
  assert.deepEqual(plain(a.fissures.map((x) => x.id)), ['f1']);
  assert.deepEqual(plain(a.invasions.map((x) => x.id)), ['i1']);
  const b = W.newAlerts(a.seen, now + 60000, [F()], [INV], rules, watched);
  assert.equal(b.fissures.length + b.invasions.length, 0);
});

test('newAlerts does not mutate the seen it was given', () => {
  const seen = {};
  W.newAlerts(seen, now, [F()], [], [ANY], new Set());
  assert.deepEqual(plain(seen), {});
});

test('newAlerts ignores completed invasions and prunes expired seen', () => {
  const a = W.newAlerts({ gone: now - 1 }, now, [], [{ ...INV, completed: true }], [], new Set(['Karak Wraith']));
  assert.equal(a.invasions.length, 0);
  assert.ok(!('gone' in a.seen));
});

test('newAlerts with no rules reports no fissures', () => {
  assert.equal(W.newAlerts({}, now, [F()], [], [], new Set()).fissures.length, 0);
});

test('markSeen suppresses current matches', () => {
  const rules = [ANY];
  const seen = W.markSeen({}, now, [F()], [INV], rules, new Set(['Karak Wraith']));
  const a = W.newAlerts(seen, now, [F()], [INV], rules, new Set(['Karak Wraith']));
  assert.equal(a.fissures.length + a.invasions.length, 0);
});

test('staleSince：還有沒過期的裂縫就是 0（資料正常）', () => {
  assert.equal(W.staleSince([F({ activation: '2026-12-04T08:30:00Z' })], now), 0);
});

test('staleSince：全部裂縫都過期時，回傳最新一筆的開始時間（資料來源卡住）', () => {
  const list = [
    F({ activation: '2026-12-04T07:00:00Z', expiry: '2026-12-04T08:00:00Z' }),
    F({ activation: '2026-12-04T07:30:00Z', expiry: '2026-12-04T08:50:00Z' }),
  ];
  assert.equal(W.staleSince(list, now), Date.parse('2026-12-04T07:30:00Z'));
});

test('staleSince：沒有資料時不判斷（0）', () => {
  assert.equal(W.staleSince([], now), 0);
});
