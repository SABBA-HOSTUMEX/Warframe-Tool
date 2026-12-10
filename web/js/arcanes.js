/* 賦能：依裝備分類列出全部賦能，可勾選已擁有，並顯示滿級效果與取得方式。
 * 資料在 arcanes-data.js（由 scripts/gen_arcanes.py 產生），勾選狀態存在 localStorage。 */
(function (g) {
  'use strict';

  const LS_OWNED = 'wf.arcanes.v1';
  const LS_VIEW = 'wf.arcanes.view';
  const TOP = 3; // 預設顯示機率最高的幾個來源，其餘收在「更多」

  const CATS = [
    ['frame', '戰甲'], ['primary', '主武器'], ['secondary', '副武器'], ['melee', '近戰'],
    ['operator', '指揮官'], ['amp', '增幅器'], ['zaw', 'Zaw'], ['kitgun', 'Kitgun'],
  ];
  const CAT_ZH = Object.fromEntries(CATS);
  const RARITY = ['常見', '罕見', '稀有', '傳說'];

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

  const load = (key, fallback) => {
    try {
      const v = JSON.parse(localStorage.getItem(key));
      return v && typeof v === 'object' ? v : fallback;
    } catch (e) {
      return fallback;
    }
  };
  const save = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) { /* ignore */ } };

  const src = (loc) => (g.WFI18n ? g.WFI18n.source(loc) : loc);
  const fmtChance = (c) => (c >= 100 ? '購買／兌換' : (c >= 10 ? c.toFixed(1) : c.toFixed(2)) + '%');

  function sources(drops) {
    if (!drops.length) return el('p', { class: 'arc-src none', text: '暫無取得資料' });
    const li = ([loc, c]) => el('li', null, el('span', { text: src(loc) }), el('span', { class: 'chance', text: fmtChance(c) }));
    const list = el('ul', { class: 'arc-src' }, ...drops.slice(0, TOP).map(li));
    if (drops.length <= TOP) return list;
    return el('div', null, list,
      el('details', { class: 'arc-more' },
        el('summary', { text: '更多（' + (drops.length - TOP) + '）' }),
        el('ul', { class: 'arc-src' }, ...drops.slice(TOP).map(li))));
  }

  /** root：清單容器；ctl：{ q, onlyMissing, cats, total } 頁面上的控制項 */
  function mount(root, ctl) {
    const data = g.WFArcanes;
    if (!data) { root.textContent = '賦能資料載入失敗'; return; }
    let owned = load(LS_OWNED, {});
    const view = Object.assign({ cat: '', onlyMissing: false }, load(LS_VIEW, {}));
    ctl.onlyMissing.checked = !!view.onlyMissing;

    // 分類按鈕
    const catBtns = [['', '全部'], ...CATS].map(([key, label]) => {
      const b = el('button', { type: 'button', class: 'chip-btn', 'data-cat': key, text: label });
      ctl.cats.append(b);
      return b;
    });

    function render() {
      const q = ctl.q.value.trim().toLowerCase();
      const hit = (r) => !q || r[0].toLowerCase().includes(q) || r[1].toLowerCase().includes(q) || r[4].toLowerCase().includes(q);
      catBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cat === view.cat)));

      const have = data.list.filter((r) => owned[r[0]]).length;
      ctl.total.textContent = '已擁有 ' + have + ' / ' + data.list.length;

      root.replaceChildren();
      let shown = 0;
      CATS.forEach(([key, label]) => {
        if (view.cat && view.cat !== key) return;
        const all = data.list.filter((r) => r[2] === key);
        const rows = all.filter((r) => hit(r) && !(view.onlyMissing && owned[r[0]]));
        if (!rows.length) return;
        shown += rows.length;
        const n = all.filter((r) => owned[r[0]]).length;
        root.append(el('section', { class: 'lich-group' },
          el('div', { class: 'list-head' },
            el('h2', { text: label }),
            el('span', { class: 'muted', text: n + ' / ' + all.length })),
          el('div', { class: 'arc-list' }, ...rows.map((r) => {
            const on = !!owned[r[0]];
            const box = el('input', { type: 'checkbox', 'data-key': r[0], 'aria-label': r[1] + ' 已擁有' });
            box.checked = on;
            const wished = g.WFWish && g.WFWish.has('arcane', r[0]);
            return el('article', { class: 'arc' + (on ? ' on' : '') },
              g.WFWish && g.WFWish.visible ? el('button', { type: 'button', class: 'star arc-star' + (wished ? ' on' : ''), 'data-star': r[0], 'aria-pressed': String(!!wished), title: wished ? '從願望清單移除' : '加入願望清單', text: wished ? '★' : '☆' }) : null,
              el('label', { class: 'arc-head' },
                box,
                el('span', { class: 'lich-name' }, r[1], el('small', { text: r[0] })),
                el('span', { class: 'rar-tag r' + r[3], text: RARITY[r[3]] })),
              r[4] ? el('p', { class: 'arc-eff', text: r[4] }) : null,
              sources(r[5]));
          }))));
      });
      if (!shown) root.append(el('p', { class: 'empty', text: q ? '找不到符合的賦能' : '這裡的賦能都有了' }));
    }

    root.addEventListener('click', (e) => {
      const star = e.target.closest('.star');
      if (!star || !g.WFWish) return;
      const on = g.WFWish.toggle('arcane', star.dataset.star);
      star.classList.toggle('on', on);
      star.setAttribute('aria-pressed', String(on));
      star.textContent = on ? '★' : '☆';
      star.title = on ? '從願望清單移除' : '加入願望清單';
    });
    root.addEventListener('change', (e) => {
      const key = e.target.dataset && e.target.dataset.key;
      if (!key) return;
      if (e.target.checked) owned[key] = true;
      else delete owned[key];
      save(LS_OWNED, owned);
      render();
      const again = root.querySelector('input[data-key="' + CSS.escape(key) + '"]');
      if (again) again.focus();
    });
    ctl.cats.addEventListener('click', (e) => {
      const b = e.target.closest('[data-cat]');
      if (!b) return;
      view.cat = b.dataset.cat;
      save(LS_VIEW, view);
      render();
    });
    ctl.onlyMissing.addEventListener('change', () => {
      view.onlyMissing = ctl.onlyMissing.checked;
      save(LS_VIEW, view);
      render();
    });
    ctl.q.addEventListener('input', render);
    g.addEventListener('storage', (e) => {
      if (e.key === LS_OWNED) { owned = load(LS_OWNED, {}); render(); }
    });

    render();
  }

  g.WFArcanesTab = { mount, CAT_ZH };
})(window);
