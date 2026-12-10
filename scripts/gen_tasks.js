// 產生 web/js/tasks-names.js：每日／每週任務頁籤用的代碼對照表。
// 中文取自官方 PublicExport（calamity-inc/warframe-public-export-plus 整理的版本），
// 官方沒有匯出的（突擊詞綴、探研條件、1999 月曆增益）用 WFCD 的英文名稱，中文說明另寫在 tasks-text.js。
// 用法：node scripts/gen_tasks.js（遊戲新增午夜電波挑戰、探研條件時重跑一次）
const fs = require('fs');
const path = require('path');

const PE = 'https://raw.githubusercontent.com/calamity-inc/warframe-public-export-plus/senpai/';
const WFCD = 'https://raw.githubusercontent.com/WFCD/warframe-worldstate-data/master/data/';

async function get(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(url + ': HTTP ' + res.status);
  return res.json();
}

const last = (p) => String(p).split('/').pop();

async function main() {
  const [en, tc, challenges, sortie, languages] = await Promise.all([
    get(PE + 'dict.en.json'), get(PE + 'dict.tc.json'), get(PE + 'ExportChallenges.json'),
    get(WFCD + 'sortieData.json'), get(WFCD + 'languages.json'),
  ]);

  // 英文值 → 官方繁中（同一個英文可能有多個 key，取第一個）
  const zhByEn = new Map();
  for (const k in en) {
    const v = String(en[k]).trim().toLowerCase();
    if (tc[k] && !zhByEn.has(v)) zhByEn.set(v, String(tc[k]).trim());
  }
  const official = (s) => zhByEn.get(String(s).toLowerCase()) || '';

  const bosses = {};
  const bossZh = {};
  for (const [code, b] of Object.entries(sortie.bosses)) {
    bosses[code] = b.name;
    if (official(b.name)) bossZh[b.name] = official(b.name);
  }

  // 午夜電波與 1999 月曆挑戰：用路徑最後一段（小寫）當 key，兩種資料來源都拿得到
  const tasks = {};
  for (const [p, c] of Object.entries(challenges)) {
    if (!/\/Seasons\/|\/Calendar1999\//.test(p)) continue;
    const name = tc[c.name];
    if (!name) continue;
    const desc = tc[c.description] || tc[c.name.replace(/_Name$/, '_Description')] || '';
    tasks[last(p).toLowerCase()] = [name, desc.replace(/\|COUNT\|/g, c.requiredCount).replace(/<[^>]*>\s*/g, '')];
  }

  const conquest = {};
  const upgrades = {};
  const calChallengeEn = {}; // warframestat 的月曆挑戰只給英文標題與說明
  const rewards = {};
  const REWARD = /\/(boosterpacks|miscitems|boosters|fusionbundles|recipes\/components|gameplay)\//;
  for (const [k, v] of Object.entries(languages)) {
    const lk = k.toLowerCase();
    if (!k.includes('/')) {
      if (v.value && v.desc) conquest[k] = [v.value, v.desc];
    } else if (lk.startsWith('/lotus/upgrades/calendar/')) {
      upgrades[last(k)] = [v.value, v.desc || ''];
    } else if (lk.startsWith('/lotus/types/challenges/calendar1999/')) {
      calChallengeEn[v.value + '|' + (v.desc || '')] = last(k).toLowerCase();
    } else if (lk.includes('/storeitems/') && REWARD.test(lk) && v.value) {
      rewards[lk] = [v.value, official(v.value)];
    }
  }

  const out =
    '/* 由 scripts/gen_tasks.js 產生，請勿手動修改。每日／每週任務的代碼對照表。 */\n' +
    'window.WFTaskNames = ' +
    JSON.stringify({ modifiers: sortie.modifierTypes, bosses, bossZh, challenges: tasks, calChallengeEn, conquest, upgrades, rewards }) + ';\n';
  const file = path.join(__dirname, '..', 'web', 'js', 'tasks-names.js');
  fs.writeFileSync(file, out);
  console.log('wrote', file, Math.round(Buffer.byteLength(out) / 1024) + ' KB;',
    Object.keys(tasks).length, 'challenges,', Object.keys(conquest).length, 'conquest,',
    Object.keys(upgrades).length, 'upgrades,', Object.keys(rewards).length, 'rewards');
}

main().catch((e) => { console.error(e); process.exit(1); });
