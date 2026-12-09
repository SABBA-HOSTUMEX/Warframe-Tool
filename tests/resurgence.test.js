const test = require('node:test');
const assert = require('node:assert/strict');
const { load, plain } = require('./load');

const R = load(['names.js', 'research.js', 'i18n.js', 'resurgence.js']).WFResurgence;

const PACK = (tier, key, vault) => '/Lotus/StoreItems/Types/Game/Projections/T' + tier + 'VoidProjection' + key + 'Vault' + vault + 'Bronze';
const MANIFEST = [
  '/Lotus/StoreItems/Powersuits/Wraith/SevagothPrime',
  '/Lotus/StoreItems/Powersuits/Pirate/HydroidPrime',
  '/Lotus/StoreItems/Weapons/Tenno/Pistols/PrimeEpitaph/PrimeEpitaphSidearmWeapon',
  PACK(1, 'SevagothHydroid', 'A'), PACK(2, 'SevagothHydroid', 'A'),
  PACK(3, 'SevagothHydroid', 'A'), PACK(3, 'SevagothHydroid', 'B'),
  PACK(4, 'SevagothHydroid', 'A'), PACK(4, 'SevagothHydroid', 'B'),
];
const NOW = Date.parse('2026-12-10T00:00:00Z');

test('官方格式：這一輪的 Prime、遺物包數量、時間', () => {
  const d = R.parse({
    Activation: { $date: { $numberLong: String(Date.parse('2026-11-26T19:00:00Z')) } },
    Expiry: { $date: { $numberLong: String(Date.parse('2027-01-07T19:20:00Z')) } },
    Manifest: MANIFEST.map((ItemType) => ({ ItemType })),
  }, NOW);
  assert.deepEqual(plain(d.primes), ['Sevagoth Prime', 'Hydroid Prime']);
  assert.deepEqual(plain(d.packs), { Lith: 1, Meso: 1, Neo: 2, Axi: 2 });
  assert.equal(d.key, 'SevagothHydroid');
  assert.equal(d.active, true);
  assert.equal(d.matches, true); // 名單的每個紀元數量跟官方遺物包一致
  assert.deepEqual(plain(d.relics), ['Lith S20', 'Meso E8', 'Neo H5', 'Neo N25', 'Axi B10', 'Axi N14']);
});

test('warframestat 格式（ISO 時間、inventory.uniqueName）也能解析', () => {
  const d = R.parse({ activation: '2026-11-26T19:00:00.000Z', expiry: '2027-01-07T19:20:00.000Z', inventory: MANIFEST.map((uniqueName) => ({ uniqueName })) }, NOW);
  assert.equal(d.total, 6);
  assert.equal(d.active, true);
});

test('過期就不算進行中；新的一輪名單沒登錄時不亂猜', () => {
  const raw = { activation: '2026-11-26T19:00:00.000Z', expiry: '2027-01-07T19:20:00.000Z', inventory: MANIFEST.map((uniqueName) => ({ uniqueName })) };
  assert.equal(R.parse(raw, Date.parse('2027-02-01T00:00:00Z')).active, false);
  const next = R.parse({ ...raw, inventory: [{ uniqueName: PACK(1, 'KullervoXaku', 'A') }] }, NOW);
  assert.equal(next.relics, null);
  assert.equal(next.matches, false);
});

test('名單數量跟官方遺物包數量對不上時，matches 為 false', () => {
  const raw = { activation: '2026-11-26T19:00:00.000Z', expiry: '2027-01-07T19:20:00.000Z', inventory: [{ uniqueName: PACK(1, 'SevagothHydroid', 'A') }] };
  assert.equal(R.parse(raw, NOW).matches, false);
});
