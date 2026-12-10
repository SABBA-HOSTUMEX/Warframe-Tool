/* Baro Ki'Teer（虛空商人）：到站時間、商品，以及商品裡有哪些在願望清單上（到站時提醒）。
 * 資料：官方世界狀態 VoidTraders（exe／本機代理），網站版備援 api.warframestat.us/pc/voidTrader。
 * 他不在的時候商品清單是空的，只顯示下次到站時間與地點。 */
(function (g) {
  'use strict';

  const API = 'https://api.warframestat.us/pc/voidTrader?language=en';
  const POLL = 10 * 60 * 1000;
  const state = { data: null, ts: 0, error: false, loading: false, listeners: [] };

  const dateMs = (d) => (d && d.$date ? Number(d.$date.$numberLong) : Date.parse(d));
  function itemName(path, N) {
    const hit = N && N.items && N.items[String(path).toLowerCase()];
    return hit || String(path).split('/').pop().replace(/([a-z])([A-Z])/g, '$1 $2');
  }

  /** 官方（VoidTraders[0]：Activation/Expiry/Node/Manifest）與 warframestat（activation/expiry/location/inventory）兩種格式都收 */
  function parse(raw, now, names) {
    if (!raw) return null;
    const N = names || g.WFWorldNames;
    const official = raw.Manifest !== undefined || raw.Activation !== undefined;
    const start = dateMs(official ? raw.Activation : raw.activation);
    const end = dateMs(official ? raw.Expiry : raw.expiry);
    if (!Number.isFinite(start) || !Number.isFinite(end)) return null;
    const location = official ? ((N && N.nodes && N.nodes[raw.Node]) || [raw.Node || ''])[0] : raw.location || '';
    const items = (official ? raw.Manifest || [] : raw.inventory || []).map((x) => (official
      ? { item: itemName(x.ItemType, N), ducats: x.PrimePrice || 0, credits: x.RegularPrice || 0 }
      : { item: x.item, ducats: x.ducats || 0, credits: x.credits || 0 })).filter((x) => x.item);
    const t = now == null ? Date.now() : now;
    return { start, end, location, items, here: t >= start && t < end, away: t < start };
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
      const t = (JSON.parse(text).VoidTraders || [])[0];
      if (t) return t;
    } catch (e) { /* 網站版：改用 warframestat */ }
    const res = await fetch(API, { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.json();
  }

  async function load(force) {
    if (state.loading) return state.data;
    if (!force && state.data && Date.now() - state.ts < 5 * 60 * 1000) return state.data;
    state.loading = true;
    try {
      state.data = parse(await fetchRaw());
      state.ts = Date.now();
      state.error = !state.data;
    } catch (e) {
      state.error = true; // 保留上次的資料
    }
    state.loading = false;
    state.listeners.forEach((f) => f());
    return state.data;
  }

  /** 商品裡在願望清單上、而且還沒提醒過的（seen 以到站時間分批，下次到站會再提醒）。回傳 { hits, seen } */
  function newHits(wishList, data, seen) {
    if (!data || !data.here || !g.WFWish) return { hits: [], seen: seen || {} };
    const next = {};
    const prefix = String(data.start) + ':';
    for (const k of Object.keys(seen || {})) if (k.startsWith(prefix)) next[k] = true; // 舊的到站紀錄丟掉
    const hits = [];
    for (const h of g.WFWish.baroHits(wishList, data.items)) {
      const k = prefix + h.item;
      if (!next[k]) { next[k] = true; hits.push(h); }
    }
    return { hits, seen: next };
  }

  /** 到站時，願望清單上的商品提醒一次 */
  function notifyHits() {
    if (!state.data || !state.data.here || !g.WFPersonal) return;
    const key = g.WFPersonal.K.seen;
    const store = g.WFPersonal.read(key, {});
    const r = newHits(g.WFWish.shownEntries(), state.data, store.baro);
    store.baro = r.seen;
    try { localStorage.setItem(key, JSON.stringify(store)); } catch (e) { /* ignore */ }
    if (r.hits.length && g.WFNotify) {
      const zh = (n) => (g.WFI18n ? g.WFI18n.name(n) : n);
      g.WFNotify.fire('Baro 帶了你想要的東西', r.hits.map((h) => zh(h.item)).join('、') + '（' + state.data.location + '）');
    }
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
  const fmtDate = (ms) => new Date(ms).toLocaleString('zh-TW', { hour12: false, month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  function span(ms) {
    const m = Math.max(0, Math.floor(ms / 60000));
    const d = Math.floor(m / 1440);
    const h = Math.floor((m % 1440) / 60);
    return (d ? d + ' 天 ' : '') + (d || h ? h + ' 小時 ' : '') + (m % 60) + ' 分';
  }

  function mount(root) {
    const zh = (n) => (g.WFI18n ? g.WFI18n.name(n) : n);

    function render() {
      const d = state.data;
      const wishOn = !!(g.WFWish && g.WFWish.visible);
      const list = g.WFWish ? g.WFWish.shownEntries() : [];
      const head = el('div', { class: 'card baro-head' });
      if (!d) {
        head.append(el('p', { class: 'muted', text: state.error ? '抓不到 Baro 的資料（請確認網路，稍後會自動重試）' : '載入中…' }));
        root.replaceChildren(head);
        return;
      }
      const now = Date.now();
      head.append(
        el('h2', { text: d.here ? 'Baro Ki’Teer 現在在 ' + d.location : 'Baro Ki’Teer 還沒到' }),
        el('p', { class: 'baro-when' },
          d.here ? '離開時間 ' + fmtDate(d.end) + '（剩 ' + span(d.end - now) + '）'
            : '預計 ' + fmtDate(d.start) + ' 到 ' + d.location + '（還有 ' + span(d.start - now) + '）'));
      const hits = d.here ? g.WFWish.baroHits(list, d.items) : [];
      const hitSet = new Map(hits.map((h) => [h.item, h.wish]));
      const body = [head];
      if (d.here && hits.length) {
        body.push(el('div', { class: 'baro-hit' }, '★ 他帶了你想要的：' + hits.map((h) => zh(h.item)).join('、')));
      }
      if (d.here) {
        body.push(el('div', { class: 'list-head' }, el('h2', { text: '商品' }), el('span', { class: 'muted', text: d.items.length + ' 項' })));
        const rows = d.items.slice().sort((a, b) => (hitSet.has(b.item) ? 1 : 0) - (hitSet.has(a.item) ? 1 : 0) || b.ducats - a.ducats);
        body.push(el('ul', { class: 'baro-list' }, ...rows.map((it) => {
          const wished = hitSet.has(it.item);
          const direct = g.WFWish.has('baro', it.item);
          const star = !wishOn ? null : el('button', { type: 'button', class: 'star' + (wished ? ' on' : ''), 'data-baro': it.item, 'aria-pressed': String(wished), title: wished && !direct ? '已在願望清單（' + zh(hitSet.get(it.item)) + '）' : '加入願望清單', text: wished ? '★' : '☆' });
          return el('li', { class: wished ? 'hit' : '' }, star,
            el('span', { class: 'baro-name', title: it.item, text: zh(it.item) }),
            el('span', { class: 'baro-cost', text: (it.ducats ? it.ducats + ' 杜卡德' : '') + (it.ducats && it.credits ? '＋' : '') + (it.credits ? (it.credits / 1000) + 'k 星幣' : '') }));
        })));
      } else {
        body.push(el('p', { class: 'hint', text: wishOn ? '他到站後這裡會列出商品，願望清單上有的會標星並提醒你（網頁或 exe 要開著）。' : '他到站後這裡會列出商品。' }));
      }
      body.push(el('p', { class: 'hint', text: '資料來源：官方世界狀態；網站版備援 warframestat。商品名稱沒有官方譯名的以英文顯示。' }));
      root.replaceChildren(...body);
    }

    root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-baro]');
      if (!b) return;
      const name = b.dataset.baro;
      if (g.WFWish.has('baro', name)) g.WFWish.toggle('baro', name);
      else if (!g.WFWish.baroHits(g.WFWish.entries(), [{ item: name }]).length) g.WFWish.toggle('baro', name);
      render();
    });
    state.listeners.push(render);
    g.addEventListener('wf-personal', render);
    render();
    setInterval(() => { if (!root.closest('[hidden]')) render(); }, 30000); // 倒數
  }

  /** 啟動時呼叫：有願望清單就背景定時抓，Baro 到站才能提醒 */
  function boot() {
    const tick = async () => {
      if (!g.WFWish || !g.WFWish.shownEntries().length) return;
      await load(false);
      notifyHits();
    };
    state.listeners.push(notifyHits);
    tick();
    setInterval(tick, POLL);
  }

  g.WFBaro = { parse, load, newHits, mount, boot, state };
})(window);
