/* 裂縫與入侵的判斷邏輯（不碰畫面、不翻譯；畫面在 world.js）。
 * 資料是 api.warframestat.us/pc/fissures 與 /pc/invasions 的原樣。
 * 規則 rule = { tiers: ['Axi', …], modes: ['normal' | 'hard' | 'storm', …], type: 'Survival' }，空的代表不限。
 * seen = { id: 到期毫秒 }：提醒過的裂縫／入侵，重新整理後也不會再提醒。 */
(function (g) {
  'use strict';

  const TIERS = ['Lith', 'Meso', 'Neo', 'Axi', 'Requiem', 'Omnia'];
  const INVASION_KEEP = 3 * 24 * 3600 * 1000; // 入侵沒有結束時間，提醒紀錄留 3 天

  /* 入侵可能出現的獎勵（Warframe Wiki 的入侵獎勵表）。武器以名稱開頭比對，任何部件都算。
   * zh 留空的由畫面用 WFI18n.name 補上官方譯名 */
  const WATCH = [
    { group: '特殊藍圖', keys: ['Orokin Reactor', 'Orokin Catalyst', 'Exilus Adapter', 'Forma'] },
    { group: '武器', keys: ['Karak Wraith', 'Latron Wraith', 'Strun Wraith', 'Twin Vipers Wraith', 'Sheev', 'Dera Vandal', 'Snipetron Vandal'] },
    { group: '資源', keys: ['Detonite Injector', 'Fieldron', 'Mutagen Mass', 'Mutalist Alad V Nav Coordinate'] },
  ].map((x) => ({ group: x.group, keys: x.keys.map((key) => ({ key, zh: '' })) }));
  const WATCH_KEYS = WATCH.flatMap((x) => x.keys.map((k) => k.key)).sort((a, b) => b.length - a.length);

  const modeOf = (f) => (f.isStorm ? 'storm' : f.isHard ? 'hard' : 'normal');

  const matchRule = (f, rule) =>
    (!rule.tiers.length || rule.tiers.includes(f.tier)) &&
    (!rule.modes.length || rule.modes.includes(modeOf(f))) &&
    (!rule.type || rule.type === f.missionType);

  /** 篩選後依等級分組（古紀 → 全能），組內快結束的在前；已過期的不列 */
  function groupFissures(list, filter, now) {
    const live = list.filter((f) => Date.parse(f.expiry) > now && matchRule(f, filter));
    return TIERS
      .map((tier) => ({ tier, items: live.filter((f) => f.tier === tier).sort((a, b) => Date.parse(a.expiry) - Date.parse(b.expiry)) }))
      .filter((x) => x.items.length);
  }

  function sideRewards(side) {
    const r = (side && side.reward) || {};
    return {
      faction: (side && side.faction) || '',
      items: [
        ...(r.countedItems || []).map((c) => ({ name: c.type, count: c.count || 1 })),
        ...(r.items || []).map((name) => ({ name, count: 1 })),
      ],
    };
  }

  const rewardsOf = (inv) => ({ attacker: sideRewards(inv.attacker), defender: sideRewards(inv.defender) });

  /** 獎勵名稱 → 勾選清單的 key；不在清單裡的就用名稱本身（畫面列在「其他」） */
  const watchKeyOf = (name) => WATCH_KEYS.find((k) => name.startsWith(k)) || name;

  function invasionMatches(inv, watched) {
    const r = rewardsOf(inv);
    const keys = [...r.attacker.items, ...r.defender.items].map((x) => watchKeyOf(x.name));
    return [...new Set(keys.filter((k) => watched.has(k)))];
  }

  /** 目前符合提醒條件的裂縫與入侵 */
  function matching(now, fissures, invasions, rules, watched) {
    return {
      fissures: fissures.filter((f) => Date.parse(f.expiry) > now && rules.some((r) => matchRule(f, r))),
      invasions: invasions.filter((i) => !i.completed && invasionMatches(i, watched).length),
    };
  }

  function pruned(seen, now) {
    const out = {};
    for (const id in seen) if (seen[id] > now) out[id] = seen[id];
    return out;
  }

  function remember(seen, now, m) {
    m.fissures.forEach((f) => { seen[f.id] = Date.parse(f.expiry); });
    m.invasions.forEach((i) => { seen[i.id] = now + INVASION_KEEP; });
    return seen;
  }

  /** 還沒提醒過的符合項目；回傳新的 seen（不改傳入的） */
  function newAlerts(seen, now, fissures, invasions, rules, watched) {
    const next = pruned(seen, now);
    const m = matching(now, fissures, invasions, rules, watched);
    const fresh = { fissures: m.fissures.filter((f) => !(f.id in next)), invasions: m.invasions.filter((i) => !(i.id in next)) };
    return { ...fresh, seen: remember(next, now, fresh) };
  }

  /** 新建規則／新勾獎勵時：目前已經在畫面上的符合項目記為已提醒，不發通知 */
  const markSeen = (seen, now, fissures, invasions, rules, watched) =>
    remember(pruned(seen, now), now, matching(now, fissures, invasions, rules, watched));

  /** 資料來源卡住的判斷：有裂縫但全部過期（遊戲裡隨時都有裂縫）→ 回傳最新一筆的開始時間；正常回傳 0 */
  function staleSince(fissures, now) {
    if (!fissures.length || fissures.some((f) => Date.parse(f.expiry) > now)) return 0;
    return Math.max(...fissures.map((f) => Date.parse(f.activation) || 0));
  }

  g.WFWorld = { TIERS, WATCH, modeOf, matchRule, groupFissures, rewardsOf, watchKeyOf, invasionMatches, newAlerts, markSeen, staleSince };
})(window);
