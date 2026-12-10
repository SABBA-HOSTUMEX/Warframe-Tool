const test = require('node:test');
const assert = require('node:assert/strict');
const { load, plain } = require('./load');
const official = require('./fixtures/tasks-official.json');
const wfs = require('./fixtures/tasks-warframestat.json');

const win = load(['names.js', 'i18n.js', 'world-names.js', 'tasks-names.js', 'tasks-text.js', 'tasks-parse.js']);
const P = win.WFTasksParse;
const NOW = Date.parse('2026-12-10T01:10:00Z');
const MONDAY = Date.parse('2026-12-14T00:00:00Z');
const parse = (raw) => plain(P.parse(raw, NOW));

test('官方：突擊與執刑官狩獵的代碼轉成英文名稱', () => {
  const d = parse(official);
  assert.equal(d.sortie.boss, 'Mutalist Alad V');
  assert.equal(d.sortie.end, Date.parse('2026-12-10T17:00:00Z'));
  assert.deepEqual(d.sortie.missions[0], { type: 'Spy', node: 'Elion (Mercury)', modifier: 'Environmental Hazard: Radiation Pockets' });
  assert.equal(d.archon.boss, 'Archon Nira');
  assert.equal(d.archon.end, MONDAY);
});

test('兩種來源整出來的代碼一致', () => {
  const strip = (x) => JSON.parse(JSON.stringify(x, (k, v) => (k === 'title' || k === 'desc' ? undefined : v)));
  assert.deepEqual(strip(parse(wfs)), strip(parse(official)));
});

test('探研分成深度與時空，精英風險另外標示', () => {
  const d = parse(official);
  assert.deepEqual(d.archimedea.map((a) => a.type), ['lab', 'hex']);
  const m = d.archimedea[0].missions[0];
  assert.equal(m.deviation, 'LostInTranslation');
  assert.deepEqual(m.risks, [{ code: 'AntiMaterialWeapons', elite: false }, { code: 'Voidburst', elite: true }]);
});

test('鋼韌之道榮譽：8 週一輪，週一 UTC 0:00 換', () => {
  assert.equal(P.steelPath(NOW).current.name, 'Zaw Riven Mod');
  assert.equal(P.steelPath(NOW).end, MONDAY);
  assert.equal(P.steelPath(MONDAY).current.name, '30,000 Endo');
  assert.equal(P.steelPath(NOW + 8 * 7 * 86400000).current.name, 'Zaw Riven Mod');
});

test('認不得的資料丟錯，讓畫面改用備援', () => {
  assert.throws(() => P.parse({}, NOW));
});

test('目前資料裡的代碼都查得到名稱與說明', () => {
  const d = parse(official);
  const T = win.WFTaskNames;
  const X = win.WFTaskText;
  d.sortie.missions.forEach((m) => assert.ok(X.modifier[m.modifier], m.modifier));
  d.archimedea.forEach((a) => {
    const codes = [...a.personal, ...a.missions.flatMap((m) => [m.deviation, ...m.risks.map((r) => r.code)])];
    codes.forEach((c) => assert.ok(T.conquest[c] && X.conquest[c], c));
  });
  d.nightwave.challenges.forEach((c) => assert.ok(T.challenges[c.key], c.key));
  d.calendar.days.flatMap((x) => x.events).forEach((e) => {
    if (e.kind === 'challenge') assert.ok(T.challenges[e.key], e.key);
    if (e.kind === 'upgrade') assert.ok(T.upgrades[e.key] && X.upgrade[e.key], e.key);
  });
  d.descendia.floors.forEach((f) => assert.ok(X.floor[f.type], f.type));
});

test('手寫中文涵蓋對照表裡全部的探研條件、月曆增益、突擊詞綴', () => {
  const T = win.WFTaskNames;
  const X = win.WFTaskText;
  const missing = (keys, table) => keys.filter((k) => !table[k]);
  assert.deepEqual(plain(missing(Object.keys(T.conquest), X.conquest)), []);
  assert.deepEqual(plain(missing(Object.keys(T.upgrades), X.upgrade)), []);
  assert.deepEqual(plain(missing(Object.values(T.modifiers), X.modifier)), []);
});
