(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const pad = (n) => String(n).padStart(2, '0');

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

  /* ───────────────────────── 分頁 ───────────────────────── */
  const TABS = ['Cetus', 'World', 'Tasks', 'Relics', 'Acquire', 'Lich', 'Arcanes', 'Riven', 'Baro', 'Mine'];
  const tabs = TABS.map((k) => [$('tabBtn' + k), $('tab' + k)]);
  let lichMounted = false;
  let arcanesMounted = false;
  let baroMounted = false;
  let mine = null;
  function selectTab(key) {
    tabs.forEach(([btn, panel], i) => {
      btn.setAttribute('aria-selected', String(TABS[i] === key));
      panel.hidden = TABS[i] !== key;
    });
    try { localStorage.setItem('wf.tab', key); } catch (e) { /* ignore */ }
    // 搜尋框在上排，只在遺物、取得方式出現；兩個頁籤各自記住自己的搜尋字
    activeBrowser = browsers[key.toLowerCase()] || null;
    $('topSearch').hidden = !activeBrowser;
    if (activeBrowser) {
      $('q').value = activeBrowser.query;
      $('q').placeholder = activeBrowser.placeholder;
      activeBrowser.start();
    }
    // Prime Resurgence 發光框只在遺物頁籤出現，點進頁籤時順便更新（15 分鐘內不重抓）
    resurgenceUi.show(key === 'Relics');
    if (key === 'Relics') WFResurgence.load(false);
    if (key === 'World') WFWorldTab.mount($('worldRoot'));
    if (key === 'Tasks') WFTasksTab.mount($('tasksRoot'));
    if (key === 'Baro') {
      if (!baroMounted) { baroMounted = true; WFBaro.mount($('baroRoot')); }
      WFBaro.load(false);
    }
    if (key === 'Mine') {
      if (!mine) mine = WFMine.mount($('mineRoot'), mineOpts);
      WFResurgence.load(false);
      WFBaro.load(false);
      mine.refresh();
    }
    if (key === 'Riven') WFRivenTab.mount($('rivenRoot')); // 第一次打開才載入資料（mount 內部只做一次）
    if (key === 'Lich' && !lichMounted) {
      lichMounted = true;
      WFLich.mount($('lichGroups'), $('lichOnlyMissing'), $('lichTotal'));
    }
    if (key === 'Arcanes' && !arcanesMounted) {
      arcanesMounted = true;
      WFArcanesTab.mount($('arcGroups'), { q: $('arcQ'), onlyMissing: $('arcOnlyMissing'), cats: $('arcCats'), total: $('arcTotal') });
    }
  }
  tabs.forEach(([btn], i) => btn.addEventListener('click', () => selectTab(TABS[i])));

  // 搜尋框旁發光的 Prime Resurgence 面板；點裡面的遺物就跳到那顆遺物的內容頁（browsers 建好後才有 showRelic）
  const resurgenceUi = WFResurgence.mount($('resWrap'), (name) => browsers.relics.showRelic(name));

  /* ───────────────────────── 時間格式 ───────────────────────── */
  const hhmm = (t) => {
    const d = new Date(t);
    return pad(d.getHours()) + ':' + pad(d.getMinutes());
  };
  const hhmmss = (t) => {
    const d = new Date(t);
    return pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  };
  function dayLabel(t) {
    const d = new Date(t);
    const today = new Date();
    const a = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const b = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const diff = Math.round((a - b) / 86400000);
    if (diff === 0) return '今天';
    if (diff === 1) return '明天';
    return pad(d.getMonth() + 1) + '/' + pad(d.getDate());
  }
  function countdown(ms) {
    const s = Math.max(0, Math.ceil(ms / 1000));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    return (h ? h + ':' + pad(m) : pad(m)) + ':' + pad(s % 60);
  }
  function humanLeft(ms) {
    const m = Math.max(0, Math.round(ms / 60000));
    if (m < 60) return m + ' 分鐘後';
    return Math.floor(m / 60) + ' 小時 ' + (m % 60) + ' 分後';
  }

  const SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.5" fill="currentColor"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/></svg>';
  const MOON = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.5 14.6A8.5 8.5 0 0 1 9.4 3.5a8.5 8.5 0 1 0 11.1 11.1z"/></svg>';

  /* ───────────────────────── 夜靈時鐘 ───────────────────────── */
  const MIN = WFCetus.MIN;
  const LS_CETUS = 'wf.cetus.v1';
  const state = { lead: 10, nightOnly: false, reserved: {} }; // reserved: { 開始毫秒: { isDay, notified } }

  try {
    Object.assign(state, JSON.parse(localStorage.getItem(LS_CETUS)) || {});
  } catch (e) { /* ignore */ }
  if (![5, 10, 15, 20].includes(state.lead)) state.lead = 10;

  const saveState = () => {
    try { localStorage.setItem(LS_CETUS, JSON.stringify(state)); } catch (e) { /* ignore */ }
  };

  const phaseName = (isDay) => (isDay ? '白天' : '夜晚');

  $('lead').value = String(state.lead);
  $('nightOnly').checked = state.nightOnly;

  let listKey = '';

  function renderList(now) {
    const cur = WFCetus.phaseAt(now);
    const all = WFCetus.upcoming(now, 30).filter((p) => !state.nightOnly || !p.isDay).slice(0, state.nightOnly ? 8 : 12);
    const key = cur.end + '|' + state.nightOnly;
    if (key !== listKey) {
      listKey = key;
      const ul = $('phaseList');
      ul.replaceChildren();
      all.forEach((p) => {
        const cb = el('input', { type: 'checkbox' });
        cb.checked = !!state.reserved[p.start];
        const row = el('label', { class: 'phase-row ' + (p.isDay ? 'day' : 'night'), 'data-start': p.start },
          cb,
          el('span', { class: 'name', text: phaseName(p.isDay) }),
          el('span', { class: 'when' }, dayLabel(p.start) + ' ' + hhmm(p.start) + ' – ' + hhmm(p.end)),
          el('span', { class: 'in' }));
        row.classList.toggle('on', cb.checked);
        cb.addEventListener('change', () => toggleReserve(p, cb.checked, row));
        ul.append(el('li', null, row));
      });
    }
    // 每秒只更新文字
    document.querySelectorAll('.phase-row').forEach((row) => {
      const start = Number(row.dataset.start);
      const inEl = row.querySelector('.in');
      inEl.replaceChildren(humanLeft(start - now));
      if (state.reserved[start]) {
        inEl.append(el('em', { text: '提醒 ' + hhmm(start - state.lead * MIN) }));
      }
    });
    const n = Object.keys(state.reserved).length;
    $('reservedCount').textContent = n ? '已預約 ' + n + ' 個' : '';
  }

  function toggleReserve(p, on, row) {
    if (on) {
      state.reserved[p.start] = { isDay: p.isDay, notified: false };
      ensureNotifyPermission();
    } else {
      delete state.reserved[p.start];
    }
    row.classList.toggle('on', on);
    saveState();
    renderList(Date.now());
  }

  function renderClock(now) {
    const cur = WFCetus.phaseAt(now);
    const next = !cur.isDay ? '白天' : '夜晚';
    $('clock').dataset.phase = cur.isDay ? 'day' : 'night';
    $('phaseIcon').innerHTML = cur.isDay ? SUN : MOON;
    $('phaseName').textContent = phaseName(cur.isDay);
    $('countdown').textContent = countdown(cur.end - now);
    $('nextName').textContent = next;
    $('nextAt').textContent = hhmm(cur.end);
    $('nowTime').textContent = hhmmss(now);
    $('bar').style.width = ((now - cur.start) / (cur.end - cur.start)) * 100 + '%';
    document.title = phaseName(cur.isDay) + ' ' + countdown(cur.end - now) + ' · Warframe 工具';
  }

  /* ── 提醒（音效、浮動通知、桌面通知、工作列閃爍在 notify.js，裂縫入侵頁籤也用） ── */
  const fire = WFNotify.fire;
  const notifySupported = WFNotify.supported;
  const ensureNotifyPermission = () => WFNotify.ensurePermission(renderNotifStatus);

  function renderNotifStatus() {
    const box = $('notifStatus');
    box.replaceChildren();
    if (!notifySupported()) {
      box.textContent = '此環境不支援桌面通知，僅提供視窗內提醒與聲音。';
      return;
    }
    if (Notification.permission === 'granted') {
      box.textContent = '桌面通知：已開啟';
    } else if (Notification.permission === 'denied') {
      box.textContent = '桌面通知被瀏覽器封鎖，僅提供視窗內提醒與聲音。';
    } else {
      const b = el('button', { type: 'button', text: '開啟桌面通知' });
      b.addEventListener('click', ensureNotifyPermission);
      box.append('桌面通知：尚未允許 ', b);
    }
  }

  function checkReminders(now) {
    let changed = false;
    for (const key of Object.keys(state.reserved)) {
      const start = Number(key);
      const r = state.reserved[key];
      if (now >= start) { // 已經開始（或錯過）：清掉
        delete state.reserved[key];
        changed = true;
      } else if (!r.notified && now >= start - state.lead * MIN) {
        r.notified = true;
        changed = true;
        const mins = Math.max(1, Math.ceil((start - now) / MIN));
        fire('夜靈平原：' + phaseName(r.isDay), '約 ' + mins + ' 分鐘後開始（' + hhmm(start) + '）');
      }
    }
    if (changed) {
      saveState();
      listKey = '';
    }
  }

  $('lead').addEventListener('change', (e) => {
    state.lead = Number(e.target.value);
    const now = Date.now();
    // 提醒時間被改到之後的，才需要重新等；已經提醒過且已到期的不要再響
    for (const key of Object.keys(state.reserved)) {
      if (now < Number(key) - state.lead * MIN) state.reserved[key].notified = false;
    }
    saveState();
    renderList(Date.now());
  });
  $('nightOnly').addEventListener('change', (e) => {
    state.nightOnly = e.target.checked;
    saveState();
    renderList(Date.now());
  });
  $('testBtn').addEventListener('click', () => {
    ensureNotifyPermission();
    fire('測試提醒', '這是提醒的樣子，提前 ' + state.lead + ' 分鐘會像這樣通知你。');
  });

  function tick() {
    const now = Date.now();
    checkReminders(now);
    renderClock(now);
    renderList(now);
  }

  WFCetus.checkAgainstServer().then((r) => {
    const box = $('syncStatus');
    if (!r) return;
    if (r.ok) {
      box.textContent = '已與遊戲伺服器核對，時間一致' + (r.stale ? '（伺服器資料較舊，以它記錄的時段核對）' : '');
    } else {
      box.textContent = '與伺服器的夜靈時間不一致（差 ' + r.diffSec + ' 秒）' + (r.stale ? '，但伺服器資料已過期' : '') + '，請確認電腦時間是否正確';
      box.classList.add('warn');
    }
  });

  renderNotifStatus();
  tick();
  setInterval(tick, 1000);

  /* ───────────────────── 遺物／取得方式（兩個頁籤共用同一份資料） ─────────────────────
   * 遺物：遺物本身與 Prime 戰甲／武器（部件從哪些遺物開、遺物從哪裡掉）。
   * 取得方式：原版戰甲／武器（部件掉落地點、氏族研究、商店價格、巫妖武器）。 */
  const RARITY = ['銅', '銀', '金'];
  const fmt = (n) => n.toLocaleString('en-US');

  // 第一次打開其中一個頁籤時載入；按任一邊的「重新整理資料」兩邊一起更新
  const shared = { data: null, index: null, stale: false, error: '', busy: false, views: [] };

  async function loadShared(force) {
    if (shared.busy) return;
    shared.busy = true;
    shared.error = '';
    shared.views.forEach((v) => v.status());
    try {
      const { data, stale } = await WFRelics.load(force);
      shared.data = data;
      shared.index = WFRelics.index(data);
      shared.stale = stale;
    } catch (e) {
      shared.error = e.message;
    }
    shared.busy = false;
    shared.views.forEach((v) => { v.status(); v.render(); });
  }

  /**
   * 建立一個查詢頁籤。mode = 'prime'（遺物頁籤）或 'base'（取得方式頁籤）。
   * 控制項用 data-r 找，兩個頁籤沒有的控制項（遺物等級、精煉…）就是 null，相關功能自動略過。
   */
  function createBrowser(panel, mode, placeholder) {
    const prime = mode === 'prime';
    const ui = {};
    panel.querySelectorAll('[data-r]').forEach((n) => { ui[n.dataset.r] = n; });
    const tierBoxes = ui.tiers ? [...ui.tiers.querySelectorAll('input[data-tier]')] : [];
    let query = '';
    let detail = null; // 目前打開的項目：{ kind: 'item' | 'relic', name }
    let trail = []; // 從部件點進遺物時，記下上一頁，按返回才回得去：[{ detail, scroll }]
    let gridScroll = 0;
    // 「從哪裡獲得」的篩選與排序（換遺物時保留；任務類型不在該遺物的來源裡就退回「全部」）
    const whereOpt = { mode: '', rot: '', sort: 'desc' };

    const refineNow = () => (ui.refine ? Number(ui.refine.value) : 0);
    const onlyAvail = () => !!(ui.onlyAvail && ui.onlyAvail.checked);
    const isRelicCat = () => ui.cat.value === 'relic';

    function status() {
      const box = ui.status;
      if (shared.busy) { box.textContent = '載入資料中…'; return; }
      if (shared.error) { box.textContent = '載入失敗：' + shared.error + '（請確認網路後按「重新整理資料」）'; return; }
      if (!shared.data) return;
      const when = '資料更新於 ' + new Date(shared.data.ts).toLocaleString('zh-TW', { hour12: false });
      let what;
      if (prime) {
        const avail = shared.data.relics.filter((r) => r[1]).length;
        what = '共 ' + shared.data.relics.length + ' 個遺物，其中 ' + avail + ' 個目前可獲取';
      } else {
        const base = shared.index.items.filter((it) => !it.prime);
        what = '共 ' + base.filter((it) => it.kind === 'frame').length + ' 個原版戰甲、' + base.filter((it) => it.kind === 'weapon').length + ' 個原版武器';
      }
      box.textContent = when + '　' + what + (shared.stale ? '（連線失敗，顯示舊資料）' : '');
    }

    /* ── 方格清單 ── */

    /** 勾了幾個等級；全部勾或都沒勾＝不篩（回傳 null） */
    function checkedTiers() {
      const on = tierBoxes.filter((b) => b.checked);
      return on.length && on.length < tierBoxes.length ? new Set(on.map((b) => b.dataset.tier)) : null;
    }

    function gridEntries() {
      const idx = shared.index;
      const q = query.trim().toLowerCase();
      const only = onlyAvail();
      const wt = ui.wt && ui.cat.value === 'weapon' ? ui.wt.value : ''; // 武器類型（取得方式頁籤才有）
      const hit = (en) => en.toLowerCase().includes(q) || WFI18n.name(en).toLowerCase().includes(q); // 中英文都能搜
      if (isRelicCat()) {
        const tiers = checkedTiers();
        return idx.relics
          .filter((r) => (!only || r.avail) && (!tiers || tiers.has(r.name.split(' ')[0])) &&
            (!q || r.name.toLowerCase().includes(q) || WFI18n.relic(r.name).toLowerCase().includes(q) ||
              r.rewards.some((w) => hit(w.full))))
          .map((r) => ({ kind: 'relic', name: r.name, ok: r.avail }));
      }
      const missing = !!(ui.onlyMissing && ui.onlyMissing.checked);
      const owned = WFPersonal.read(WFPersonal.K.owned, {});
      return idx.items
        .filter((it) => it.prime === prime && it.kind === ui.cat.value && (!wt || it.wt === wt) && (!only || it.avail) && (!q || hit(it.name)) && !(missing && owned[it.name]))
        .map((it) => ({ kind: 'item', name: it.name, ok: it.avail, rd: it.rd }))
        .sort(byDate());
    }

    /** 排序：預設照名稱（清單本來的順序）；新到舊／舊到新依引入日期，同日再依名稱 */
    function byDate() {
      const s = ui.sort ? ui.sort.value : '';
      if (!s) return () => 0;
      const sign = s === 'new' ? -1 : 1;
      return (a, b) => sign * (a.rd || '').localeCompare(b.rd || '') || a.name.localeCompare(b.name);
    }

    function renderGrid() {
      const list = gridEntries();
      if (!list.length) return el('div', { class: 'empty', text: '找不到符合的項目。' });
      // 原版一律可獲取，不用標示；遺物與 Prime 標「可獲取／入庫中」
      const owned = WFPersonal.read(WFPersonal.K.owned, {});
      const tiles = el('div', { class: 'tiles' + (isRelicCat() ? ' relic' : '') },
        ...list.map((e) => {
          const own = e.kind === 'item' && owned[e.name];
          if (own) {
            return el('button', { type: 'button', class: 'tile own', title: e.name, 'data-kind': e.kind, 'data-name': e.name },
              el('b', { text: WFI18n.name(e.name) }), el('small', { text: '已擁有' }));
          }
          const sale = e.kind === 'relic' && !e.ok && WFResurgence.has(e.name); // 任務掉不到，但 Varzia 現在有賣
          return el('button', { type: 'button', class: 'tile ' + (sale ? 'sale' : e.ok ? 'ok' : 'off'), title: e.name + (e.rd ? '　' + e.rd : ''), 'data-kind': e.kind, 'data-name': e.name },
            el('b', { text: e.kind === 'relic' ? WFI18n.relic(e.name) : WFI18n.name(e.name) }),
            prime ? el('small', { text: sale ? 'Varzia 販售中' : e.ok ? '可獲取' : '入庫中' }) : null);
        }));
      return el('div', null, el('div', { class: 'muted count', text: '共 ' + list.length + ' 個，點選查看內容' }), tiles);
    }

    /* ── 詳細頁 ── */
    function detailHead(title, ok, note, sale) {
      return el('div', { class: 'detail-head' },
        el('button', { type: 'button', class: 'btn back', text: '← 返回' }),
        el('h2', { text: title }),
        prime ? (sale
          ? el('span', { class: 'badge sale', text: 'Varzia 販售中' })
          : el('span', { class: 'badge ' + (ok ? 'ok' : 'off'), text: ok ? '可獲取' : '入庫中無法獲取' })) : null,
        note ? el('span', { class: 'muted', text: note }) : null);
    }

    function relicSources(full) {
      const list = WFRelics.sources(shared.data, full, refineNow(), onlyAvail());
      if (!list.length) return el('div', { class: 'none', text: '沒有符合的來源遺物' });
      return el('ul', { class: 'src' }, ...list.map((s) =>
        el('li', { class: s.avail ? '' : 'vaulted' },
          el('span', { class: 'rar r' + s.rarity, text: RARITY[s.rarity] }),
          el('button', { type: 'button', class: 'link', title: s.name + '：看這顆遺物從哪裡獲得', 'data-relic': s.name, text: WFI18n.relic(s.name) }),
          el('span', { class: 'chance', text: s.chance + '%' }),
          el('span', { class: 'state', text: s.avail ? '可獲取' : '入庫中無法獲取' }))));
    }

    function dropSources(c, acq) {
      if (!c.drops || !c.drops.length) {
        return el('div', { class: 'none', text: acq ? '不是掉落取得，請看上方「取得方式」' : '沒有掉落資料（可能是市場購買、氏族研究室或任務獎勵取得）' });
      }
      const ul = el('ul', { class: 'drops' }, ...c.drops.map((d) =>
        el('li', null,
          el('div', null, el('span', { text: WFI18n.source(d[0]) }),
            WFI18n.enemyAt(d[0]) ? el('div', { class: 'where', text: '出現在：' + WFI18n.enemyAt(d[0]) }) : null),
          el('span', { class: 'chance', text: d[1] + '%' }))));
      if (c.total > c.drops.length) {
        ul.append(el('li', null, el('span', { class: 'more', text: '另有 ' + (c.total - c.drops.length) + ' 個掉落地點，只列出機率最高的 ' + c.drops.length + ' 個' })));
      }
      return ul;
    }

    function partRow(c, acq) {
      // Prime 部件用官方全名；原版部件只有泛稱（槍管、藍圖…）
      const en = c.full || c.name;
      const name = el('div', { class: 'part-name', title: en }, c.full ? WFI18n.name(c.full) : WFI18n.part(c.name));
      if (c.n > 1) name.append(el('small', { text: '× ' + c.n }));
      let src;
      if (c.full) src = relicSources(c.full);
      else if (!prime || c.drops) src = dropSources(c, acq); // 原版，或不從遺物掉的 Prime 部件（任務掉落）
      else src = el('div', { class: 'none', text: '遺物資料裡沒有這個部件（可能只從 Prime Access 取得）' });
      return el('div', { class: 'part-row' }, name, src);
    }

    // 不從遺物取得、改由佩麗塔叛亂掉落或跟羅瑟兌換的 Prime 武器。API 沒有商店資料，手動維護（官方 wiki 各武器頁）
    const PERITA_PRIME = new Set(['Galariak Prime', 'Sagek Prime']);
    const fromRelics = (it) => it.parts.some((c) => c.full);

    /** 原版的取得方式：巫妖武器、氏族研究（哪個實驗室、前置研究）與商店價格 */
    function acquisition(it) {
      const rows = [];
      if (PERITA_PRIME.has(it.name)) {
        rows.push(['任務掉落：佩麗塔叛亂，輪次 A', '要先完成《遠古和平》任務；各部件的掉落地點與機率見下方']);
        rows.push(['羅瑟的商店（解剖聖堂的大教堂）', '用火核兌換藍圖：主藍圖 35、部件藍圖各 25，整套 85 火核；火核從墮落淵獄取得']);
      }
      // Kuva／Tenet 武器：不是掉落也不是研究，是從巫妖／姐妹身上拿的
      if (/^Kuva /.test(it.name)) rows.push(['赤毒巫妖', '從赤毒巫妖身上獲得']);
      if (/^Tenet /.test(it.name)) rows.push(['Parvos 姐妹', '從 Parvos 姐妹身上獲得']);
      const rs = WFI18n.research(it.name);
      if (rs) {
        const notes = [];
        if (rs.need) notes.push('要先研究：' + rs.need);
        if (rs.rank) notes.push('需要氏族等級 ' + rs.rank);
        notes.push('研究完成後可在道場購買藍圖');
        rows.push(['氏族研究：' + rs.lab + '（氏族道場）', notes.join('；')]);
      }
      const buy = [];
      if (!rs && it.bp) buy.push('藍圖 ' + fmt(it.bp) + ' 星幣');
      if (it.mk) buy.push((it.kind === 'frame' ? '戰甲' : '成品武器') + '可用 ' + fmt(it.mk) + ' 白金直購');
      if (buy.length) rows.push(['商店', buy.join('；')]);
      if (!rows.length) return null;
      return el('div', { class: 'part-row' },
        el('div', { class: 'part-name' }, '取得方式'),
        el('ul', { class: 'drops' }, ...rows.map(([head, note]) =>
          el('li', null, el('div', null, el('span', { text: head }), el('div', { class: 'where', text: note }))))));
    }

    /** 詳細頁標題旁：加入願望清單的星星、已擁有勾選 */
    function personalControls(name) {
      const wished = WFWish.has('item', name);
      const own = el('input', { type: 'checkbox', 'data-owned': name, 'aria-label': '我已擁有 ' + name });
      own.checked = !!WFPersonal.read(WFPersonal.K.owned, {})[name];
      return [
        WFWish.visible ? el('button', { type: 'button', class: 'star' + (wished ? ' on' : ''), 'data-star': name, 'aria-pressed': String(wished), title: wished ? '從願望清單移除' : '加入願望清單', text: wished ? '★' : '☆' }) : null,
        el('label', { class: 'check own' }, own, '已擁有')].filter(Boolean);
    }

    function itemDetail(it) {
      const box = el('div', null, detailHead(WFI18n.name(it.name), it.avail, it.name + (it.rd ? '　引入 ' + it.rd : '')));
      box.firstChild.append(...personalControls(it.name));
      if (it.res.length) {
        box.append(el('div', { class: 'mats' }, el('span', { class: 'muted', text: '製作素材：' }),
          ...it.res.map((r) => el('span', { class: 'chip', title: r.name, text: WFI18n.name(r.name) + ' × ' + r.n }))));
      }
      const acq = prime && fromRelics(it) ? null : acquisition(it); // 從遺物取得的 Prime 不用顯示取得方式
      if (acq) box.append(acq);
      if (it.parts.length) it.parts.forEach((c) => box.append(partRow(c, !!acq)));
      else box.append(el('div', { class: 'empty', text: '沒有藍圖部件，只需要上面的素材。' }));
      return box;
    }

    /** 同任務類型、輪次、機率的來源合併成一列，底下列出有哪些星球／節點 */
    function groupSources(list) {
      const groups = new Map();
      for (const [label, rot, chance, stage] of list) {
        const m = WFI18n.mission(label);
        const mode = m ? m.mode : WFI18n.source(label);
        const head = mode + (rot ? '，輪次 ' + rot : '') + (stage ? '（' + WFI18n.stage(stage) + '）' : '');
        const key = head + '|' + chance;
        let g = groups.get(key);
        if (!g) groups.set(key, (g = { head, mode, rot, chance, where: [] }));
        if (m) g.where.push(m.where);
      }
      return [...groups.values()];
    }

    function relicWhere(r) {
      if (!r.sources.length) {
        return el('div', { class: 'none', text: WFResurgence.has(r.name)
          ? '目前沒有任務或賞金會掉落這個遺物（入庫中），但 Varzia（Prime Resurgence）現在有販售，用 Aya 購買。'
          : '目前沒有任務或賞金會掉落這個遺物（入庫中）。可留意 Varzia 限時販售。' });
      }
      const all = groupSources(r.sources);
      const modes = [...new Set(all.map((g) => g.mode))].sort((a, b) => a.localeCompare(b, 'zh-TW'));
      const rots = [...new Set(all.map((g) => g.rot).filter(Boolean))].sort();
      if (!modes.includes(whereOpt.mode)) whereOpt.mode = '';
      if (!rots.includes(whereOpt.rot)) whereOpt.rot = '';

      const list = el('div');
      const draw = () => {
        const sign = whereOpt.sort === 'asc' ? 1 : -1;
        const rows = all
          .filter((g) => (!whereOpt.mode || g.mode === whereOpt.mode) && (!whereOpt.rot || g.rot === whereOpt.rot))
          .sort((a, b) => sign * (a.chance - b.chance) || a.head.localeCompare(b.head, 'zh-TW'));
        list.replaceChildren(rows.length
          ? el('ul', { class: 'drops' }, ...rows.map((g) =>
            el('li', null,
              el('div', null, el('span', { text: g.head }),
                g.where.length ? el('div', { class: 'where', text: g.where.join('、') }) : null),
              el('span', { class: 'chance', text: g.chance + '%' }))))
          : el('div', { class: 'none', text: '沒有符合的來源' }));
      };

      const select = (label, key, options) => {
        const sel = el('select', null, ...options.map(([v, t]) => el('option', { value: v, text: t })));
        sel.value = whereOpt[key];
        sel.addEventListener('change', () => { whereOpt[key] = sel.value; draw(); });
        return el('label', { class: 'field' }, el('span', { text: label }), sel);
      };
      const bar = el('div', { class: 'where-bar' },
        select('任務類型', 'mode', [['', '全部'], ...modes.map((m) => [m, m])]),
        rots.length ? select('輪次', 'rot', [['', '全部'], ...rots.map((x) => [x, '輪次 ' + x])]) : null,
        select('機率排序', 'sort', [['desc', '高 → 低'], ['asc', '低 → 高']]));
      draw();
      return el('div', null, bar, list);
    }

    /** 遺物精煉的四個選項（單選，一次只會有一個被選）；跟上方「遺物精煉」下拉選單同步 */
    function refineRadios(current) {
      const box = el('div', { class: 'refine-radios', role: 'radiogroup', 'aria-label': '遺物精煉' },
        ...WFRelics.STATES.map((st, i) => {
          const input = el('input', { type: 'radio', name: 'refineRadio', value: String(i) });
          input.checked = i === current;
          return el('label', { class: 'check' }, input, WFI18n.refine(st));
        }));
      box.addEventListener('change', (e) => {
        ui.refine.value = e.target.value;
        render();
      });
      return box;
    }

    function relicDetail(r) {
      const refine = refineNow();
      const rows = r.rewards.slice().sort((a, b) => a.rarity - b.rarity || b.chance[refine] - a.chance[refine]);
      return el('div', null, detailHead(WFI18n.relic(r.name), r.avail, r.name, !r.avail && WFResurgence.has(r.name)),
        el('div', { class: 'part-row' },
          el('div', { class: 'part-name' }, '內容物', el('small', { text: WFI18n.refine(WFRelics.STATES[refine]) + '的機率' }), refineRadios(refine)),
          el('ul', { class: 'rw' }, ...rows.map((w) =>
            el('li', null,
              el('span', { class: 'rar r' + w.rarity, text: RARITY[w.rarity] }),
              el('span', { title: w.full, text: WFI18n.name(w.full) }),
              el('span', { class: 'chance', text: w.chance[refine] + '%' }))))),
        el('div', { class: 'part-row' },
          el('div', { class: 'part-name' }, '從哪裡獲得', el('small', { text: '任務／賞金掉落' })),
          relicWhere(r)));
    }

    function renderDetail() {
      if (detail.kind === 'relic') {
        const r = shared.index.relicByName.get(detail.name);
        return r ? relicDetail(r) : null;
      }
      const it = shared.index.byName.get(detail.name);
      return it ? itemDetail(it) : null;
    }

    function render() {
      if (!shared.index) return;
      // 遺物等級只在「遺物」類別出現；排序只有戰甲、武器有
      if (ui.tiers) ui.tiers.hidden = !isRelicCat();
      if (ui.sortField) ui.sortField.hidden = isRelicCat();
      if (ui.wtField) ui.wtField.hidden = ui.cat.value !== 'weapon';
      const node = (detail && renderDetail()) || (detail = null, renderGrid());
      ui.results.replaceChildren(node);
      // 遺物精煉只影響 Prime 戰甲／武器詳細頁裡各遺物的機率，只在那個畫面顯示
      if (ui.refineField) {
        const it = detail && detail.kind === 'item' ? shared.index.byName.get(detail.name) : null;
        ui.refineField.hidden = !(it && it.prime);
      }
    }

    ui.results.addEventListener('click', (e) => {
      const star = e.target.closest('.star');
      if (star) {
        const on = WFWish.toggle('item', star.dataset.star);
        star.classList.toggle('on', on);
        star.setAttribute('aria-pressed', String(on));
        star.textContent = on ? '★' : '☆';
        star.title = on ? '從願望清單移除' : '加入願望清單';
        return;
      }
      const tile = e.target.closest('.tile');
      const link = e.target.closest('.link');
      if (tile) {
        gridScroll = window.scrollY;
        trail = [];
        detail = { kind: tile.dataset.kind, name: tile.dataset.name };
        render();
        window.scrollTo(0, 0);
      } else if (link) {
        trail.push({ detail, scroll: window.scrollY });
        detail = { kind: 'relic', name: link.dataset.relic };
        render();
        window.scrollTo(0, 0);
      } else if (e.target.closest('.back')) {
        const prev = trail.pop();
        detail = prev ? prev.detail : null;
        render();
        window.scrollTo(0, prev ? prev.scroll : gridScroll);
      }
    });

    ui.results.addEventListener('change', (e) => {
      const n = e.target.dataset && e.target.dataset.owned;
      if (!n) return;
      const owned = WFPersonal.read(WFPersonal.K.owned, {});
      if (e.target.checked) owned[n] = true; else delete owned[n];
      WFPersonal.write(WFPersonal.K.owned, owned);
    });
    if (ui.onlyMissing) ui.onlyMissing.addEventListener('change', () => toList());

    // 換類別／分類／搜尋／排序＝回到清單；精煉與「只顯示可獲取」留在目前畫面
    const toList = () => { detail = null; trail = []; render(); };
    ui.cat.addEventListener('change', toList);
    if (ui.sort) ui.sort.addEventListener('change', toList);
    if (ui.wt) ui.wt.addEventListener('change', toList);
    if (ui.refine) ui.refine.addEventListener('change', render);
    if (ui.onlyAvail) ui.onlyAvail.addEventListener('change', render);
    ui.reload.addEventListener('click', () => loadShared(true));

    /* 遺物等級：「全部」與各等級互斥；點其餘時，「全部」只在全勾或全不勾時才勾 */
    if (ui.tierAll) {
      [ui.tierAll, ...tierBoxes].forEach((box) => box.addEventListener('change', () => {
        if (box === ui.tierAll) tierBoxes.forEach((b) => { b.checked = false; });
        const on = tierBoxes.filter((b) => b.checked).length;
        ui.tierAll.checked = box === ui.tierAll || on === 0 || on === tierBoxes.length;
        toList();
      }));
    }

    const view = {
      placeholder,
      get query() { return query; },
      setQuery(q) { query = q; toList(); },
      /** 直接打開某顆遺物的內容頁（Prime Resurgence 面板用）；搜尋字清掉，按返回回到遺物清單 */
      showRelic(name) {
        query = '';
        if (activeBrowser === view) $('q').value = '';
        ui.cat.value = 'relic';
        trail = [];
        gridScroll = 0;
        detail = { kind: 'relic', name };
        render();
        window.scrollTo(0, 0);
      },
      /** 直接打開某個戰甲／武器的詳細頁（「我的」頁用） */
      showItem(name) {
        const it = shared.index && shared.index.byName.get(name);
        if (!it) return;
        query = '';
        if (activeBrowser === view) $('q').value = '';
        ui.cat.value = it.kind;
        if (ui.wt) ui.wt.value = '';
        trail = [];
        gridScroll = 0;
        detail = { kind: 'item', name };
        render();
        window.scrollTo(0, 0);
      },
      start() { if (!shared.data && !shared.busy) loadShared(false); },
      status,
      render,
    };
    shared.views.push(view);
    return view;
  }

  const browsers = {
    relics: createBrowser($('tabRelics'), 'prime', '輸入中文或英文名稱，例如 Mag Prime、古紀 A1、Forma'),
    acquire: createBrowser($('tabAcquire'), 'base', '輸入中文或英文名稱，例如 Mag、螺釘步槍'),
  };
  // 資料更新時，遺物格子上「Varzia 販售中」的標示也要重畫
  WFResurgence.state.listeners.push(() => browsers.relics.render());
  let activeBrowser = null;

  /* 「我的」頁籤：願望清單等。遺物資料載入完、裂縫更新時，在那個頁籤時重畫 */
  const mineOpts = {
    getShared: () => shared,
    ensureShared: () => { if (!shared.data && !shared.busy) loadShared(false); },
    openItem(name) {
      const it = shared.index && shared.index.byName.get(name);
      if (!it) return;
      selectTab(it.prime ? 'Relics' : 'Acquire');
      (it.prime ? browsers.relics : browsers.acquire).showItem(name);
    },
    openRelic(name) { selectTab('Relics'); browsers.relics.showRelic(name); },
  };
  const mineVisible = () => !$('tabMine').hidden;
  shared.views.push({ status() {}, render() { if (mine && mineVisible()) mine.render(); } });
  WFWorldTab.listeners.push(() => { if (mine && mineVisible()) mine.render(); });
  WFBaro.state.listeners.push(() => { if (mine && mineVisible()) mine.render(); });

  // 新一輪 Resurgence 賣到願望清單上的 Prime 時提醒一次
  WFResurgence.state.listeners.push((d) => {
    if (mine && mineVisible()) mine.render();
    if (!d || !d.active) return;
    const wish = WFWish.shownEntries().filter((e) => e.type === 'item' && (d.primes || []).some((p) => WFWish.matchesName(e.name, p)));
    if (!wish.length) return;
    const store = WFPersonal.read(WFPersonal.K.seen, {});
    const key = String(d.start);
    const done = store.resurgence || {};
    const fresh = wish.filter((e) => !done[key + ':' + e.name]);
    if (!fresh.length) return;
    const next = {};
    wish.forEach((e) => { next[key + ':' + e.name] = true; });
    store.resurgence = next;
    try { localStorage.setItem(WFPersonal.K.seen, JSON.stringify(store)); } catch (e) { /* ignore */ }
    WFNotify.fire('Varzia 賣你想要的 Prime', fresh.map((e) => WFI18n.name(e.name)).join('、') + '（Prime Resurgence）');
  });
  $('q').addEventListener('input', () => { if (activeBrowser) activeBrowser.setQuery($('q').value); });

  /* ───────────────────────── 啟動 ───────────────────────── */
  // 記住上次的頁籤。舊版存的是序號（0 夜靈、1 遺物、2 巫妖、3 賦能），換成名稱
  let startTab = 'Cetus';
  try {
    const v = localStorage.getItem('wf.tab') || '';
    startTab = /^\d$/.test(v) ? ['Cetus', 'Relics', 'Lich', 'Arcanes'][Number(v)] || 'Cetus' : v;
  } catch (e) { /* ignore */ }
  WFBaro.boot(); // 有願望清單時，背景定時看 Baro 有沒有帶你想要的
  if (WFWish.shownEntries().length) WFResurgence.load(false); // 背景確認 Varzia 這輪有沒有願望上的 Prime
  WFWorldTab.boot(); // 有裂縫／入侵提醒時，不用打開那個頁籤也會在背景抓資料
  // 隱藏中的頁籤（按鈕有 hidden）即使是上次停留的，也回到第一頁
  selectTab(TABS.includes(startTab) && !$('tabBtn' + startTab).hidden ? startTab : 'Cetus');

  // 網頁版：註冊 service worker（可離線開啟、可加到主畫面）。exe 是 file:// 不適用
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('sw.js').catch(() => { /* 註冊失敗不影響使用 */ });
  }
})();
