/* 裂縫入侵頁籤：目前的虛空裂縫與入侵（api.warframestat.us，PC）。
 * 裂縫可篩選、可把篩選存成提醒；入侵可勾選想等的獎勵。判斷邏輯在 world-data.js，提醒用 notify.js。
 * 網頁開著才會抓資料與提醒：有任何提醒設定時，一開網頁就每 60 秒抓一次；沒有就等打開這個頁籤才開始。
 * 設定存在 localStorage 的 wf.world.v1。 */
(function (g) {
  'use strict';

  const API = 'https://api.warframestat.us/pc/';
  const LS = 'wf.world.v1';
  const POLL = 60 * 1000;
  const MODES = [['normal', '一般'], ['hard', '鋼韌之道'], ['storm', '九重天風暴']];
  const MODE_ZH = Object.fromEntries(MODES);
  const W = g.WFWorld;
  const I = g.WFI18n;
  const N = g.WFNotify;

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
  const pad = (n) => String(n).padStart(2, '0');
  const clock = (t, sec) => { const d = new Date(t); return pad(d.getHours()) + ':' + pad(d.getMinutes()) + (sec ? ':' + pad(d.getSeconds()) : ''); };
  function left(ms) {
    const s = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(s / 3600);
    return (h ? h + ':' + pad(Math.floor(s / 60) % 60) : pad(Math.floor(s / 60))) + ':' + pad(s % 60);
  }

  const state = { view: 'fissures', filter: { tiers: [], modes: [], type: '' }, rules: [], watch: [], seen: {} };
  try { Object.assign(state, JSON.parse(localStorage.getItem(LS)) || {}); } catch (e) { /* ignore */ }
  const save = () => { try { localStorage.setItem(LS, JSON.stringify(state)); } catch (e) { /* ignore */ } };

  const data = { fissures: [], invasions: [], ts: 0, failed: false, loading: false };
  let root = null;
  let timer = null;
  const listeners = []; // 每次抓完資料就通知（「我的」頁用現有裂縫標出可跑的遺物）

  const watched = () => new Set(state.watch);
  const WATCH_SET = new Set(W.WATCH.flatMap((x) => x.keys.map((k) => k.key)));
  const keyZh = (key) => I.name(key);
  /** 獎勵名稱：官方有就用官方；Wraith／Vandal 部件（'Strun Wraith Barrel'）用「武器譯名＋部件泛稱」拼 */
  function itemZh(name) {
    const zh = I.name(name);
    if (zh !== name) return zh;
    const key = W.watchKeyOf(name);
    return key !== name && name.startsWith(key + ' ') ? I.name(key) + ' ' + I.part(name.slice(key.length + 1)) : name;
  }
  const tag = (f) => (W.modeOf(f) === 'normal' ? '' : MODE_ZH[W.modeOf(f)]);

  /* ── 抓資料與提醒 ── */
  async function getJson(url) {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.json();
  }

  /* 優先用官方世界狀態（即時）：exe 由主程式代抓，本機 serve.js 走同網域代理 /api/worldstate。
   * Netlify 網站沒有這條路徑（官方會擋雲端代理伺服器），會直接失敗改用 warframestat。
   * warframestat 曾經整整兩小時沒更新，卡住時畫面會顯示「資料來源暫停更新」 */
  async function fetchOfficial() {
    const text = window.wfNative && window.wfNative.worldState
      ? await window.wfNative.worldState()
      : await (async () => {
        const res = await fetch('api/worldstate', { cache: 'no-store' });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.text();
      })();
    const { fissures, invasions } = WFWorldParse.parse(JSON.parse(text));
    return [fissures, invasions];
  }

  /* 備援：warframestat 偶爾會對單項端點回 404「No such worldstate field」，而且被 CDN 快取約 2 分鐘；
   * 這時改抓整包世界狀態（/pc，約 170 KB）取出裂縫與入侵 */
  async function fetchWorld() {
    try { return await fetchOfficial(); } catch (e) { /* 改用 warframestat */ }
    const list = (x) => { if (!Array.isArray(x)) throw new Error('bad data'); return x; };
    try {
      const [f, i] = await Promise.all([getJson(API + 'fissures'), getJson(API + 'invasions')]);
      return [list(f), list(i)];
    } catch (e) {
      const all = await getJson(API.slice(0, -1));
      return [list(all.fissures), list(all.invasions)];
    }
  }

  async function poll() {
    if (data.loading) return;
    data.loading = true;
    try {
      const [fissures, invasions] = await fetchWorld();
      Object.assign(data, { fissures, invasions, ts: Date.now(), failed: false });
      const a = W.newAlerts(state.seen, Date.now(), fissures, invasions, state.rules, watched());
      state.seen = a.seen;
      save();
      announce(a);
    } catch (e) {
      data.failed = true; // 保留上次的資料，下一輪照常重試
    }
    data.loading = false;
    render();
    listeners.forEach((f) => f());
  }

  function startPolling() {
    if (timer) return;
    poll();
    timer = setInterval(poll, POLL);
  }

  const summarize = (list) => list.slice(0, 3).join('；') + (list.length > 3 ? ' 等 ' + list.length + ' 個' : '');
  const fissureText = (f) => I.tier(f.tier) + ' ' + I.modeName(f.missionType) + (tag(f) ? '（' + tag(f) + '）' : '') + '　' + I.solNode(f.node);

  function announce(a) {
    if (a.fissures.length) N.fire('新裂縫', summarize(a.fissures.map(fissureText)));
    if (a.invasions.length) {
      const w = watched();
      N.fire('入侵獎勵', summarize(a.invasions.map((inv) => W.invasionMatches(inv, w).map(keyZh).join('、') + '（' + I.solNode(inv.node) + '）')));
    }
  }

  /* ── 畫面 ── */
  function chip(text, on, onClick) {
    const b = el('button', { type: 'button', class: 'chip-btn', 'aria-pressed': String(!!on), text });
    b.addEventListener('click', onClick);
    return b;
  }

  /** 多選：點一下加入／移除 */
  const toggle = (list, v) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  function update(fn) {
    fn();
    save();
    render();
  }

  function head() {
    let status = '載入中…';
    if (data.ts) status = data.failed ? '連線失敗，顯示 ' + clock(data.ts) + ' 的資料' : '資料更新於 ' + clock(data.ts, true);
    else if (data.failed) status = '載入失敗，稍後自動重試';
    const stale = W.staleSince(data.fissures, Date.now());
    if (stale) status = '資料來源暫停更新（最後資料 ' + clock(stale) + '），稍後自動重試';
    const warn = data.failed || !!stale;
    const reload = el('button', { type: 'button', class: 'btn small', text: '重新整理' });
    reload.addEventListener('click', poll);
    return el('div', { class: 'w-head' },
      el('div', { class: 'chip-row w-views' },
        chip('裂縫', state.view === 'fissures', () => update(() => { state.view = 'fissures'; })),
        chip('入侵', state.view === 'invasions', () => update(() => { state.view = 'invasions'; }))),
      el('span', { class: 'muted' + (warn ? ' w-warn' : ''), text: status }),
      reload);
  }

  const ruleText = (r) => [
    r.tiers.map(I.tier).join('／'),
    r.modes.map((m) => MODE_ZH[m]).join('／'),
    r.type ? I.modeName(r.type) : '',
  ].filter(Boolean).join('・') || '全部裂縫';

  function addRule() {
    const f = state.filter;
    const rule = { tiers: [...f.tiers], modes: [...f.modes], type: f.type };
    if (state.rules.some((r) => JSON.stringify(r) === JSON.stringify(rule))) return;
    update(() => {
      state.rules.push(rule);
      // 現在畫面上已經看得到的不提醒，只提醒之後新出現的
      state.seen = W.markSeen(state.seen, Date.now(), data.fissures, [], [rule], new Set());
    });
    N.ensurePermission();
    startPolling();
  }

  function fissureView() {
    const f = state.filter;
    const types = [...new Set([...data.fissures.map((x) => x.missionType), f.type].filter(Boolean))]
      .sort((a, b) => I.modeName(a).localeCompare(I.modeName(b), 'zh-TW'));
    const sel = el('select', null, el('option', { value: '', text: '全部' }),
      ...types.map((t) => el('option', { value: t, text: I.modeName(t) })));
    sel.value = f.type;
    sel.addEventListener('change', () => update(() => { f.type = sel.value; }));
    const add = el('button', { type: 'button', class: 'btn', text: '＋ 用目前篩選建立提醒' });
    // 還沒拿到資料就建立，無法把「現在已經有的」記為已提醒，資料一到就會全部跳通知；所以先停用
    if (!data.ts) { add.disabled = true; add.title = '資料載入後才能建立提醒'; }
    add.addEventListener('click', addRule);

    const rules = state.rules.map((r, i) => {
      const x = el('button', { type: 'button', class: 'w-x', 'aria-label': '刪除提醒：' + ruleText(r), text: '✕' });
      x.addEventListener('click', () => update(() => { state.rules.splice(i, 1); }));
      return el('span', { class: 'w-rule' }, ruleText(r), x);
    });

    const now = Date.now();
    const groups = W.groupFissures(data.fissures, f, now);
    const list = groups.length
      ? groups.map((gr) => el('section', null,
        el('div', { class: 'list-head' }, el('h2', { text: I.tier(gr.tier) }), el('span', { class: 'muted', text: gr.items.length + ' 個' })),
        el('ul', { class: 'w-list' }, ...gr.items.map((x) => el('li', { class: 'w-row' },
          el('b', { text: I.modeName(x.missionType) }),
          el('span', { text: I.solNode(x.node) }),
          el('span', { class: 'muted', text: I.faction(x.enemy) }),
          tag(x) ? el('span', { class: 'w-tag ' + W.modeOf(x), text: tag(x) }) : el('span'),
          el('span', { class: 'w-left', 'data-exp': String(Date.parse(x.expiry)), text: left(Date.parse(x.expiry) - now) }))))))
      : [el('div', { class: 'empty', text: !data.ts ? '' : W.staleSince(data.fissures, now) ? '資料來源暫停更新，目前沒有可顯示的裂縫。' : '沒有符合的裂縫。' })];

    return el('div', null,
      el('div', { class: 'card filters' },
        el('div', { class: 'field' }, el('span', { text: '等級' }),
          el('div', { class: 'chip-row' }, ...W.TIERS.map((t) => chip(I.tier(t), f.tiers.includes(t), () => update(() => { f.tiers = toggle(f.tiers, t); }))))),
        el('div', { class: 'field' }, el('span', { text: '模式' }),
          el('div', { class: 'chip-row' }, ...MODES.map(([m, zh]) => chip(zh, f.modes.includes(m), () => update(() => { f.modes = toggle(f.modes, m); }))))),
        el('label', { class: 'field' }, el('span', { text: '任務類型' }), sel),
        el('div', { class: 'field w-add' }, el('span', { text: '提醒' }), add),
        rules.length ? el('div', { class: 'w-rules' }, ...rules) : el('p', { class: 'muted w-rules', text: '還沒有提醒。設定好上面的篩選後按「建立提醒」，符合的新裂縫出現時會通知你（網頁要開著）。' })),
      ...list);
  }

  function watchBox(key, zh) {
    const box = el('input', { type: 'checkbox' });
    box.checked = state.watch.includes(key);
    box.disabled = !data.ts; // 同建立提醒：資料載入前不能勾，否則現有的入侵會被當成新出現
    box.addEventListener('change', () => {
      update(() => {
        state.watch = toggle(state.watch, key);
        // 新勾的獎勵：目前已經在畫面上的入侵不提醒
        if (box.checked) state.seen = W.markSeen(state.seen, Date.now(), [], data.invasions, [], new Set([key]));
      });
      if (box.checked) { N.ensurePermission(); startPolling(); }
    });
    return el('label', { class: 'check', title: key }, box, ' ' + (zh || keyZh(key)));
  }

  function invasionView() {
    const active = data.invasions.filter((x) => !x.completed);
    // 「其他」：目前出現、不在固定清單的獎勵，加上勾過但現在沒出現的
    const seenNow = active.flatMap((x) => { const r = W.rewardsOf(x); return [...r.attacker.items, ...r.defender.items]; }).map((it) => W.watchKeyOf(it.name));
    const others = [...new Set([...seenNow, ...state.watch].filter((k) => !WATCH_SET.has(k)))].sort();
    const groups = [...W.WATCH.map((gr) => [gr.group, gr.keys.map((k) => [k.key, k.zh])]), ['其他', others.map((k) => [k, ''])]];

    const w = watched();
    const side = (s) => el('div', { class: 'inv-side' },
      el('b', { text: I.faction(s.faction) }),
      s.items.length
        ? el('span', null, ...s.items.map((it, i) => el('span', { class: w.has(W.watchKeyOf(it.name)) ? 'hit' : '' },
          (i ? '、' : '') + itemZh(it.name) + (it.count > 1 ? ' ×' + it.count : ''))))
        : el('span', { class: 'muted', text: '無' }));

    const list = active.length
      ? el('ul', { class: 'inv-list' }, ...active.map((x) => {
        const r = W.rewardsOf(x);
        const pct = Math.max(0, Math.min(100, x.completion || 0));
        return el('li', { class: 'inv' + (W.invasionMatches(x, w).length ? ' on' : '') },
          el('div', { class: 'inv-node', text: I.solNode(x.node) }),
          el('div', { class: 'inv-sides' }, side(r.attacker), el('span', { class: 'muted', text: 'vs' }), side(r.defender)),
          el('div', { class: 'inv-bar', title: Math.round(pct) + '%' }, el('i', { style: 'width:' + pct + '%' })),
          el('span', { class: 'muted inv-pct', text: Math.round(pct) + '%' }));
      }))
      : el('div', { class: 'empty', text: data.ts ? '目前沒有進行中的入侵。' : '' });

    return el('div', null,
      el('div', { class: 'card' },
        el('div', { class: 'muted', text: '想等的獎勵（勾選後，出現在新的入侵時提醒；網頁要開著）' }),
        ...groups.filter(([, keys]) => keys.length).map(([name, keys]) => el('div', { class: 'w-watch' },
          el('span', { class: 'w-watch-name', text: name }),
          el('div', { class: 'checks' }, ...keys.map(([k, zh]) => watchBox(k, zh)))))),
      list);
  }

  function render() {
    if (!root) return;
    root.replaceChildren(head(), state.view === 'invasions' ? invasionView() : fissureView());
  }

  /** 每秒倒數；有裂縫到期就重畫（不用等下次抓資料） */
  function tick() {
    if (!root || root.closest('[hidden]')) return;
    const now = Date.now();
    let expired = false;
    root.querySelectorAll('.w-left[data-exp]').forEach((n) => {
      const ms = Number(n.dataset.exp) - now;
      if (ms <= 0) expired = true;
      n.textContent = left(ms);
    });
    if (expired) render();
  }

  function mount(r) {
    if (root) return;
    root = r;
    render();
    startPolling();
  }

  /** 網頁啟動時呼叫：有任何提醒設定就直接在背景開始抓 */
  function boot() {
    if (state.rules.length || state.watch.length) startPolling();
    setInterval(tick, 1000);
  }

  /** 目前的裂縫（沒抓過就是空的）；ensure() 確保背景有在抓 */
  const snapshot = () => ({ fissures: data.fissures, ts: data.ts });
  g.WFWorldTab = { mount, boot, snapshot, ensure: startPolling, listeners };
})(window);
