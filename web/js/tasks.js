/* 每日／每週頁籤：突擊、執刑官狩獵、鋼韌之道榮譽、無盡巡迴、深度／時空探研、午夜電波、墮落淵獄、1999 月曆。
 * 資料：官方世界狀態（exe／本機代理），網站版備援 api.warframestat.us/pc；整理在 tasks-parse.js。
 * 倒數跟裂縫一樣：畫面記到期時間，每秒用「到期 − 現在」重算。打開頁籤才抓，之後 5 分鐘一次，有東西到期就提早抓。 */
(function (g) {
  'use strict';

  const API = 'https://api.warframestat.us/pc?language=en';
  const POLL = 5 * 60 * 1000;
  const RETRY = 60 * 1000;
  const I = g.WFI18n;

  const state = { data: null, ts: 0, tried: 0, failed: false, loading: false };
  const open = new Set(); // 展開中的區塊，重畫後保持展開
  let root = null;

  async function fetchData() {
    try {
      const text = g.wfNative && g.wfNative.worldState
        ? await g.wfNative.worldState()
        : await (async () => {
          const res = await fetch('api/worldstate', { cache: 'no-store' });
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.text();
        })();
      return g.WFTasksParse.parse(JSON.parse(text));
    } catch (e) { /* 網站版：改用 warframestat */ }
    const res = await fetch(API, { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return g.WFTasksParse.parse(await res.json());
  }

  async function load() {
    if (state.loading) return;
    state.loading = true;
    state.tried = Date.now();
    try {
      state.data = await fetchData();
      state.ts = Date.now();
      state.failed = false;
    } catch (e) {
      state.failed = true; // 保留上次的資料
    }
    state.loading = false;
    render();
  }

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

  /* ── 文字 ── */
  const pad = (n) => String(n).padStart(2, '0');
  function left(ms) {
    const s = Math.max(0, Math.floor(ms / 1000));
    if (!s) return '已換新，等資料更新';
    const d = Math.floor(s / 86400);
    return '剩 ' + (d ? d + ' 天 ' : '') + pad(Math.floor(s / 3600) % 24) + ':' + pad(Math.floor(s / 60) % 60) + ':' + pad(s % 60);
  }
  const countdown = (end) => el('span', { class: 't-left', 'data-exp': String(end), text: left(end - Date.now()) });
  const clock = (t) => { const d = new Date(t); return pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()); };
  const words = (code) => String(code).replace(/^NC_/, '').replace(/_/g, ' ').replace(/([a-z0-9])([A-Z])/g, '$1 $2');
  const names = () => g.WFTaskNames || {};
  const text = () => g.WFTaskText || {};
  const boss = (en) => (names().bossZh || {})[en] || en;
  /** 無盡巡迴的可選裝備代碼：'AckAndBrunt' → 'Ack & Brunt'、'NamiSolo' → 'Nami Solo'，再查官方譯名 */
  const gear = (code) => I.name(words(String(code).replace(/([a-z])And([A-Z])/g, '$1 & $2')));

  function challengeText(c) {
    const t = (names().challenges || {})[c.key];
    return t ? { name: t[0], desc: t[1] } : { name: c.title || words(c.key), desc: c.desc || '' };
  }
  function modifierText(code) {
    const t = (names().conquest || {})[code];
    return { name: t ? t[0] : words(code), desc: (text().conquest || {})[code] || (t ? t[1] : '') };
  }
  function calendarText(e) {
    if (e.kind === 'challenge') return { tag: '任務', ...challengeText(e) };
    if (e.kind === 'upgrade') {
      const t = (names().upgrades || {})[e.key];
      return { tag: '增益', name: t ? t[0] : e.title || words(e.key), desc: (text().upgrade || {})[e.key] || (t ? t[1] : e.desc || '') };
    }
    const key = e.key.toLowerCase();
    const code = e.key.split('/').pop();
    const r = (names().rewards || {})[key];
    const item = ((g.WFWorldNames || {}).items || {})[key.replace('/storeitems', '')];
    const en = (r && r[0]) || item || words(code);
    return { tag: '獎勵', name: (text().reward || {})[code] || (r && r[1]) || I.name(en), desc: '' };
  }

  /* ── 區塊 ── */
  const note = (title, end, extra) => el('div', { class: 'list-head' },
    el('h2', { text: title }), extra ? el('span', { class: 'muted', text: extra }) : null, countdown(end));
  const entry = (name, desc, tag, cls) => el('div', { class: 't-mod' },
    tag ? el('span', { class: 'w-tag ' + (cls || ''), text: tag }) : null,
    el('b', { text: name }), desc ? el('span', { class: 'muted', text: desc }) : null);

  /** 可收合的區塊，展開狀態記在 open */
  function fold(key, summary, ...body) {
    const d = el('details', { class: 'card t-fold' }, el('summary', null, ...summary), ...body);
    d.open = open.has(key);
    d.addEventListener('toggle', () => { if (d.open) open.add(key); else open.delete(key); });
    return d;
  }

  function missions(list) {
    return el('ul', { class: 'w-list' }, ...list.map((m) => el('li', { class: 't-row' },
      el('b', { text: I.modeName(m.type) }),
      el('span', { text: I.solNode(m.node) }),
      m.modifier ? el('span', { class: 'muted', title: m.modifier, text: (text().modifier || {})[m.modifier] || m.modifier }) : null)));
  }

  const sortie = (s, title, key) => s && el('section', { 'data-sec': key }, note(title, s.end, '首領：' + boss(s.boss)), missions(s.missions));

  function steel(s) {
    const item = (x) => ((text().steel || {})[x.name] || x.name) + '（' + x.cost + ' 鋼韌精華）';
    return el('section', { 'data-sec': 'steel' }, note('鋼韌之道榮譽', s.end),
      el('div', { class: 'card' },
        el('div', null, el('b', { text: '本週：' + item(s.current) })),
        el('div', { class: 'muted', text: '之後：' + s.upcoming.map(item).join(' → ') })));
  }

  function duviri(d) {
    const row = (label, list) => el('div', { class: 't-gear' }, el('span', { class: 'muted', text: label }),
      el('span', null, ...list.map((c) => el('span', { class: 'chip', title: words(c), text: gear(c) }))));
    return d && el('section', { 'data-sec': 'duviri' }, note('無盡巡迴', d.end, '本週可選'),
      el('div', { class: 'card' }, row('戰甲', d.normal), row('靈化武器', d.hard)));
  }

  function archimedea(a) {
    const title = a.type === 'hex' ? '時空探研' : '深度探研';
    const mod = (code, tag, cls) => { const t = modifierText(code); return entry(t.name, t.desc, tag, cls); };
    return fold('arch-' + a.type, [el('b', { text: title }), countdown(a.end)],
      ...a.missions.map((m, i) => el('div', { class: 't-block' },
        el('h3', { text: '任務 ' + (i + 1) + '：' + I.modeName(m.type) }),
        mod(m.deviation, '偏差'),
        ...m.risks.map((r) => mod(r.code, r.elite ? '精英風險' : '風險', r.elite ? 'hard' : '')))),
      a.personal.length ? el('div', { class: 't-block' }, el('h3', { text: '個人詞綴' }), ...a.personal.map((c) => mod(c))) : null);
  }

  function nightwave(n) {
    const now = Date.now();
    const live = n.challenges.filter((c) => c.end > now);
    const group = (title, list) => list.length && el('div', { class: 't-block' }, el('h3', { text: title }),
      ...list.map((c) => {
        const t = challengeText(c);
        const row = entry(t.name, t.desc);
        if (c.daily) row.append(countdown(c.end));
        return row;
      }));
    const weekly = live.filter((c) => !c.daily);
    const weekEnd = weekly.length ? Math.min(...weekly.map((c) => c.end)) : n.end;
    return fold('nightwave', [el('b', { text: '午夜電波挑戰' }), countdown(weekEnd)],
      group('每日', live.filter((c) => c.daily)) || null,
      group('每週', weekly.filter((c) => !c.elite)) || null,
      group('菁英每週', weekly.filter((c) => c.elite)) || null);
  }

  function descendia(d) {
    return d && fold('descendia', [el('b', { text: '墮落淵獄' }), countdown(d.end)],
      el('ol', { class: 't-floors' }, ...d.floors.map((f) => el('li', { value: String(f.n) },
        el('b', { text: (text().floor || {})[f.type] || words(String(f.type).replace(/^DT_/, '')) }),
        el('span', { class: 'muted', text: words(f.challenge) })))));
  }

  function calendar(c) {
    const date = (day) => { const d = new Date(Date.UTC(1999, 0, day)); return (d.getUTCMonth() + 1) + ' 月 ' + d.getUTCDate() + ' 日'; };
    return c && fold('calendar', [el('b', { text: '1999 月曆' }), countdown(c.end)],
      ...c.days.filter((d) => d.events.length).map((d) => el('div', { class: 't-block' },
        el('h3', { text: date(d.day) }),
        ...d.events.map((e) => { const t = calendarText(e); return entry(t.name, t.desc, t.tag); }))));
  }

  function head() {
    let status = '載入中…';
    if (state.ts) status = (state.failed ? '連線失敗，顯示舊資料　' : '') + '資料更新於 ' + clock(state.ts);
    else if (state.failed) status = '載入失敗，稍後自動重試';
    const reload = el('button', { type: 'button', class: 'btn small', text: '重新整理' });
    reload.addEventListener('click', load);
    return el('div', { class: 'w-head' }, el('span', { class: 'muted' + (state.failed ? ' w-warn' : ''), text: status }), reload);
  }

  function render() {
    if (!root) return;
    const d = state.data;
    const body = d ? [
      sortie(d.sortie, '每日突擊', 'sortie'),
      sortie(d.archon, '執刑官狩獵', 'archon'),
      steel(d.steel),
      duviri(d.duviri),
      el('div', { class: 'list-head' }, el('h2', { text: '點開看內容' })),
      ...d.archimedea.map(archimedea),
      d.nightwave && nightwave(d.nightwave),
      descendia(d.descendia),
      calendar(d.calendar),
      el('p', { class: 'hint', text: '探研條件與月曆增益的中文是自行翻譯（名稱保留英文）；墮落淵獄各層只有遊戲代碼名稱。' }),
    ] : [];
    root.replaceChildren(head(), ...body.filter(Boolean));
  }

  /** 每秒倒數；不整頁重畫（會收掉展開中的區塊），有東西到期就提早抓新資料 */
  function tick() {
    if (!root || root.closest('[hidden]')) return;
    const now = Date.now();
    let expired = false;
    root.querySelectorAll('.t-left[data-exp]').forEach((n) => {
      const ms = Number(n.dataset.exp) - now;
      if (ms <= 0) expired = true;
      n.textContent = left(ms);
    });
    if (now - state.tried >= POLL || (expired && now - state.tried >= RETRY)) load();
  }

  function mount(r) {
    if (root) return;
    root = r;
    render();
    load();
    setInterval(tick, 1000);
  }

  g.WFTasksTab = { mount };
})(window);
