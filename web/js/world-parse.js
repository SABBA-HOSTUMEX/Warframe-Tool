/* 官方世界狀態（api.warframe.com/cdn/worldState.php）→ 跟 api.warframestat.us 一樣的裂縫／入侵格式。
 * 這樣 world-data.js 的篩選提醒、world.js 的畫面與 i18n.js 的翻譯都不用分兩套。
 * 代碼對照表在 world-names.js（scripts/gen_world.js 產生）。 */
(function (g) {
  'use strict';

  const TIER = { VoidT1: 'Lith', VoidT2: 'Meso', VoidT3: 'Neo', VoidT4: 'Axi', VoidT5: 'Requiem', VoidT6: 'Omnia' };

  const date = (d) => new Date(Number(d && d.$date && d.$date.$numberLong)).toISOString();
  const id = (x) => (x._id && (x._id.$oid || x._id.$id)) || '';

  function parse(ws, names) {
    if (!ws || !Array.isArray(ws.ActiveMissions)) throw new Error('not a worldstate');
    const N = names || g.WFWorldNames || { nodes: {}, missions: {}, factions: {}, items: {} };
    const node = (code) => N.nodes[code] || [code, '', ''];
    const faction = (code) => N.factions[code] || code || '';
    // 查不到的物品：路徑最後一段拆字，例如 NewThingComponent → New Thing Component
    const item = (p) => N.items[String(p).toLowerCase()] ||
      String(p).split('/').pop().replace(/([a-z])([A-Z])/g, '$1 $2');

    const fissure = (m, storm) => {
      const [name, enemy, type] = node(m.Node);
      return {
        id: id(m),
        activation: date(m.Activation),
        expiry: date(m.Expiry),
        node: name,
        missionType: storm ? type : N.missions[m.MissionType] || m.MissionType,
        enemy,
        tier: TIER[storm ? m.ActiveMissionTier : m.Modifier] || m.Modifier || m.ActiveMissionTier,
        isHard: !storm && !!m.Hard,
        isStorm: storm,
      };
    };

    // 沒有獎勵的一方是空陣列 []
    const reward = (r) => ({
      countedItems: ((r && r.countedItems) || []).map((c) => ({ type: item(c.ItemType), count: c.ItemCount || 1 })),
      items: ((r && r.items) || []).map(item),
    });

    const invasion = (i) => {
      const vsInfestation = i.Faction === 'FC_INFESTATION' || i.DefenderFaction === 'FC_INFESTATION';
      return {
        id: id(i),
        activation: date(i.Activation),
        node: node(i.Node)[0],
        attacker: { faction: faction(i.Faction), reward: reward(i.AttackerReward) },
        defender: { faction: faction(i.DefenderFaction), reward: reward(i.DefenderReward) },
        vsInfestation,
        completion: (1 + (i.Count || 0) / (i.Goal || 1)) * (vsInfestation ? 100 : 50),
        completed: !!i.Completed,
      };
    };

    return {
      fissures: [
        ...ws.ActiveMissions.filter((m) => /^VoidT/.test(m.Modifier || '')).map((m) => fissure(m, false)),
        ...(ws.VoidStorms || []).map((m) => fissure(m, true)),
      ],
      invasions: (ws.Invasions || []).map(invasion),
    };
  }

  g.WFWorldParse = { parse };
})(window);
