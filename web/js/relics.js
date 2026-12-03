/* 遺物資料：從 drops.warframestat.us（DE 官方掉落表的 JSON 版）載入、整理、快取。
 * 戰甲／武器清單（含原版）與其部件、原版部件的掉落地點來自 api.warframestat.us。 */
(function (g) {
  const BASE = 'https://drops.warframestat.us/data/';
  // relics = 遺物內容；其餘幾張表用來找出「遺物現在從哪裡掉」
  const RELIC_TABLE = 'relics';
  const DROP_TABLES = ['missionRewards', 'transientRewards', 'keyRewards', 'cetusBountyRewards', 'deimosRewards'];
  const API = 'https://api.warframestat.us/';
  const WEAPON_CATS = ['Primary', 'Secondary', 'Melee', 'Arch-Gun', 'Arch-Melee'];
  const DROP_KEEP = 12; // 原版部件只留機率最高的幾個掉落地點
  const CACHE_KEY = 'wf.relicdata.v6'; // v6：武器多存類型（主武器、副武器…）
  const CACHE_TTL = 12 * 3600 * 1000;

  const STATES = ['Intact', 'Exceptional', 'Flawless', 'Radiant'];
  const TIER_ORDER = { Lith: 0, Meso: 1, Neo: 2, Axi: 3, Vanguard: 4 };
  const BRONZE = 0, SILVER = 1, GOLD = 2;

  /* 官方資料的 rarity 欄位不可靠（25.33% 也被標成 Uncommon），
   * 改用 Intact 的機率判斷：25.33 = 銅、11 = 銀、2 = 金。 */
  function rarityOf(intactChance) {
    if (intactChance >= 20) return BRONZE;
    if (intactChance >= 5) return SILVER;
    return GOLD;
  }

  /** 掉落表 → { 遺物序號: [[地點, 輪次, 機率, 階段], ...] }（機率高的在前）。有來源 = 目前可獲取 */
  function collectSources(tables, relicIdx) {
    const found = new Map(); // 遺物序號 → Map(去重 key → 來源)
    const walk = (label, rewards) => {
      const each = (rot, item) => {
        const name = item.itemName;
        if (typeof name !== 'string' || !name.endsWith(' Relic')) return;
        const i = relicIdx.get(name.slice(0, -6));
        if (i === undefined) return;
        const row = [label, rot || item.rotation || '', item.chance, item.stage || ''];
        let m = found.get(i);
        if (!m) found.set(i, (m = new Map()));
        m.set(row.join('|'), row);
      };
      if (Array.isArray(rewards)) rewards.forEach((it) => each('', it));
      else for (const rot in rewards) rewards[rot].forEach((it) => each(rot, it));
    };

    DROP_TABLES.forEach((table, k) => {
      const root = tables[k][table];
      if (table === 'missionRewards') {
        for (const planet in root) {
          for (const node in root[planet]) {
            const m = root[planet][node];
            walk(planet + '/' + node + ' (' + m.gameMode + ')', m.rewards);
          }
        }
      } else {
        const labelKey = { transientRewards: 'objectiveName', keyRewards: 'keyName' }[table] || 'bountyLevel';
        root.forEach((x) => walk(x[labelKey], x.rewards));
      }
    });

    const out = {};
    found.forEach((m, i) => {
      out[i] = [...m.values()].sort((a, b) => b[2] - a[2] || a[0].localeCompare(b[0]));
    });
    return out;
  }

  const isRecipe = (c) => c.uniqueName != null && c.uniqueName.includes('/Recipes/');

  /** 戰甲／武器 → 精簡項目。部件（藍圖）與素材分開；Prime 部件記遺物表裡的全名，原版部件記掉落地點。 */
  function compactItems(frames, weapons, parts) {
    const out = [];
    const seen = new Set();
    const add = (x, kind) => {
      if (seen.has(x.name) || !x.components || !x.components.length) return; // 沒有製作資料的（贈品、商店限定等）不列
      seen.add(x.name);
      const prime = / Prime$/.test(x.name);
      const comps = x.components.map((c) => {
        const n = c.itemCount || 1;
        if (!isRecipe(c)) return { name: c.name, n, res: 1 };
        const drops = c.drops || [];
        if (prime) {
          const d = drops.find((e) => parts[e.type]);
          return d ? { name: c.name, n, full: d.type } : { name: c.name, n };
        }
        const top = drops.slice().sort((a, b) => b.chance - a.chance).slice(0, DROP_KEEP);
        return { name: c.name, n, drops: top.map((d) => [d.location, d.chance]), total: drops.length };
      });
      out.push({ name: x.name, kind, wt: kind === 'weapon' ? x.category : '', prime, comps, mk: x.marketCost || 0, bp: x.bpCost || 0, rd: (x.introduced && x.introduced.date) || x.releaseDate || '' }); // 商店：白金直購價、藍圖星幣價
    };
    frames.filter((x) => x.type === 'Warframe').forEach((x) => add(x, 'frame'));
    weapons.filter((x) => WEAPON_CATS.includes(x.category) && x.type !== 'Zaw Component').forEach((x) => add(x, 'weapon'));
    return out;
  }

  /** raw = { relics: [...], tables: [任意 JSON...], frames: [...], weapons: [...] } → 精簡資料 */
  function build(raw) {
    const relicIdx = new Map();
    const relics = []; // [名稱, 是否可獲取]
    const parts = {}; // 部件全名 → [[relicIdx, 稀有度, 四種精煉的機率...]]

    for (const r of raw.relics) {
      if (r.tier === 'Requiem') continue;
      const s = STATES.indexOf(r.state);
      if (s < 0) continue;
      const name = r.tier + ' ' + r.relicName;
      let i = relicIdx.get(name);
      if (i === undefined) {
        i = relics.length;
        relicIdx.set(name, i);
        relics.push([name, 0]);
      }
      for (const rw of r.rewards) {
        const list = parts[rw.itemName] || (parts[rw.itemName] = []);
        let e = list.find((x) => x[0] === i);
        if (!e) {
          e = [i, -1, 0, 0, 0, 0];
          list.push(e);
        }
        e[2 + s] = rw.chance;
        if (s === 0) e[1] = rarityOf(rw.chance);
      }
    }

    const src = collectSources(raw.tables, relicIdx);
    relics.forEach((r, i) => {
      r[1] = src[i] ? 1 : 0;
    });

    return { ts: Date.now(), relics, parts, src, items: compactItems(raw.frames, raw.weapons, parts) };
  }

  async function getJson(url, label) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(label + ' HTTP ' + res.status);
    return res.json();
  }
  const fetchJson = (name) => getJson(BASE + name + '.json', name);

  async function fetchFresh() {
    const [[rel, ...tables], frames, weapons] = await Promise.all([
      Promise.all([RELIC_TABLE, ...DROP_TABLES].map(fetchJson)),
      getJson(API + 'warframes?language=en', 'warframes'),
      getJson(API + 'weapons?language=en', 'weapons'),
    ]);
    return build({ relics: rel.relics, tables, frames, weapons });
  }

  function readCache() {
    try {
      const c = JSON.parse(localStorage.getItem(CACHE_KEY));
      return c && c.relics && c.parts && c.items && c.src ? c : null;
    } catch (e) {
      return null;
    }
  }

  function writeCache(data) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(data));
    } catch (e) {
      /* 空間不足或被停用：略過，下次重新抓 */
    }
  }

  /** 回傳 { data, stale }。force=true 略過快取；連不上時退回舊快取（stale=true） */
  async function load(force) {
    const cached = readCache();
    if (!force && cached && Date.now() - cached.ts < CACHE_TTL) return { data: cached, stale: false };
    try {
      const data = await fetchFresh();
      writeCache(data);
      return { data, stale: false };
    } catch (e) {
      if (cached) return { data: cached, stale: true };
      throw e;
    }
  }

  /** 遺物排序：英文字母（A 開頭在前）→ 同字母古紀 Lith → 中紀 → 前紀 → 後紀 → 編號 */
  function compareRelicNames(an, bn) {
    const [ta, ca] = an.split(' ');
    const [tb, cb] = bn.split(' ');
    const tier = (t) => (t in TIER_ORDER ? TIER_ORDER[t] : 9);
    return ca.charAt(0).localeCompare(cb.charAt(0), 'en') ||
      (tier(ta) - tier(tb)) ||
      ((parseInt(ca.slice(1), 10) || 0) - (parseInt(cb.slice(1), 10) || 0));
  }

  /**
   * 整理成可顯示的資料：
   * items  — 戰甲／武器，avail：Prime 要每個部件都至少有一個目前可獲取的遺物；原版一律視為可獲取
   * relics — 遺物，附上內容物
   */
  function index(data) {
    const items = data.items.map((it) => {
      const parts = it.comps.filter((c) => !c.res);
      const res = it.comps.filter((c) => c.res);
      const avail = !it.prime || (parts.length > 0 && parts.every((c) => c.full && sources(data, c.full, 0, true).length > 0));
      return { name: it.name, kind: it.kind, wt: it.wt || '', prime: it.prime, parts, res, avail, mk: it.mk || 0, bp: it.bp || 0, rd: it.rd || '' };
    });
    items.sort((a, b) => a.name.localeCompare(b.name));

    const rewards = data.relics.map(() => []);
    for (const full of Object.keys(data.parts)) {
      for (const e of data.parts[full]) rewards[e[0]].push({ full, rarity: e[1], chance: e.slice(2) });
    }
    const relics = data.relics.map(([name, ok], i) => ({ name, avail: ok === 1, rewards: rewards[i], sources: data.src[i] || [] }));
    relics.sort((a, b) => compareRelicNames(a.name, b.name));

    return { items, byName: new Map(items.map((i) => [i.name, i])), relics, relicByName: new Map(relics.map((r) => [r.name, r])) };
  }

  /** 某個部件的來源遺物：銅→銀→金；同稀有度機率高的在前。 */
  function sources(data, full, refine, onlyAvail) {
    const list = (data.parts[full] || []).map((e) => ({
      name: data.relics[e[0]][0],
      avail: data.relics[e[0]][1] === 1,
      rarity: e[1],
      chance: e[2 + refine],
    }));
    const out = onlyAvail ? list.filter((x) => x.avail) : list;
    return out.sort((a, b) => a.rarity - b.rarity || b.chance - a.chance || compareRelicNames(a.name, b.name));
  }

  g.WFRelics = { STATES, load, build, index, sources };
})(window);
