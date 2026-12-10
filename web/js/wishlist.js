/* 願望清單：存取與判斷邏輯（畫面在 mine.js）。
 * 項目種類：'item'＝戰甲／武器（Prime 或普版）、'arcane'＝賦能、'baro'＝Baro 商品。
 * Prime 項目可記「已經有哪些部件」，只對還缺的部件建議要跑哪些遺物。 */
(function (g) {
  'use strict';

  const P = g.WFPersonal;
  // 願望清單暫時隱藏：星星、清單、提醒都不出現；已存的資料保留。改回 true 就恢復
  const visible = false;
  const keyOf = (type, name) => type + ':' + name;

  function all() { return P.read(P.K.wish, {}); }
  function entries() {
    return Object.entries(all()).map(([k, v]) => {
      const i = k.indexOf(':');
      return { key: k, type: k.slice(0, i), name: k.slice(i + 1), have: Array.isArray(v && v.have) ? v.have : [] };
    });
  }
  const has = (type, name) => keyOf(type, name) in all();
  /** 畫面與提醒用的清單：隱藏時當作沒有願望 */
  const shownEntries = () => (g.WFWish.visible ? entries() : []);

  function toggle(type, name) {
    const w = all();
    const k = keyOf(type, name);
    if (k in w) delete w[k]; else w[k] = {};
    P.write(P.K.wish, w);
    return k in w;
  }

  /** 標記某個 Prime 部件已經有／還沒有 */
  function setHave(type, name, part, on) {
    const w = all();
    const k = keyOf(type, name);
    if (!(k in w)) return;
    const set = new Set((w[k] && w[k].have) || []);
    if (on) set.add(part); else set.delete(part);
    w[k] = { have: [...set] };
    P.write(P.K.wish, w);
  }

  /** 某個物品名稱是否符合願望名稱：同名，或是它的部件（'Mag Prime Systems' 屬於 'Mag Prime'） */
  const matchesName = (wish, item) => item === wish || item.startsWith(wish + ' ');

  /**
   * 一個 Prime 項目的狀況。ctx = { index, data, refine, inv, sale(relicName)→bool, tierOpen(tier)→n, owned }
   * 回傳 { it, parts:[{ full, label, have, sources:[{ name, avail, sale, rarity, chance, own, open }], obtainable }], status }
   * status：'owned'（已擁有）／'drop'（遺物或任務可獲取）／'sale'（只有 Varzia 販售）／'vault'（入庫中）
   */
  function itemStatus(entry, ctx) {
    const it = ctx.index.byName.get(entry.name);
    if (!it) return null;
    if (!it.prime) return { it, parts: [], status: ctx.owned[entry.name] ? 'owned' : 'base' };
    const parts = it.parts.map((c) => {
      const label = c.full || c.name;
      const have = entry.have.includes(label);
      let sources = [];
      let obtainable = false;
      if (c.full) {
        sources = g.WFRelics.sources(ctx.data, c.full, ctx.refine, false).map((s) => {
          const sale = !s.avail && ctx.sale(s.name);
          const inv = ctx.inv[s.name];
          return { name: s.name, avail: s.avail, sale, rarity: s.rarity, chance: s.chance, own: inv ? inv.n || 0 : 0, open: ctx.tierOpen(s.name.split(' ')[0]) };
        });
        obtainable = sources.some((s) => s.avail || s.sale);
      } else {
        obtainable = !!c.drops; // 不從遺物掉的 Prime（佩麗塔叛亂掉落…）
      }
      return { full: c.full || '', label, have, sources, obtainable, drops: c.drops || null };
    });
    const missing = parts.filter((p) => !p.have);
    let status;
    if (ctx.owned[entry.name] || !missing.length) status = 'owned';
    else if (missing.every((p) => p.obtainable)) status = missing.some((p) => !p.sources.some((s) => s.avail) && p.sources.some((s) => s.sale)) ? 'sale' : 'drop';
    else status = 'vault';
    return { it, parts, status };
  }

  /**
   * 願望裡還缺的部件，可以從哪些遺物拿到：Map(遺物名 → [{ item, part }])。
   * 只收目前拿得到的遺物（任務掉落或 Varzia 販售）。ctx 同 itemStatus
   */
  function wantedRelics(list, ctx) {
    const out = new Map();
    for (const e of list) {
      if (e.type !== 'item') continue;
      const st = itemStatus(e, ctx);
      if (!st || st.status === 'owned') continue;
      for (const p of st.parts) {
        if (p.have) continue;
        for (const s of p.sources) {
          if (!(s.avail || s.sale)) continue;
          if (!out.has(s.name)) out.set(s.name, []);
          out.get(s.name).push({ item: e.name, part: p.label });
        }
      }
    }
    return out;
  }

  /** Baro 的商品裡，哪些在願望清單上。items＝[{ item: 英文名 }]；回傳 [{ item, wish }] */
  function baroHits(list, items) {
    const out = [];
    for (const it of items) {
      const hit = list.find((e) => matchesName(e.name, it.item));
      if (hit) out.push({ item: it.item, wish: hit.name });
    }
    return out;
  }

  /** 這一輪 Resurgence 的遺物裡，哪些 Prime 在願望清單上（Prime 戰甲／武器的部件出現在 Varzia 的遺物裡）。回傳願望名稱陣列 */
  function resurgenceHits(list, relicNames, index) {
    const wanted = new Set();
    for (const r of relicNames) {
      const rel = index.relicByName.get(r);
      if (!rel) continue;
      for (const w of rel.rewards) {
        const hit = list.find((e) => e.type === 'item' && matchesName(e.name, w.full));
        if (hit) wanted.add(hit.name);
      }
    }
    return [...wanted];
  }

  g.WFWish = { visible, keyOf, entries, shownEntries, has, toggle, setHave, itemStatus, wantedRelics, baroHits, resurgenceHits, matchesName };
})(window);
