/* Prime Resurgence（Varzia 重新販售 Prime）：這一輪賣哪些 Prime、哪幾顆遺物、到什麼時候。
 * 資料：官方世界狀態的 PrimeVaultTraders（exe 由主程式代抓、本機 serve.js 走 /api/worldstate），
 * 網站版抓不到官方就改用 api.warframestat.us/pc/vaultTrader。
 *
 * 世界狀態只給「遺物包」的數量（例如 T3VoidProjectionSevagothHydroidVaultA／B ＝ 前紀兩顆），沒有寫是哪幾顆，
 * 所以每一輪賣的遺物名單要手動維護在 ROUNDS。新的一輪出現、名單還沒登錄時，畫面會寫明「名單還沒登錄」，
 * 不會亂猜；名單數量跟官方遺物包數量對不上時也會提醒。 */
(function (g) {
  'use strict';

  const API = 'https://api.warframestat.us/pc/vaultTrader';

  // key ＝ 遺物包名稱 'T1VoidProjection<key>VaultA…' 中間那段。名單來源：Warframe 維基、warframerelics.com 等攻略網站，
  // 並與官方世界狀態的遺物包數量（古紀 1、中紀 1、前紀 2、後紀 2）核對過。
  const ROUNDS = {
    SevagothHydroid: ['Lith S20', 'Meso E8', 'Neo H5', 'Neo N25', 'Axi B10', 'Axi N14'],
  };
  const TIERS = { T1: 'Lith', T2: 'Meso', T3: 'Neo', T4: 'Axi' };
  const TIER_ORDER = ['Lith', 'Meso', 'Neo', 'Axi'];

  const state = { data: null, ts: 0, listeners: [] }; // listeners：資料更新時要重畫的函式

  /** 時間欄位：官方是 {$date:{$numberLong}}，warframestat 是 ISO 字串 */
  function toMs(d) {
    if (d == null) return 0;
    if (typeof d === 'string') return Date.parse(d) || 0;
    return Number(d.$date ? d.$date.$numberLong : d) || 0;
  }

  /** 官方的 PrimeVaultTraders[0] 或 warframestat 的 vaultTrader → 整理後的一輪資料；沒有就回 null */
  function parse(raw, now) {
    if (!raw) return null;
    const start = toMs(raw.Activation || raw.activation);
    const end = toMs(raw.Expiry || raw.expiry);
    const types = (raw.Manifest || raw.inventory || []).map((m) => m.ItemType || m.uniqueName).filter(Boolean);

    const packs = { Lith: 0, Meso: 0, Neo: 0, Axi: 0 };
    const keys = [];
    const primes = [];
    for (const t of types) {
      const p = /\/(T[1-4])VoidProjection(.+?)Vault[A-Z]/.exec(t);
      if (p) {
        packs[TIERS[p[1]]]++;
        if (!keys.includes(p[2])) keys.push(p[2]);
        continue;
      }
      const w = /\/Powersuits\/(?:[^/]+\/)*(\w+?)Prime$/.exec(t);
      if (w) primes.push(w[1].replace(/([a-z])([A-Z])/g, '$1 $2') + ' Prime');
    }
    const key = keys[0] || '';
    const relics = ROUNDS[key] || null;
    const total = TIER_ORDER.reduce((n, k) => n + packs[k], 0);
    const t = now == null ? Date.now() : now;
    return {
      start, end, key, primes, packs, total, relics,
      active: total > 0 && t < end && t >= start,
      // 名單與官方遺物包數量（每個紀元）對得上才算可信
      matches: !!relics && TIER_ORDER.every((k) => relics.filter((r) => r.startsWith(k + ' ')).length === packs[k]),
    };
  }

  async function getJson(url) {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.json();
  }

  async function fetchRaw() {
    try {
      const text = g.wfNative && g.wfNative.worldState
        ? await g.wfNative.worldState()
        : await (async () => {
          const res = await fetch('api/worldstate', { cache: 'no-store' });
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.text();
        })();
      const t = (JSON.parse(text).PrimeVaultTraders || [])[0];
      if (t) return t;
    } catch (e) { /* 網站版：改用 warframestat */ }
    return getJson(API);
  }

  /** 抓資料（15 分鐘內不重抓）。失敗就保留上次的 */
  async function load(force) {
    if (!force && state.data && Date.now() - state.ts < 15 * 60 * 1000) return state.data;
    try {
      state.data = parse(await fetchRaw());
      state.ts = Date.now();
    } catch (e) { /* 保留舊資料 */ }
    state.listeners.forEach((f) => f(state.data));
    return state.data;
  }

  /** 這顆遺物現在 Varzia 有在賣嗎？ */
  const has = (relicName) => !!(state.data && state.data.active && state.data.relics && state.data.relics.includes(relicName));

  function el(tag, props, ...kids) {
    const n = document.createElement(tag);
    if (props) {
      for (const k in props) {
        if (k === 'class') n.className = props[k];
        else if (k === 'text') n.textContent = props[k];
        else n.setAttribute(k, props[k]);
      }
    }
    kids.forEach((c) => c != null && n.append(c));
    return n;
  }

  const fmtDate = (ms) => new Date(ms).toLocaleString('zh-TW', { hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });

  /**
   * 把發光的「Prime Resurgence」按鈕與展開面板畫進 wrap（搜尋框旁）。
   * onPick(遺物名稱)：點面板裡的遺物時呼叫。回傳 { show(bool) }：只在遺物頁籤顯示。
   */
  function mount(wrap, onPick) {
    const I = g.WFI18n;
    const zh = (en) => (I ? I.name(en) : en);
    let tabOn = false;

    const sub = el('small', { class: 'res-sub' });
    const btn = el('button', { type: 'button', class: 'res-btn', 'aria-expanded': 'false', 'aria-controls': 'resPanel' },
      el('span', { class: 'res-spark', 'aria-hidden': 'true', text: '✦' }),
      el('span', { class: 'res-text' }, el('b', { text: 'Prime Resurgence' }), sub));
    const panel = el('div', { class: 'res-panel', id: 'resPanel' });
    panel.hidden = true;
    wrap.append(btn, panel);

    const close = () => { panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
    btn.addEventListener('click', () => {
      panel.hidden = !panel.hidden;
      btn.setAttribute('aria-expanded', String(!panel.hidden));
    });
    document.addEventListener('click', (e) => { if (!wrap.contains(e.target)) close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });

    function render() {
      const d = state.data;
      const on = !!(tabOn && d && d.active);
      wrap.hidden = !on;
      if (!on) { close(); return; }
      sub.textContent = d.primes.map((p) => zh(p).replace(/\s*Prime$/, '')).join('・') + ' · 剩 ' + Math.max(0, Math.ceil((d.end - Date.now()) / 86400000)) + ' 天';

      const body = [
        el('h3', { text: 'Prime Resurgence（Varzia）' }),
        el('p', { class: 'res-line' }, '這一輪：', el('b', { text: d.primes.map(zh).join('、') || '—' })),
        el('p', { class: 'res-line muted', text: '販售到 ' + fmtDate(d.end) + '（約 ' + Math.max(0, Math.ceil((d.end - Date.now()) / 86400000)) + ' 天）' }),
      ];
      if (d.relics) {
        body.push(el('p', { class: 'res-line' }, '遺物，每顆 Aya：'));
        TIER_ORDER.forEach((tier) => {
          const list = d.relics.filter((r) => r.startsWith(tier + ' '));
          if (!list.length) return;
          const row = el('div', { class: 'res-tier' }, el('span', { class: 'res-era', text: I ? I.relic(tier + ' ').trim() : tier }));
          list.forEach((r) => {
            const b = el('button', { type: 'button', class: 'res-relic', title: r + '：點一下看內容', text: I ? I.relic(r) : r });
            b.addEventListener('click', () => { close(); onPick(r); });
            row.append(b);
          });
          body.push(row);
        });
        if (!d.matches) {
          body.push(el('p', { class: 'res-warn', text: '名單與官方的遺物包數量對不上，可能已過時，請以遊戲內 Varzia 為準。' }));
        }
      } else {
        const n = TIER_ORDER.map((k) => I.relic(k + ' ').trim() + ' ' + d.packs[k]).join('、');
        body.push(el('p', { class: 'res-warn', text: '新的一輪，遺物名單還沒登錄。官方資料只有數量（' + n + ' 顆），請到遊戲內 Varzia 查看。' }));
      }
      body.push(el('p', { class: 'res-foot', text: '官方資料只有遺物包數量，遺物名單是手動整理自 Warframe 維基與攻略網站。' }));
      panel.replaceChildren(...body);
    }

    state.listeners.push(render);
    render();
    return { show(on) { tabOn = on; render(); } };
  }

  g.WFResurgence = { parse, load, has, mount, ROUNDS, state };
})(window);
