/* 每日／每週任務：把官方世界狀態或 api.warframestat.us/pc 整成同一種格式（不碰畫面、不翻譯；畫面在 tasks.js）。
 * 任務類型、節點、首領、突擊詞綴用英文名稱（跟 warframestat 一樣，翻譯沿用 i18n.js）；
 * 探研條件、月曆、午夜電波用遊戲代碼（tasks-names.js 查表）。抓不到的區塊是 null 或空陣列。 */
(function (g) {
  'use strict';

  const DAY = 86400000;
  const WEEK = 7 * DAY;
  const dateMs = (d) => (d && d.$date ? Number(d.$date.$numberLong) : Date.parse(d));
  const last = (p) => String(p || '').split('/').pop();
  const names = () => g.WFWorldNames || { nodes: {}, missions: {}, factions: {} };
  const taskNames = () => g.WFTaskNames || { modifiers: {}, bosses: {}, calChallengeEn: {}, upgrades: {} };

  /** 下一次週一 UTC 0:00（1970-01-01 是週四） */
  const nextMonday = (now) => {
    const day = Math.floor(now / DAY);
    return (day - ((day + 3) % 7)) * DAY + WEEK;
  };

  /* 鋼韌之道榮譽的輪替官方世界狀態沒有，照 warframestat 的算法自己算：2020-11-16 起每週一項、8 週一輪。
   * 清單取自 WFCD warframe-worldstate-data 的 steelPath.json */
  const STEEL_START = Date.UTC(2020, 10, 16);
  const STEEL = [
    ['Umbra Forma Blueprint', 150], ['50,000 Kuva', 55], ['Kitgun Riven Mod', 75], ['3x Forma', 75],
    ['Zaw Riven Mod', 75], ['30,000 Endo', 150], ['Rifle Riven Mod', 75], ['Shotgun Riven Mod', 75],
  ];
  function steelPath(now) {
    const i = Math.floor((now - STEEL_START) / WEEK) % STEEL.length;
    const at = (k) => ({ name: STEEL[(i + k) % STEEL.length][0], cost: STEEL[(i + k) % STEEL.length][1] });
    return { end: nextMonday(now), current: at(0), upcoming: [at(1), at(2), at(3)] };
  }

  /** 清單裡現在有效的那一筆；都不在期間內（資料過舊）就取第一筆，畫面會顯示等待更新 */
  const active = (list, now, start, end) =>
    (list || []).find((x) => dateMs(x[start]) <= now && dateMs(x[end]) > now) || (list || [])[0] || null;

  /* ── 官方世界狀態 ── */
  function official(ws, now) {
    const N = names();
    const T = taskNames();
    const node = (code) => (N.nodes[code] ? N.nodes[code][0] : code);
    const mode = (code) => N.missions[code] || code;
    const boss = (code) => T.bosses[code] || code;
    const pick = (list) => active(list, now, 'Activation', 'Expiry');
    const end = (x) => dateMs(x.Expiry);

    const so = pick(ws.Sorties);
    const lite = pick(ws.LiteSorties);
    const xp = pick(ws.EndlessXpSchedule);
    const desc = pick(ws.Descents);
    const cal = pick(ws.KnownCalendarSeasons);
    const season = ws.SeasonInfo;
    const choices = (category) => ((xp.CategoryChoices || []).find((c) => c.Category === category) || {}).Choices || [];

    const calEvent = (e) => {
      if (e.type === 'CET_CHALLENGE') return { kind: 'challenge', key: last(e.challenge).toLowerCase() };
      if (e.type === 'CET_UPGRADE') return { kind: 'upgrade', key: last(e.upgrade) };
      if (e.type === 'CET_REWARD') return { kind: 'reward', key: String(e.reward) }; // 保留大小寫，查不到名稱時才能拆字
      return null;
    };

    return {
      sortie: so && {
        end: end(so),
        boss: boss(so.Boss),
        missions: (so.Variants || []).map((v) => ({ type: mode(v.missionType), node: node(v.node), modifier: T.modifiers[v.modifierType] || v.modifierType })),
      },
      archon: lite && {
        end: end(lite),
        boss: boss(lite.Boss),
        missions: (lite.Missions || []).map((m) => ({ type: mode(m.missionType), node: node(m.node) })),
      },
      archimedea: (ws.Conquests || []).filter((c) => dateMs(c.Activation) <= now).map((c) => ({
        end: end(c),
        type: c.Type === 'CT_HEX' ? 'hex' : 'lab',
        missions: (c.Missions || []).map((m) => {
          const normal = (m.difficulties[0] || {}).risks || [];
          const hard = (m.difficulties[1] || {}).risks || [];
          return {
            type: mode(m.missionType),
            deviation: (m.difficulties[0] || {}).deviation || '',
            risks: [...normal.map((code) => ({ code, elite: false })), ...hard.filter((code) => !normal.includes(code)).map((code) => ({ code, elite: true }))],
          };
        }),
        personal: c.Variables || [],
      })),
      duviri: xp && { end: end(xp), normal: choices('EXC_NORMAL'), hard: choices('EXC_HARD') },
      descendia: desc && {
        end: end(desc),
        floors: (desc.Challenges || []).map((f) => ({ n: f.Index, type: f.Type, challenge: f.Challenge })),
      },
      calendar: cal && {
        end: end(cal),
        days: (cal.Days || []).filter(Boolean).map((d) => ({ day: d.day, events: (d.events || []).map(calEvent).filter(Boolean) })),
      },
      nightwave: season && {
        end: end(season),
        challenges: (season.ActiveChallenges || []).map((c) => ({
          key: last(c.Challenge).toLowerCase(), daily: !!c.Daily, elite: /\/WeeklyHard\//.test(c.Challenge), end: end(c),
        })),
      },
      steel: steelPath(now),
    };
  }

  /* ── api.warframestat.us/pc（網站版備援）── */
  function warframestat(all, now) {
    const T = taskNames();
    const end = (x) => Date.parse(x.expiry);
    const upgradeByName = {};
    for (const [code, v] of Object.entries(T.upgrades)) upgradeByName[v[0]] = code;
    const dayOfYear = (iso) => Math.round((Date.parse(iso) - Date.UTC(1999, 0, 1)) / DAY) + 1;

    const so = all.sortie;
    const hunt = all.archonHunt;
    const duv = all.duviriCycle;
    const desc = all.descendia;
    const cal = all.calendar;
    const wave = all.nightwave;
    const choices = (key) => (((duv && duv.choices) || []).find((c) => c.categoryKey === key) || {}).choices || [];

    const calEvent = (e) => {
      if (e.challenge) return { kind: 'challenge', key: T.calChallengeEn[e.challenge.title + '|' + e.challenge.description] || '', title: e.challenge.title, desc: e.challenge.description };
      if (e.upgrade) return { kind: 'upgrade', key: upgradeByName[e.upgrade.title] || '', title: e.upgrade.title, desc: e.upgrade.description };
      if (e.reward) return { kind: 'reward', key: String(e.uniqueName || ''), title: e.reward };
      return null;
    };

    return {
      sortie: so && {
        end: end(so),
        boss: so.boss,
        missions: (so.variants || []).map((v) => ({ type: v.missionType, node: v.node, modifier: v.modifier })),
      },
      archon: hunt && {
        end: end(hunt),
        boss: hunt.boss,
        missions: (hunt.missions || []).map((m) => ({ type: m.type, node: m.node })),
      },
      archimedea: (all.archimedeas || []).map((c) => ({
        end: end(c),
        // warframestat 把 CT_HEX 顯示成 'C T_ H E X'
        type: String(c.typeKey || c.type).replace(/\s/g, '').includes('HEX') ? 'hex' : 'lab',
        missions: (c.missions || []).map((m) => ({
          type: m.missionType,
          deviation: (m.deviation || {}).key || '',
          risks: (m.risks || []).map((r) => ({ code: r.key, elite: !!r.isHard })),
        })),
        personal: (c.personalModifiers || []).map((p) => p.key),
      })),
      // duviriCycle 的 expiry 是兩小時一次的情緒循環，不是可選裝備的換週時間
      duviri: duv && duv.choices && { end: nextMonday(now), normal: choices('EXC_NORMAL'), hard: choices('EXC_HARD') },
      descendia: desc && {
        end: end(desc),
        floors: (desc.challenges || []).map((f) => ({ n: f.index, type: f.typeKey, challenge: f.challengeKey })),
      },
      calendar: cal && {
        end: end(cal),
        days: (cal.days || []).map((d) => ({ day: dayOfYear(d.date), events: (d.events || []).map(calEvent).filter(Boolean) })),
      },
      nightwave: wave && {
        end: end(wave),
        challenges: (wave.activeChallenges || []).map((c) => ({
          key: String(c.id).replace(/^\d+/, ''), daily: !!c.isDaily, elite: !!c.isElite, end: end(c), title: c.title, desc: c.desc,
        })),
      },
      steel: steelPath(now),
    };
  }

  /** 依內容判斷是哪一種來源；兩種都不是就丟錯，讓呼叫端改用備援 */
  function parse(raw, now) {
    const t = now == null ? Date.now() : now;
    if (raw && Array.isArray(raw.ActiveMissions)) return official(raw, t);
    if (raw && raw.sortie) return warframestat(raw, t);
    throw new Error('not a worldstate');
  }

  g.WFTasksParse = { parse, steelPath, nextMonday };
})(window);
