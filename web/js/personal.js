/* 個人資料：願望清單、已擁有、待辦、遺物庫存的存取，以及整份備份的匯出／匯入。
 * 全部存在這個瀏覽器的 localStorage（網頁版與 exe 分開、不會跨裝置同步），所以提供匯出／匯入檔把資料帶著走。
 * 資料有變動時對 window 發出 'wf-personal' 事件，其他頁面據此重畫。 */
(function (g) {
  'use strict';

  const K = {
    wish: 'wf.wish.v1', // { 'item:Mag Prime': { have: ['Systems Blueprint'] }, 'arcane:Arcane Energize': {}, 'baro:某物品': {} }
    owned: 'wf.owned.v1', // { 'Mag Prime': true }
    todo: 'wf.todo.v1', // [{ id, text, every: 'daily'|'weekly'|'once', done: 完成時間(毫秒) }]
    relics: 'wf.relicinv.v1', // { 'Lith S20': { n: 3, r: 0..3 } }
    seen: 'wf.wishseen.v1', // 已經提醒過的願望（Baro、Resurgence），避免重複通知
  };
  // 匯出入的範圍：個人資料＋既有的勾選（巫妖、賦能）與提醒設定。快取（遺物資料）與分頁記憶不在內
  const BACKUP_KEYS = [K.wish, K.owned, K.todo, K.relics, 'wf.lich.v1', 'wf.arcanes.v1', 'wf.world.v1', 'wf.cetus.v1', 'wf.lich.valence'];

  function read(key, fallback) {
    try {
      const v = JSON.parse(localStorage.getItem(key));
      return v && typeof v === 'object' ? v : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* 空間不足或被停用：略過 */ }
    if (typeof g.dispatchEvent === 'function' && typeof g.CustomEvent === 'function') g.dispatchEvent(new g.CustomEvent('wf-personal', { detail: { key } }));
  }

  /* ── 備份 ── */
  function exportAll(now) {
    const data = {};
    for (const key of BACKUP_KEYS) {
      const v = read(key, null);
      if (v == null) continue;
      if (key === 'wf.world.v1' && v.seen) { const { seen, ...rest } = v; data[key] = rest; } else data[key] = v; // seen 是執行中的紀錄，不用帶
    }
    return { app: 'wf-tool', version: 1, exportedAt: new Date(now == null ? Date.now() : now).toISOString(), data };
  }

  /** 匯入備份（只收白名單裡的欄位）。回傳 { ok, keys } 或 { ok:false, error } */
  function importAll(text) {
    let obj;
    try { obj = JSON.parse(text); } catch (e) { return { ok: false, error: '不是有效的 JSON 檔' }; }
    if (!obj || obj.app !== 'wf-tool' || !obj.data || typeof obj.data !== 'object') return { ok: false, error: '這不是本工具匯出的備份檔' };
    const keys = Object.keys(obj.data).filter((k) => BACKUP_KEYS.includes(k) && obj.data[k] && typeof obj.data[k] === 'object');
    if (!keys.length) return { ok: false, error: '備份檔裡沒有可匯入的資料' };
    keys.forEach((k) => write(k, obj.data[k]));
    return { ok: true, keys };
  }

  /* ── 重置時間：每日＝每天 UTC 0:00，每週＝週一 UTC 0:00 ── */
  const DAY = 86400000;
  const weekday = (day) => (day + 3) % 7; // 1970-01-01 是週四；週一 = 0

  function lastReset(every, now) {
    const day = Math.floor(now / DAY);
    if (every === 'daily') return day * DAY;
    if (every === 'weekly') return (day - weekday(day)) * DAY;
    return 0;
  }
  function nextReset(every, now) {
    return every === 'daily' ? lastReset('daily', now) + DAY : every === 'weekly' ? lastReset('weekly', now) + 7 * DAY : 0;
  }
  /** 待辦是否已完成：一次性的勾了就算；每日／每週的要在最近一次重置之後勾的才算 */
  function isDone(todo, now) {
    if (!todo.done) return false;
    return todo.every === 'once' || todo.done >= lastReset(todo.every, now);
  }

  g.WFPersonal = { K, read, write, exportAll, importAll, lastReset, nextReset, isDone, BACKUP_KEYS };
})(window);
