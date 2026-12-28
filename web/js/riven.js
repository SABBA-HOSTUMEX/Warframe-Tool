/* 紫卡計算（不碰畫面；畫面在 riven-tab.js）。規則依 Warframe Wiki「Riven Mods」：
 *   v ＝ base8 ×（等級＋1）／9 × 傾向 1.2 × L × W，W ∈ [0.9, 1.1]
 *   base8 ＝ 8 級、傾向 1、L 1、W 1 時的顯示值（riven-data.js 由官方 ExportUpgrades 產生）
 * 顯示：一般詞條顯示 v（reverse 的詞條顯示 −v，例如彈藥效率）；陣營傷害顯示倍率 ×(1＋v)。
 * 拼接（44.1）：拼接詞條一定是正面、一張卡最多一個，隨機值沿用被消耗兩詞條中較高者，正負詞條數不變。 */
(function (g) {
  'use strict';

  const DISPOSITION = 1.2; // Wiki：傾向已取消，所有武器固定 1.2
  const W_MIN = 0.9;
  const W_MAX = 1.1;
  // 遊戲顯示會四捨五入：容許「顯示位數的一半」的誤差（陣營倍率顯示到小數第二位，其餘第一位）
  const HALF_STEP = { x: 0.005, m: 0.05, '%': 0.05, s: 0.05, '': 0.05 };

  const L_TABLE = {
    '2/0': { pos: 0.99, neg: 0 },
    '3/0': { pos: 0.75, neg: 0 },
    '2/1': { pos: 1.2375, neg: -0.495 },
    '3/1': { pos: 0.9375, neg: -0.75 },
  };

  /** 正負詞條數 → 倍率；不合法的組合回 null */
  const L = (nPos, nNeg) => L_TABLE[nPos + '/' + nNeg] || null;

  /** W＝1 時的 v（內部值，未轉顯示） */
  function baseV(stat, rank, nPos, nNeg, isNeg) {
    const l = L(nPos, nNeg);
    if (!l) return null;
    return stat.base8 * (rank + 1) / 9 * DISPOSITION * (isNeg ? l.neg : l.pos);
  }

  const toDisplay = (stat, v) => (stat.unit === 'x' ? 1 + v : stat.reverse ? -v : v);
  const fromDisplay = (stat, x) => (stat.unit === 'x' ? x - 1 : stat.reverse ? -x : x);

  /** 範圍：lo＝W 0.9、hi＝W 1.1、mid＝W 1（顯示值） */
  function range(stat, rank, nPos, nNeg, isNeg) {
    const v1 = baseV(stat, rank, nPos, nNeg, isNeg);
    if (v1 === null) return null;
    return { lo: toDisplay(stat, v1 * W_MIN), mid: toDisplay(stat, v1), hi: toDisplay(stat, v1 * W_MAX) };
  }

  /** 卡上數值在範圍裡的位置：u＝0（下限）～1（上限）；負面詞條不論打正負號都以大小比對 */
  function position(stat, rank, nPos, nNeg, isNeg, x) {
    const v1 = baseV(stat, rank, nPos, nNeg, isNeg);
    if (v1 === null || !v1 || x === null || x === undefined || Number.isNaN(x)) return null;
    const v = fromDisplay(stat, x);
    const w = Math.abs(v) / Math.abs(v1);
    const u = (w - W_MIN) / (W_MAX - W_MIN);
    const tol = (HALF_STEP[stat.unit] || 0.05) / (Math.abs(v1) * (W_MAX - W_MIN));
    // 陣營傷害的倍率方向要對（正面 >×1、負面 <×1）：打成 0.47 這類錯誤不能用絕對值硬算
    const signOk = stat.unit !== 'x' || Math.sign(v) === Math.sign(v1);
    return { u, ok: signOk && u >= -tol && u <= 1 + tol };
  }

  const countOf = (lines) => ({ nPos: lines.filter((l) => !l.neg).length, nNeg: lines.filter((l) => l.neg).length });

  /** 卡上能成立的拼接 → [{a, b, out, range, u, value, replacementNeg}]；lines＝[{tag, neg, value}] */
  function splices(typeData, lines, rank) {
    const byTag = new Map(typeData.stats.map((s) => [s.tag, s]));
    const used = lines.filter((l) => l.tag && byTag.has(l.tag));
    if (used.some((l) => byTag.get(l.tag).spliced)) return []; // 一張卡只能有一個拼接詞條
    const { nPos, nNeg } = countOf(used);
    if (!L(nPos, nNeg)) return [];
    const find = (tag) => used.find((l) => l.tag === tag);
    const out = [];
    for (const r of typeData.recipes) {
      const a = find(r.a);
      const b = find(r.b);
      if (!a || !b) continue;
      const stat = byTag.get(r.out);
      const pa = position(byTag.get(a.tag), rank, nPos, nNeg, a.neg, a.value);
      const pb = position(byTag.get(b.tag), rank, nPos, nNeg, b.neg, b.value);
      const u = pa && pb && pa.ok && pb.ok ? Math.min(1, Math.max(0, pa.u, pb.u)) : null;
      const v1 = baseV(stat, rank, nPos, nNeg, false); // 拼接詞條佔一個正面位置（正負數不變）
      out.push({
        a: r.a, b: r.b, out: r.out,
        range: range(stat, rank, nPos, nNeg, false),
        u,
        value: u === null ? null : toDisplay(stat, v1 * (W_MIN + (W_MAX - W_MIN) * u)),
        replacementNeg: a.neg || b.neg, // 補上的隨機詞條：被消耗的有負面就是負面
      });
    }
    return out;
  }

  /** 由紫卡名稱反推正面詞條 → 可能的組合 [[tag, ...], ...]（對不上回傳 []）。
   * 名稱＝[字首-]字首＋字尾，例如 Critatis、Visi-critatis；前面帶武器名稱時只看最後一段。負面詞條不在名稱裡。 */
  function parseName(typeData, name) {
    const word = String(name || '').trim().split(/\s+/).pop().toLowerCase();
    const parts = word.split('-');
    if (!word || parts.length > 2) return [];
    const stats = typeData.stats.filter((s) => s.prefix && s.suffix);
    const byPrefix = (p) => stats.filter((s) => s.prefix === p);
    const last = parts[parts.length - 1];
    const groups = parts.slice(0, -1).map(byPrefix); // 連字號前的每段都是一個字首
    const tails = [];
    for (const a of stats) {
      if (!last.startsWith(a.prefix)) continue;
      for (const b of stats) if (a.prefix + b.suffix === last) tails.push([a, b]);
    }
    const out = new Map();
    const pick = (i, chosen) => {
      if (i === groups.length) {
        for (const [a, b] of tails) {
          const all = chosen.concat([a, b]);
          if (new Set(all.map((s) => s.tag)).size !== all.length) continue;
          if (all.filter((s) => s.spliced).length > 1) continue;
          const tags = all.map((s) => s.tag);
          out.set(tags.slice().sort().join('|'), tags);
        }
        return;
      }
      groups[i].forEach((s) => pick(i + 1, chosen.concat([s])));
    };
    pick(0, []);
    return [...out.values()];
  }

  g.WFRiven = { DISPOSITION, L, range, position, toDisplay, fromDisplay, splices, countOf, parseName };
})(window);
