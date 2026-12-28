/* 紫卡頁籤：選紫卡類型（或搜尋武器）、等級、詞條與卡上數值 → 每個詞條的範圍、數值位置、可拼接的組合。
 * 計算在 riven.js；資料 riven-data.js 由 scripts/gen_riven.py 產生，打開頁籤時才載入。 */
(function (g) {
  'use strict';

  const DATA_SRC = 'js/riven-data.js';
  const LS = 'wf.riven.v1';
  const ROWS = [false, false, false, true]; // 三個正面＋一個負面
  const TYPE_ORDER = ['rifle', 'shotgun', 'pistol', 'archgun', 'melee', 'kitgun', 'zaw'];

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

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = () => reject(new Error(src + ' 載入失敗'));
      document.head.appendChild(s);
    });
  }

  const read = () => {
    try {
      const v = JSON.parse(localStorage.getItem(LS));
      return v && typeof v === 'object' ? v : null;
    } catch (e) {
      return null;
    }
  };
  const write = (v) => { try { localStorage.setItem(LS, JSON.stringify(v)); } catch (e) { /* ignore */ } };

  /** 顯示值格式：百分比帶正負號、陣營用倍率 */
  function fmt(stat, x) {
    if (x === null || x === undefined || Number.isNaN(x)) return '';
    if (stat.unit === 'x') return '×' + x.toFixed(2);
    const sign = x > 0 ? '+' : x < 0 ? '−' : '';
    const n = Math.abs(x);
    if (stat.unit === '%') return sign + n.toFixed(1) + '%';
    if (stat.unit === 's') return sign + n.toFixed(1) + ' 秒';
    if (stat.unit === 'm') return sign + n.toFixed(2) + ' m';
    return sign + n.toFixed(1);
  }

  const fmtRange = (stat, r) => {
    const [a, b] = r.lo <= r.hi ? [r.lo, r.hi] : [r.hi, r.lo];
    return fmt(stat, a) + ' ～ ' + fmt(stat, b);
  };

  function mount(root) {
    if (root.dataset.mounted) return;
    root.dataset.mounted = '1';
    root.append(el('p', { class: 'muted', text: '載入紫卡資料…' }));
    (g.WFRivenData ? Promise.resolve() : loadScript(DATA_SRC))
      .then(() => build(root, g.WFRivenData))
      .catch((e) => { root.textContent = '紫卡資料載入失敗：' + e.message; });
  }

  function build(root, data) {
    const R = g.WFRiven;
    const zhName = (en) => (g.WFI18n ? g.WFI18n.name(en) : en);
    const saved = read() || {};
    const state = {
      type: data.types[saved.type] ? saved.type : 'rifle',
      rank: Number.isInteger(saved.rank) ? saved.rank : 8,
      lines: ROWS.map((neg, i) => ({ neg, tag: (saved.lines && saved.lines[i] && saved.lines[i].tag) || '', value: (saved.lines && saved.lines[i] && saved.lines[i].value) || '' })),
    };

    root.textContent = '';
    // ── 上方：類型、武器、等級
    const typeSel = el('select', { 'aria-label': '紫卡類型' },
      ...TYPE_ORDER.filter((t) => data.types[t]).map((t) => el('option', { value: t, text: data.types[t].label + ' 紫卡' })));
    const weaponList = el('datalist', { id: 'rivenWeapons' });
    const weaponName = {}; // 顯示名 → 英文名
    Object.keys(data.weapons).sort().forEach((en) => {
      const zh = zhName(en);
      const label = zh === en ? en : zh + '（' + en + '）';
      weaponName[label] = en;
      weaponName[en.toLowerCase()] = en;
      weaponName[zh] = en;
      weaponList.append(el('option', { value: label }));
    });
    const weaponIn = el('input', { type: 'search', list: 'rivenWeapons', placeholder: '或輸入武器名稱自動帶出類型', 'aria-label': '武器', autocomplete: 'off' });
    const rankSel = el('select', { 'aria-label': '紫卡等級' },
      ...[8, 7, 6, 5, 4, 3, 2, 1, 0].map((r) => el('option', { value: String(r), text: r + ' 級' + (r === 8 ? '（滿級）' : '') })));
    const nameIn = el('input', { type: 'search', placeholder: '紫卡名稱（例如 Critaata、Rubico Visi-critatis）自動帶出正面詞條', 'aria-label': '紫卡名稱', autocomplete: 'off' });
    const nameMsg = el('div', { class: 'riven-name-msg' });
    root.append(el('div', { class: 'card filters riven-bar' }, typeSel, weaponIn, weaponList, rankSel, nameIn));
    root.append(nameMsg);

    // ── 詞條輸入
    const rowEls = state.lines.map((line, i) => {
      const sel = el('select', { 'aria-label': (line.neg ? '負面' : '正面') + '詞條 ' + (i + 1) });
      const val = el('input', { type: 'number', step: 'any', inputmode: 'decimal', placeholder: '卡上數值（可不填）', 'aria-label': '數值' });
      sel.addEventListener('change', () => { line.tag = sel.value; render(); });
      val.addEventListener('input', () => { line.value = val.value; render(); });
      return { sel, val, row: el('div', { class: 'riven-line' + (line.neg ? ' neg' : '') }, el('span', { class: 'riven-sign', text: line.neg ? '負面' : '正面' }), sel, val) };
    });
    root.append(el('div', { class: 'card riven-lines' }, ...rowEls.map((r) => r.row)));
    const out = el('div', { class: 'riven-out' });
    root.append(out);
    root.append(el('p', { class: 'hint', text: '數值公式依 Warframe Wiki：基礎值 ×（等級＋1）／9 × 1.2（傾向已取消，所有武器相同）× 正負詞條組合倍率 × 隨機 0.9～1.1。' +
      '紫卡名稱只包含正面詞條，負面詞條和數值仍需自己輸入。「位置」0% 是下限、100% 是上限。陣營傷害請輸入倍率（例如 1.45）。拼接後正負詞條數不變，拼接詞條以佔一個正面位置計算；拼接詞條沿用被消耗兩詞條中較高的隨機值。' }));

    function fillOptions() {
      const t = data.types[state.type];
      const stats = t.stats.slice().sort((a, b) => a.zh.localeCompare(b.zh, 'zh-Hant'));
      state.lines.forEach((line, i) => {
        const { sel, val } = rowEls[i];
        sel.textContent = '';
        sel.append(el('option', { value: '', text: '（不選）' }));
        stats.filter((s) => (line.neg ? !s.spliced : !s.negOnly))
          .forEach((s) => sel.append(el('option', { value: s.tag, text: s.zh + '（' + s.en + '）' + (s.spliced ? '　拼接' : '') })));
        if (!t.stats.some((s) => s.tag === line.tag)) line.tag = '';
        sel.value = line.tag;
        val.value = line.value;
      });
    }

    function render() {
      write({ type: state.type, rank: state.rank, lines: state.lines.map((l) => ({ tag: l.tag, value: l.value })) });
      const t = data.types[state.type];
      const byTag = new Map(t.stats.map((s) => [s.tag, s]));
      const lines = state.lines.filter((l) => l.tag).map((l) => ({ tag: l.tag, neg: l.neg, value: l.value === '' ? null : Number(l.value) }));
      const { nPos, nNeg } = R.countOf(lines);
      out.textContent = '';
      const dup = lines.length !== new Set(lines.map((l) => l.tag)).size;
      if (!lines.length) { out.append(el('p', { class: 'muted', text: '選擇卡上的詞條開始計算。' })); return; }
      if (dup) { out.append(el('p', { class: 'warn', text: '同一個詞條不能選兩次。' })); return; }
      if (nPos < 2) { out.append(el('p', { class: 'muted', text: '紫卡有 2～3 個正面詞條，請再選正面詞條。' })); return; }
      if (lines.filter((l) => byTag.get(l.tag).spliced).length > 1) { out.append(el('p', { class: 'warn', text: '一張紫卡最多只有一個拼接詞條。' })); return; }

      const rows = lines.map((l) => {
        const s = byTag.get(l.tag);
        const r = R.range(s, state.rank, nPos, nNeg, l.neg);
        const p = R.position(s, state.rank, nPos, nNeg, l.neg, l.value);
        const pos = !p ? el('td', { class: 'muted', text: '—' })
          : p.ok ? el('td', null, el('span', { class: 'riven-bar-track' }, el('span', { class: 'riven-bar-fill', style: 'width:' + Math.round(Math.min(1, Math.max(0, p.u)) * 100) + '%' })), ' ' + Math.round(Math.min(1, Math.max(0, p.u)) * 100) + '%')
            : el('td', { class: 'warn', text: '超出範圍（等級、類型或正負詞條數可能選錯）' });
        return el('tr', { class: l.neg ? 'neg' : '' },
          el('td', { text: (l.neg ? '負面　' : '') + s.zh }),
          el('td', { text: l.value === null ? '' : fmt(s, l.value) }),
          el('td', { text: fmtRange(s, r) }),
          pos);
      });
      out.append(el('div', { class: 'card' },
        el('h3', { text: data.types[state.type].label + ' 紫卡　' + state.rank + ' 級　' + nPos + ' 正' + (nNeg ? ' ' + nNeg + ' 負' : '') }),
        el('table', { class: 'riven-table' },
          el('thead', null, el('tr', null, el('th', { text: '詞條' }), el('th', { text: '卡上數值' }), el('th', { text: '範圍' }), el('th', { text: '位置' }))),
          el('tbody', null, ...rows))));

      const sp = R.splices(t, lines, state.rank);
      const box = el('div', { class: 'card' }, el('h3', { text: '可拼接' }));
      if (lines.some((l) => byTag.get(l.tag).spliced)) box.append(el('p', { class: 'muted', text: '這張卡已經有拼接詞條，不能再拼接。' }));
      else if (!sp.length) box.append(el('p', { class: 'muted', text: '卡上的詞條沒有可以拼接的組合。' }));
      else {
        box.append(el('ul', { class: 'riven-splices' }, ...sp.map((x) => {
          const s = byTag.get(x.out);
          return el('li', null,
            el('b', { text: byTag.get(x.a).zh + ' ＋ ' + byTag.get(x.b).zh + ' → ' + s.zh }),
            el('span', { text: '　範圍 ' + fmtRange(s, x.range) }),
            x.value === null ? el('span', { class: 'muted', text: [x.a, x.b].every((tag) => lines.find((l) => l.tag === tag).value !== null)
              ? '　（有詞條數值超出範圍，無法算出拼接後數值）' : '　（兩個詞條都填數值可算出拼接後數值）' })
              : el('span', { text: '　拼接後約 ' + fmt(s, x.value) + '（位置 ' + Math.round(x.u * 100) + '%）' }),
            el('span', { class: 'muted', text: '　另補一個隨機' + (x.replacementNeg ? '負面' : '正面') + '詞條' }));
        })));
      }
      out.append(box);
    }

    typeSel.value = state.type;
    rankSel.value = String(state.rank);
    typeSel.addEventListener('change', () => { state.type = typeSel.value; fillOptions(); render(); });
    rankSel.addEventListener('change', () => { state.rank = Number(rankSel.value); render(); });
    weaponIn.addEventListener('change', () => {
      const q = weaponIn.value.trim();
      const en = weaponName[q] || weaponName[q.toLowerCase()];
      if (en && data.types[data.weapons[en]]) {
        state.type = data.weapons[en];
        typeSel.value = state.type;
        fillOptions();
        render();
      }
    });
    // 紫卡名稱 → 正面詞條（名稱前可帶武器名稱，會一併帶出類型）
    const statName = (tag) => { const s = data.types[state.type].stats.find((x) => x.tag === tag); return s ? s.zh : tag; };
    function applyTags(tags) {
      state.lines.filter((l) => !l.neg).forEach((line, i) => {
        const tag = tags[i] || '';
        if (line.tag !== tag) { line.tag = tag; line.value = ''; }
      });
      nameMsg.textContent = '';
      fillOptions();
      render();
    }
    nameIn.addEventListener('change', () => {
      const q = nameIn.value.trim();
      nameMsg.textContent = '';
      if (!q) return;
      const rest = q.split(/\s+/).slice(0, -1).join(' ');
      const en = rest && (weaponName[rest] || weaponName[rest.toLowerCase()]);
      if (en && data.types[data.weapons[en]]) {
        state.type = data.weapons[en];
        typeSel.value = state.type;
        weaponIn.value = '';
      }
      const found = R.parseName(data.types[state.type], q);
      if (found.length === 1) { applyTags(found[0]); return; }
      if (!found.length) {
        nameMsg.append(el('p', { class: 'warn', text: '名稱對不上' + data.types[state.type].label + ' 紫卡的詞條，請確認紫卡類型和名稱（英文名稱，例如 Critaata）。' }));
        return;
      }
      nameMsg.append(el('p', { class: 'muted', text: '這個名稱有幾種可能，請選一個：' }),
        ...found.map((tags) => {
          const b = el('button', { type: 'button', class: 'riven-name-pick', text: tags.map(statName).join(' ＋ ') });
          b.addEventListener('click', () => applyTags(tags));
          return b;
        }));
    });
    fillOptions();
    render();
  }

  g.WFRivenTab = { mount };
})(window);
