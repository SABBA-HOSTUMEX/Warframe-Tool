/* 「我的」頁籤：願望清單、每日／每週待辦、遺物庫存，以及整份資料的匯出／匯入。
 * 存取與判斷在 personal.js、wishlist.js；這裡只負責畫面。
 * opts：{ getShared()→{index,data}|null, ensureShared(), openItem(name), openRelic(name) } */
(function (g) {
  'use strict';

  const P = g.WFPersonal;
  const W = g.WFWish;
  const I = g.WFI18n;
  const TIER_ZH = { Lith: '古紀', Meso: '中紀', Neo: '前紀', Axi: '後紀' };
  const REFINE = ['未精煉', '優良', '無瑕', '光輝'];
  const STATUS = {
    owned: ['ok', '已擁有'], drop: ['ok', '遺物可獲取'], sale: ['sale', 'Varzia 販售中'],
    vault: ['off', '入庫中無法獲取'], base: ['', '原版'],
  };
  // 常用待辦（重置時間都是 UTC 0:00：每日＝每天、每週＝週一；Sortie 的重置時間不同，所以沒列）
  const PRESETS = [
    ['daily', '每日登入獎勵'], ['daily', '集團每日聲望'], ['daily', 'Nightwave 每日任務'],
    ['weekly', 'Archon 獵殺'], ['weekly', 'Deep Archimedea'], ['weekly', 'Netracells'],
    ['weekly', '鋼鐵之路兌換（Teshin）'], ['weekly', 'Nightwave 每週任務'], ['weekly', 'Kahl 每週任務'],
  ];
  const EVERY = { daily: '每日', weekly: '每週', once: '一次' };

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
  const zhName = (n) => (I ? I.name(n) : n);
  const zhRelic = (n) => (I ? I.relic(n) : n);
  const fmtLeft = (ms) => {
    const m = Math.max(0, Math.floor(ms / 60000));
    const d = Math.floor(m / 1440);
    const h = Math.floor((m % 1440) / 60);
    return d ? d + ' 天 ' + h + ' 小時' : h ? h + ' 小時 ' + (m % 60) + ' 分' : (m % 60) + ' 分';
  };

  function mount(root, opts) {
    let msg = ''; // 備份動作的結果訊息
    let msgBad = false;

    /** 判斷願望狀態用的資料；遺物資料還沒載入就是 null */
    function context() {
      const sh = opts.getShared();
      if (!sh || !sh.index) return null;
      const now = Date.now();
      const snap = g.WFWorldTab ? g.WFWorldTab.snapshot() : { fissures: [], ts: 0 };
      const open = {};
      for (const f of snap.fissures) {
        if (!f.isStorm && Date.parse(f.expiry) > now) open[f.tier] = (open[f.tier] || 0) + 1;
      }
      return {
        index: sh.index, data: sh.data, refine: 0,
        inv: P.read(P.K.relics, {}), owned: P.read(P.K.owned, {}),
        sale: (n) => !!(g.WFResurgence && g.WFResurgence.has(n)),
        tierOpen: (t) => open[t] || 0, fissureTs: snap.ts,
      };
    }

    /* ── 願望清單 ── */
    function relicChip(s) {
      const tag = s.sale ? 'Varzia' : s.avail ? '' : '入庫';
      const b = el('button', { type: 'button', class: 'res-relic' + (s.avail || s.sale ? '' : ' vaulted'), 'data-act': 'relic', 'data-name': s.name, title: s.name + (tag ? '（' + tag + '）' : '') },
        zhRelic(s.name));
      const info = [s.chance + '%'];
      if (s.own) info.push('持有 ' + s.own);
      if (s.open && (s.avail || s.sale)) info.push('裂縫 ' + s.open);
      return el('span', { class: 'wish-src' + (s.sale ? ' sale' : '') }, b, el('small', { text: (tag ? tag + '・' : '') + info.join('・') }));
    }

    function primeParts(entry, st) {
      return el('ul', { class: 'wish-parts' }, ...st.parts.map((p) => {
        const box = el('input', { type: 'checkbox', 'data-act': 'have', 'data-wish': entry.name, 'data-part': p.label, 'aria-label': zhName(p.label) + ' 已有' });
        box.checked = p.have;
        let srcs;
        if (p.have) srcs = el('span', { class: 'muted', text: '已有' });
        else if (!p.full) srcs = el('span', { class: 'muted', text: p.obtainable ? '不從遺物取得，看詳細頁' : '目前無法獲取' });
        else {
          const ok = p.sources.filter((s) => s.avail || s.sale).sort((a, b) => b.chance - a.chance);
          const shown = ok.slice(0, 4);
          srcs = el('span', { class: 'wish-srcs' },
            ...(shown.length ? shown.map(relicChip) : [el('span', { class: 'muted', text: '遺物都入庫了，目前拿不到' })]),
            ok.length > shown.length ? el('small', { class: 'muted', text: '另 ' + (ok.length - shown.length) + ' 顆' }) : null);
        }
        return el('li', { class: p.have ? 'got' : '' }, el('label', { class: 'check' }, box, el('span', { text: zhName(p.label) })), srcs);
      }));
    }

    function wishCard(entry, ctx) {
      const head = el('div', { class: 'wish-head' });
      let body = null;
      let status = null;
      if (entry.type === 'item') {
        const st = ctx ? W.itemStatus(entry, ctx) : null;
        if (!st) {
          head.append(el('b', { text: zhName(entry.name) }), el('span', { class: 'badge off', text: ctx ? '找不到這個項目' : '載入中…' }));
        } else {
          status = st.status;
          const [cls, txt] = STATUS[st.status];
          head.append(el('b', { text: zhName(entry.name) }), el('span', { class: 'badge ' + cls, text: txt }),
            el('button', { type: 'button', class: 'btn small', 'data-act': 'open', 'data-name': entry.name, text: st.it.prime ? '詳細' : '取得方式' }));
          if (st.it.prime) body = primeParts(entry, st);
        }
      } else if (entry.type === 'arcane') {
        const row = g.WFArcanes && g.WFArcanes.list.find((r) => r[0] === entry.name);
        head.append(el('b', { text: row ? row[1] : entry.name }), el('span', { class: 'badge', text: '賦能' }));
        if (row) {
          body = el('div', null, row[4] ? el('p', { class: 'arc-eff', text: row[4] }) : null,
            el('ul', { class: 'arc-src' }, ...row[5].slice(0, 3).map(([loc, c]) =>
              el('li', null, el('span', { text: I ? I.source(loc) : loc }), el('span', { class: 'chance', text: c >= 100 ? '購買／兌換' : c + '%' })))));
        }
      } else {
        const bd = g.WFBaro && g.WFBaro.state.data;
        head.append(el('b', { text: zhName(entry.name) }), el('span', { class: 'badge', text: 'Baro' }));
        body = el('p', { class: 'muted', text: bd && bd.here ? 'Baro 現在在 ' + bd.location + '，請看 Baro 頁籤。' : 'Baro 到站時會提醒你（網頁或 exe 要開著）。' });
      }
      head.append(el('button', { type: 'button', class: 'wish-x', 'data-act': 'unwish', 'data-key': entry.key, 'aria-label': '從願望清單移除 ' + entry.name, title: '移除', text: '×' }));
      return el('article', { class: 'wish' + (status ? ' st-' + status : '') }, head, body);
    }

    /** 現在刷哪顆遺物能補到願望：有裂縫、手上有的排前面 */
    function wantedSection(list, ctx) {
      if (!ctx) return null;
      const map = W.wantedRelics(list, ctx);
      if (!map.size) return null;
      const rows = [...map.entries()].map(([name, w]) => {
        const tier = name.split(' ')[0];
        const own = (ctx.inv[name] && ctx.inv[name].n) || 0;
        const open = ctx.tierOpen(tier);
        return { name, w, own, open, score: (open ? 2 : 0) + (own ? 1 : 0), sale: !ctx.index.relicByName.get(name).avail };
      }).sort((a, b) => b.score - a.score || b.w.length - a.w.length || a.name.localeCompare(b.name)).slice(0, 12);
      return el('div', { class: 'card wish-want' },
        el('h3', { text: '想刷願望，該開哪些遺物' }),
        el('p', { class: 'muted', text: ctx.fissureTs ? '依你手上的遺物與目前的裂縫排序（上面的先）。' : '裂縫資料載入中，載入後會依目前有的裂縫排序。' }),
        el('ul', { class: 'wish-want-list' }, ...rows.map((r) => el('li', null,
          el('button', { type: 'button', class: 'res-relic' + (r.sale ? ' sale' : ''), 'data-act': 'relic', 'data-name': r.name }, zhRelic(r.name)),
          el('span', { class: 'wish-tags' },
            r.own ? el('small', { class: 'tag own', text: '持有 ' + r.own }) : null,
            r.open ? el('small', { class: 'tag open', text: '現有 ' + r.open + ' 個' + TIER_ZH[r.name.split(' ')[0]] + '裂縫' }) : el('small', { class: 'tag', text: '目前沒有' + TIER_ZH[r.name.split(' ')[0]] + '裂縫' }),
            r.sale ? el('small', { class: 'tag sale', text: 'Varzia 買' }) : null),
          el('span', { class: 'muted wish-for', text: r.w.map((x) => zhName(x.part)).join('、') })))));
    }

    function wishSection(ctx) {
      const list = W.entries();
      const sec = el('section', { class: 'mine-sec' }, el('div', { class: 'list-head' }, el('h2', { text: '願望清單' }), el('span', { class: 'muted', text: list.length + ' 項' })));
      if (!list.length) {
        sec.append(el('p', { class: 'hint', text: '在「遺物」「取得方式」「賦能」「Baro」頁籤按星星 ☆ 就會加到這裡。Prime 項目可以勾已經有的部件，這裡只幫你找還缺的。' }));
        return sec;
      }
      const hit = g.WFResurgence && g.WFResurgence.state.data && g.WFResurgence.state.data.active ? g.WFResurgence.state.data : null;
      if (hit && ctx) {
        const names = W.resurgenceHits(list, hit.relics || [], ctx.index);
        const prime = list.filter((e) => e.type === 'item' && (hit.primes || []).some((p) => W.matchesName(e.name, p))).map((e) => e.name);
        const all = [...new Set([...names, ...prime])];
        if (all.length) sec.append(el('div', { class: 'baro-hit' }, '✦ Varzia 這輪賣的遺物裡有你想要的：' + all.map(zhName).join('、')));
      }
      const w = wantedSection(list, ctx);
      if (w) sec.append(w);
      sec.append(...list.sort((a, b) => a.type.localeCompare(b.type) || a.name.localeCompare(b.name)).map((e) => wishCard(e, ctx)));
      return sec;
    }

    /* ── 待辦 ── */
    function todoSection() {
      const now = Date.now();
      const list = P.read(P.K.todo, []);
      const todos = Array.isArray(list) ? list : [];
      const sec = el('section', { class: 'mine-sec' }, el('div', { class: 'list-head' }, el('h2', { text: '待辦' }),
        el('span', { class: 'muted', text: '每日 ' + fmtLeft(P.nextReset('daily', now) - now) + ' 後重置，每週 ' + fmtLeft(P.nextReset('weekly', now) - now) + ' 後重置' })));
      const items = ['daily', 'weekly', 'once'].flatMap((every) => todos.filter((t) => t.every === every));
      sec.append(el('ul', { class: 'todo-list' }, ...items.map((t) => {
        const done = P.isDone(t, now);
        const box = el('input', { type: 'checkbox', 'data-act': 'todo', 'data-id': t.id, 'aria-label': t.text });
        box.checked = done;
        return el('li', { class: done ? 'done' : '' }, el('label', { class: 'check' }, box, el('span', { text: t.text })),
          el('small', { class: 'tag', text: EVERY[t.every] }),
          el('button', { type: 'button', class: 'wish-x', 'data-act': 'todo-rm', 'data-id': t.id, 'aria-label': '刪除 ' + t.text, text: '×' }));
      })));
      if (!items.length) sec.append(el('p', { class: 'hint', text: '還沒有待辦。下面可以一鍵加常用的，或自己輸入。每日／每週的勾掉之後，到重置時間會自動變回未完成。' }));
      const have = new Set(todos.map((t) => t.text));
      sec.append(el('div', { class: 'preset-row' }, ...PRESETS.filter(([, t]) => !have.has(t)).map(([every, t]) =>
        el('button', { type: 'button', class: 'chip-btn', 'data-act': 'todo-preset', 'data-every': every, 'data-text': t, text: '＋ ' + t + '（' + EVERY[every] + '）' }))));
      const text = el('input', { type: 'text', id: 'todoText', placeholder: '自己加一項，例如：刷 Forma', maxlength: '60', 'aria-label': '新待辦' });
      const every = el('select', { id: 'todoEvery', 'aria-label': '重置週期' },
        el('option', { value: 'daily', text: '每日重置' }), el('option', { value: 'weekly', text: '每週重置' }), el('option', { value: 'once', text: '只做一次' }));
      sec.append(el('form', { class: 'todo-add', 'data-act': 'todo-add' }, text, every, el('button', { type: 'submit', class: 'btn', text: '加入' })));
      return sec;
    }

    /* ── 遺物庫存 ── */
    function invSection(ctx) {
      const inv = P.read(P.K.relics, {});
      const names = Object.keys(inv).filter((n) => inv[n] && inv[n].n > 0);
      const total = names.reduce((s, n) => s + inv[n].n, 0);
      const sec = el('section', { class: 'mine-sec' }, el('div', { class: 'list-head' }, el('h2', { text: '我的遺物' }), el('span', { class: 'muted', text: total + ' 顆' })));
      if (!ctx) {
        sec.append(el('p', { class: 'hint', text: '遺物資料載入中…' }));
        return sec;
      }
      // 各紀元的建議：手上有幾顆、其中幾顆有願望的部件、現在有幾個該紀元的裂縫
      const wantedMap = W.wantedRelics(W.shownEntries(), ctx);
      const tips = Object.keys(TIER_ZH).map((tier) => {
        const mine = names.filter((n) => n.startsWith(tier + ' '));
        if (!mine.length) return null;
        const n = mine.reduce((s, x) => s + inv[x].n, 0);
        const wish = mine.filter((x) => wantedMap.has(x)).length;
        const open = ctx.tierOpen(tier);
        return el('li', { class: open ? 'go' : '' }, el('b', { text: TIER_ZH[tier] }),
          ' 你有 ' + n + ' 顆' + (wish ? '（其中 ' + wish + ' 種有你想要的部件）' : '') + '，' +
          (ctx.fissureTs ? (open ? '現在有 ' + open + ' 個裂縫，可以去開' + (wish ? '，先開有願望的' : '') + '。' : '目前沒有裂縫。') : '裂縫資料載入中。'));
      }).filter(Boolean);
      if (tips.length) sec.append(el('ul', { class: 'inv-tips' }, ...tips));

      const rows = names.sort().map((n) => el('li', { class: wantedMap.has(n) ? 'want' : '' },
        el('button', { type: 'button', class: 'link', 'data-act': 'relic', 'data-name': n, text: zhRelic(n) }),
        wantedMap.has(n) ? el('small', { class: 'tag own', text: '願望：' + wantedMap.get(n).map((x) => zhName(x.part)).join('、') }) : null,
        el('span', { class: 'inv-ctl' },
          el('button', { type: 'button', class: 'btn small', 'data-act': 'inv-dec', 'data-name': n, 'aria-label': '減一顆', text: '−' }),
          el('b', { text: String(inv[n].n) }),
          el('button', { type: 'button', class: 'btn small', 'data-act': 'inv-inc', 'data-name': n, 'aria-label': '加一顆', text: '＋' }),
          (() => {
            const s = el('select', { 'data-act': 'inv-refine', 'data-name': n, 'aria-label': zhRelic(n) + ' 精煉' }, ...REFINE.map((r, i) => el('option', { value: String(i), text: r })));
            s.value = String(inv[n].r || 0);
            return s;
          })())));
      sec.append(el('ul', { class: 'inv-list' }, ...rows));
      const dl = el('datalist', { id: 'relicNames' }, ...ctx.index.relics.map((r) => el('option', { value: zhRelic(r.name) }, r.name)));
      sec.append(el('form', { class: 'todo-add', 'data-act': 'inv-add' }, dl,
        el('input', { type: 'text', id: 'invName', list: 'relicNames', placeholder: '加一顆遺物，例如：古紀 A1 或 Lith A1', 'aria-label': '遺物名稱' }),
        el('button', { type: 'submit', class: 'btn', text: '加入' })));
      return sec;
    }

    /* ── 備份 ── */
    function backupSection() {
      const sec = el('section', { class: 'mine-sec' }, el('div', { class: 'list-head' }, el('h2', { text: '備份與搬家' })));
      sec.append(el('p', { class: 'hint', text: (W.visible ? '願望、' : '') + '待辦、遺物、已擁有，加上巫妖與賦能的勾選與提醒設定，都只存在這個瀏覽器裡（網頁版和 exe 分開、不跨裝置同步）。換裝置或想備份時，匯出成檔案，到另一邊匯入。' }),
        el('div', { class: 'backup-row' },
          el('button', { type: 'button', class: 'btn', 'data-act': 'export', text: '匯出備份' }),
          el('button', { type: 'button', class: 'btn', 'data-act': 'import', text: '匯入備份' }),
          el('input', { type: 'file', id: 'importFile', accept: 'application/json,.json', hidden: '' })));
      if (msg) sec.append(el('p', { class: msgBad ? 'res-warn' : 'muted', role: 'status', text: msg }));
      return sec;
    }

    function render() {
      const ctx = context();
      const active = root.contains(document.activeElement) ? document.activeElement : null;
      const keep = active && active.id ? { id: active.id, value: active.value } : null;
      root.replaceChildren(...[W.visible ? wishSection(ctx) : null, todoSection(), invSection(ctx), backupSection()].filter(Boolean));
      if (keep) {
        const n = document.getElementById(keep.id);
        if (n) { n.value = keep.value; n.focus(); }
      }
    }

    /* ── 操作 ── */
    const id = () => Math.random().toString(36).slice(2, 9);
    const readTodos = () => { const l = P.read(P.K.todo, []); return Array.isArray(l) ? l : []; };

    function invChange(name, fn) {
      const inv = P.read(P.K.relics, {});
      const cur = inv[name] || { n: 0, r: 0 };
      fn(cur);
      if (cur.n <= 0) delete inv[name]; else inv[name] = cur;
      P.write(P.K.relics, inv);
      render();
    }

    root.addEventListener('click', (e) => {
      const t = e.target.closest('[data-act]');
      if (!t || t.tagName === 'FORM' || t.tagName === 'SELECT') return;
      const act = t.dataset.act;
      if (act !== 'export' && act !== 'import') msg = '';
      if (act === 'relic') opts.openRelic(t.dataset.name);
      else if (act === 'open') opts.openItem(t.dataset.name);
      else if (act === 'unwish') {
        const k = t.dataset.key;
        W.toggle(k.slice(0, k.indexOf(':')), k.slice(k.indexOf(':') + 1));
        render();
      } else if (act === 'todo-preset') {
        const l = readTodos();
        l.push({ id: id(), text: t.dataset.text, every: t.dataset.every, done: 0 });
        P.write(P.K.todo, l);
        render();
      } else if (act === 'todo-rm') {
        P.write(P.K.todo, readTodos().filter((x) => x.id !== t.dataset.id));
        render();
      } else if (act === 'inv-inc') invChange(t.dataset.name, (c) => { c.n += 1; });
      else if (act === 'inv-dec') invChange(t.dataset.name, (c) => { c.n -= 1; });
      else if (act === 'export') {
        const out = P.exportAll();
        const a = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' })), download: 'wf-tool-backup-' + new Date().toISOString().slice(0, 10) + '.json' });
        document.body.append(a);
        a.click();
        a.remove();
        msg = '已匯出（' + Object.keys(out.data).length + ' 組資料）。';
        msgBad = false;
        render();
      } else if (act === 'import') document.getElementById('importFile').click();
    });

    root.addEventListener('change', (e) => {
      const t = e.target;
      const act = t.dataset && t.dataset.act;
      if (act === 'have') W.setHave('item', t.dataset.wish, t.dataset.part, t.checked), render();
      else if (act === 'todo') {
        const l = readTodos();
        const todo = l.find((x) => x.id === t.dataset.id);
        if (todo) { todo.done = t.checked ? Date.now() : 0; P.write(P.K.todo, l); }
        render();
      } else if (act === 'inv-refine') invChange(t.dataset.name, (c) => { c.r = Number(t.value); });
      else if (t.id === 'importFile' && t.files && t.files[0]) {
        t.files[0].text().then((text) => {
          const r = P.importAll(text);
          msg = r.ok ? '已匯入 ' + r.keys.length + ' 組資料，重新載入中…' : '匯入失敗：' + r.error;
          msgBad = !r.ok;
          render();
          if (r.ok) setTimeout(() => g.location.reload(), 600);
        });
      }
    });

    root.addEventListener('submit', (e) => {
      e.preventDefault();
      const act = e.target.dataset.act;
      if (act === 'todo-add') {
        const text = document.getElementById('todoText').value.trim();
        if (!text) return;
        const l = readTodos();
        l.push({ id: id(), text, every: document.getElementById('todoEvery').value, done: 0 });
        P.write(P.K.todo, l);
        render();
      } else if (act === 'inv-add') {
        const input = document.getElementById('invName');
        const raw = input.value.trim();
        const ctx = context();
        if (!raw || !ctx) return;
        const low = raw.toLowerCase();
        const hit = ctx.index.relics.find((r) => r.name.toLowerCase() === low || zhRelic(r.name).toLowerCase() === low);
        if (!hit) {
          msg = '找不到遺物「' + raw + '」，請從下拉選單選，或輸入像 Lith A1 的名稱。';
          msgBad = true;
          input.value = '';
          render();
          return;
        }
        msg = '';
        input.value = '';
        invChange(hit.name, (c) => { c.n += 1; });
      }
    });

    return { render, refresh() { opts.ensureShared(); if (g.WFWorldTab) g.WFWorldTab.ensure(); render(); } };
  }

  g.WFMine = { mount };
})(window);
