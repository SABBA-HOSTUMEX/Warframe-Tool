/* 巫妖：赤毒（Kuva）／教條（Tenet）／勾瘩（Coda）的武器與幻紋。
 * 勾選已有 60% 加成的武器、已擁有的幻紋，用來決定下一隻巫妖要刷什麼、用什麼戰甲生。
 * 勾選狀態存在 localStorage（只存在這個瀏覽器）。
 *
 * 清單都是手動維護的：
 * - 武器：從 api.warframestat.us/weapons 篩出名稱帶 Kuva / Tenet / Coda 的武器（注意有不是以系列名開頭的，例如 Dual Coda Torxica）。
 *   新武器在對應系列加一行 [英文名, 類別]；中文名稱由 WFI18n.name 自動帶入，沒有譯名就顯示英文。
 * - 幻紋：名稱取自官方 PublicExport（ExportCustoms），屬性對照取自 Warframe Wiki 的 Kuva Lich／Sisters of Parvos Rewards 頁。
 * - 戰甲 → 屬性：Warframe Wiki 的 Progenitor 表（Prime／Umbra 與原版同屬性）。新戰甲加到 PROGENITOR 對應屬性即可。 */
(function (g) {
  'use strict';

  const LS_KEY = 'wf.lich.v1';
  const LS_ONLY_MISSING = 'wf.lich.onlyMissing';

  const CAT = { P: '主武器', S: '副武器', M: '近戰', AG: 'Archwing 槍' };

  // 屬性（順序同 Wiki 的 Progenitor 表）
  const ELEM = [
    ['impact', '衝擊'], ['heat', '火焰'], ['cold', '冰凍'], ['elec', '電擊'],
    ['toxin', '毒素'], ['mag', '磁力'], ['rad', '輻射'],
  ];
  const ELEM_ZH = Object.fromEntries(ELEM);

  // 生出巫妖的戰甲 → 屬性（赤毒與姐妹共用）
  const PROGENITOR = {
    impact: ['Baruuk', 'Dante', 'Gauss', 'Grendel', 'Rhino', 'Sevagoth', 'Sirius & Orion', 'Wukong', 'Zephyr'],
    heat: ['Chroma', 'Ember', 'Inaros', 'Jade', 'Kullervo', 'Nezha', 'Protea', 'Temple', 'Uriel', 'Vauban', 'Wisp'],
    cold: ['Frost', 'Gara', 'Hildryn', 'Koumei', 'Narin', 'Revenant', 'Styanax', 'Titania', 'Trinity'],
    elec: ['Banshee', 'Caliban', 'Excalibur', 'Follie', 'Gyre', 'Limbo', 'Nova', 'Valkyr', 'Volt'],
    toxin: ['Atlas', 'Dagath', 'Ivara', 'Khora', 'Nekros', 'Nidus', 'Nokko', 'Oberon', 'Oraxia', 'Saryn'],
    mag: ['Citrine', 'Cyte-09', 'Harrow', 'Hydroid', 'Lavos', 'Mag', 'Mesa', 'Xaku', 'Yareli'],
    rad: ['Ash', 'Equinox', 'Garuda', 'Loki', 'Mirage', 'Nyx', 'Octavia', 'Qorvex', 'Voruna'],
  };

  const SERIES = [
    {
      id: 'kuva', zh: '赤毒', en: 'Kuva', short: '赤毒',
      weapons: [
        ['Kuva Ayanga', 'AG'], ['Kuva Brakk', 'S'], ['Kuva Bramma', 'P'], ['Kuva Chakkhurr', 'P'],
        ['Kuva Drakgoon', 'P'], ['Kuva Ghoulsaw', 'M'], ['Kuva Grattler', 'AG'], ['Kuva Hek', 'P'],
        ['Kuva Hind', 'P'], ['Kuva Karak', 'P'], ['Kuva Kohm', 'P'], ['Kuva Kraken', 'S'],
        ['Kuva Nukor', 'S'], ['Kuva Ogris', 'P'], ['Kuva Quartakk', 'P'], ['Kuva Seer', 'S'],
        ['Kuva Shildeg', 'M'], ['Kuva Sobek', 'P'], ['Kuva Tonkor', 'P'], ['Kuva Twin Stubbas', 'S'],
        ['Kuva Zarr', 'P'],
      ],
      // [英文名, 官方繁中名, 屬性]
      ephemera: [
        ['Vengeful Shockwave Ephemera', '復仇震波幻紋', 'impact'],
        ['Vengeful Flame Ephemera', '復仇火焰幻紋', 'heat'],
        ['Vengeful Chill Ephemera', '復仇寒冰幻紋', 'cold'],
        ['Vengeful Charge Ephemera', '復仇衝鋒幻紋', 'elec'],
        ['Vengeful Toxin Ephemera', '復仇毒素幻紋', 'toxin'],
        ['Vengeful Pull Ephemera', '復仇磁力幻紋', 'mag'],
        ['Vengeful Trickster Ephemera', '復仇惡作劇幻紋', 'rad'],
      ],
    },
    {
      id: 'tenet', zh: '教條', en: 'Tenet', short: '姐妹',
      weapons: [
        ['Tenet Agendus', 'M'], ['Tenet Arca Plasmor', 'P'], ['Tenet Cycron', 'S'], ['Tenet Detron', 'S'],
        ['Tenet Diplos', 'S'], ['Tenet Envoy', 'P'], ['Tenet Exec', 'M'], ['Tenet Ferrox', 'P'],
        ['Tenet Flux Rifle', 'P'], ['Tenet Glaxion', 'P'], ['Tenet Grigori', 'M'], ['Tenet Livia', 'M'],
        ['Tenet Plinx', 'S'], ['Tenet Quanta', 'P'], ['Tenet Spirex', 'S'], ['Tenet Tetra', 'P'],
      ],
      ephemera: [
        ['Kyruna Ephemera', '凱茹娜幻紋', 'impact'],
        ['Zarina Ephemera', '扎莉娜幻紋', 'heat'],
        ['Gloriana Ephemera', '葛洛莉安娜幻紋', 'cold'],
        ['Sybillina Ephemera', '賽比莉娜幻紋', 'elec'],
        ['Lucretia Ephemera', '盧克麗霞幻紋', 'toxin'],
        ['Solena Ephemera', '索莉娜幻紋', 'mag'],
        ['Hypatia Ephemera', '海帕蒂婭幻紋', 'rad'],
      ],
    },
    {
      id: 'coda', zh: '勾瘩', en: 'Coda',
      note: '勾瘩不受戰甲影響：約 57% 會帶隨機一種幻紋。武器不是打勾瘩掉的，是向 Eleanor 購買（屬性與百分比每 4 天隨商店輪替隨機）。',
      weapons: [
        ['Coda Bassocyst', 'P'], ['Coda Bubonico', 'P'], ['Coda Catabolyst', 'S'], ['Coda Caustacyst', 'M'],
        ['Coda Hema', 'P'], ['Coda Hirudo', 'M'], ['Coda Mire', 'M'], ['Coda Motovore', 'M'],
        ['Coda Pathocyst', 'M'], ['Coda Pox', 'S'], ['Coda Sporothrix', 'P'], ['Coda Synapse', 'P'],
        ['Coda Tysis', 'S'], ['Dual Coda Torxica', 'S'],
      ],
      ephemera: [
        ['Heart-Throb Ephemera', '心悸幻紋'], ['Tail Feather Ephemera', '尾羽幻紋'],
        ['Heart-Beat Ephemera', '心跳幻紋'], ['Luv-Byte Ephemera', '愛元幻紋'],
        ['Pins-N-Needles Ephemera', '針氈幻紋'], ['Embracer Ephemera', '擁抱幻紋'],
        ['Lovestruck Ephemera', '癡情幻紋'], ['Soul-Eye Ephemera', '魂眼幻紋'],
      ],
    },
  ];

  /* ── 轉嫁融合（Valence Fusion）──
   * 把兩把同種的赤毒／教條／勾瘩武器融合成一把：結果＝兩把中較高的加成 × 1.1，上限 60%；
   * 算出來 ≥ 58% 就直接進位成 60%。來源：Warframe 維基（Kuva Lich）、Gamepur、官方論壇；
   * 沒有在遊戲裡逐一驗證，以融合確認畫面顯示的數字為準。 */
  const VALENCE = { mult: 1.1, cap: 60, snap: 58, min: 25 };

  /** 兩把武器的加成（%）→ 融合後的加成（%） */
  function fuse(a, b) {
    const raw = Math.max(a, b) * VALENCE.mult;
    return raw >= VALENCE.snap ? VALENCE.cap : raw;
  }

  /** 材料至少要多少 % 才能一次融合到 60%（無條件進位到小數 1 位） */
  const minDonor = () => Math.ceil((VALENCE.snap / VALENCE.mult) * 10 - 1e-9) / 10;

  /** 一直拿同樣 % 的材料融合：回傳每一步的結果，直到 60%（最多 30 步） */
  function chain(a, b) {
    const out = [];
    let cur = a;
    while (cur < VALENCE.cap && out.length < 30) {
      const next = fuse(cur, b);
      if (next <= cur) break; // 不會再增加（輸入不合理）
      out.push(next);
      cur = next;
    }
    return out;
  }

  const fmtPct = (v) => (Math.round(v * 10) / 10).toFixed(1) + '%';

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

  function readDone() {
    try {
      const v = JSON.parse(localStorage.getItem(LS_KEY));
      return v && typeof v === 'object' ? v : {};
    } catch (e) {
      return {};
    }
  }
  function writeDone(done) {
    try { localStorage.setItem(LS_KEY, JSON.stringify(done)); } catch (e) { /* ignore */ }
  }

  const zh = (en) => (g.WFI18n ? g.WFI18n.name(en) : en);

  /** 一列可勾選項目（武器或幻紋）。key＝存檔用的英文名 */
  function row(key, name, tag, on, tagClass) {
    const box = el('input', { type: 'checkbox', 'data-key': key });
    box.checked = on;
    return el('label', { class: 'lich-row' + (on ? ' on' : '') },
      box,
      el('span', { class: 'lich-name' }, name, name !== key ? el('small', { text: key }) : null),
      tag ? el('span', { class: 'lich-cat' + (tagClass ? ' ' + tagClass : ''), text: tag }) : el('span'));
  }

  /** 轉嫁融合計算機：輸入兩把武器的 %，算出結果、畫出示意圖、列出連續融合的路線 */
  function valenceCard() {
    const LS_VALENCE = 'wf.lich.valence';
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(LS_VALENCE)) || {}; } catch (e) { /* ignore */ }
    const num = (v, d) => (Number.isFinite(Number(v)) && v !== '' && v != null ? Number(v) : d);

    const input = (id, value) => el('input', { type: 'number', id, min: '0', max: '60', step: '0.1', value: String(value), inputmode: 'decimal' });
    const inA = input('valA', num(saved.a, 40));
    const inB = input('valB', num(saved.b, 30));
    const out = el('div', { class: 'val-out' });

    /** 一條橫條：value / 60 的寬度，並標出 58% 進位線與 60% 上限線 */
    const bar = (label, value, cls, note) => el('div', { class: 'val-row' },
      el('span', { class: 'val-label', text: label }),
      el('div', { class: 'val-track' },
        el('i', { class: 'val-fill ' + cls, style: 'width:' + Math.min(100, (value / VALENCE.cap) * 100) + '%' }),
        el('b', { class: 'val-mark snap', style: 'left:' + (VALENCE.snap / VALENCE.cap) * 100 + '%', title: '58%：以上進位成 60%' }),
        el('b', { class: 'val-mark cap', style: 'left:100%', title: '上限 60%' })),
      el('span', { class: 'val-num', text: fmtPct(value) }),
      note ? el('span', { class: 'val-note', text: note }) : null);

    function render() {
      const a = Math.max(0, num(inA.value, 0));
      const b = Math.max(0, num(inB.value, 0));
      try { localStorage.setItem(LS_VALENCE, JSON.stringify({ a: inA.value, b: inB.value })); } catch (e) { /* ignore */ }
      const hi = Math.max(a, b);
      const raw = hi * VALENCE.mult;
      const res = fuse(a, b);
      const why = raw >= VALENCE.cap ? '超過上限（' + fmtPct(raw) + '），取 60%'
        : raw >= VALENCE.snap ? fmtPct(raw) + ' ≥ 58%，進位成 60%'
          : '';
      const steps = chain(res, b); // 融合一次之後，繼續用同樣 % 的材料
      const route = [a, res, ...steps];
      out.replaceChildren(...[
        el('div', { class: 'val-diagram' },
          bar('你的武器', a, 'a'),
          bar('材料武器', b, 'b'),
          el('div', { class: 'val-arrow', text: '▼ 取較高的 ' + fmtPct(hi) + '，× 1.1 ＝ ' + fmtPct(raw) }),
          bar('融合結果', res, 'r', why),
          el('div', { class: 'val-legend' }, el('i', { class: 'snap' }), ' 58% 進位線　', el('i', { class: 'cap' }), ' 60% 上限')),
        el('p', { class: 'val-result' }, '融合後 ', el('b', { text: fmtPct(res) }),
          res >= VALENCE.cap ? '（已達上限）' : steps.length ? '，再用同樣的材料還要融合 ' + steps.length + ' 次到 60%' : ''),
        res < VALENCE.cap && steps.length
          ? el('div', { class: 'val-chain', 'aria-label': '連續融合路線' },
            ...route.flatMap((v, i) => [i ? el('span', { class: 'val-to', text: '→' }) : null,
              el('span', { class: 'val-chip' + (v >= VALENCE.cap ? ' full' : i === 0 ? ' start' : ''), text: fmtPct(v) })].filter(Boolean)))
          : null].filter(Boolean)); // replaceChildren 不吃 null
    }
    [inA, inB].forEach((i) => i.addEventListener('input', render));

    const card = el('section', { class: 'card val' },
      el('h2', { text: '轉嫁融合（Valence Fusion）計算機' }),
      el('p', { class: 'muted', text: '把兩把同種的赤毒、教條或勾瘩武器融合成一把。' }),
      el('div', { class: 'val-formula' },
        el('span', { class: 'val-eq', text: '結果 ＝ 兩把中較高的加成 × 1.1（上限 60%）' }),
        el('span', { class: 'val-eq', text: '算出來 ≥ 58% 就直接進位成 60%，所以材料只要 ≥ ' + minDonor() + '% 就能一次到 60%' })),
      el('div', { class: 'val-inputs' },
        el('label', { class: 'field' }, el('span', { text: '你的武器（%）' }), inA),
        el('label', { class: 'field' }, el('span', { text: '材料武器（%）' }), inB)),
      out,
      el('p', { class: 'hint val-hint', text: '公式整理自 Warframe 維基與攻略網站，沒有在遊戲裡逐一驗證，以融合確認畫面的數字為準。融合後屬性、觸媒與 Forma 是否保留，各來源說法不一，建議把多的那把融合進你已經投資過的那把。' }));
    render();
    return card;
  }

  /** 「下一隻用什麼戰甲生？」：每個屬性在赤毒／姐妹是否已有幻紋，缺的亮顯 */
  function plannerTable(done) {
    const withElem = SERIES.filter((s) => s.ephemera.some((e) => e[2]));
    const byElem = (s, key) => s.ephemera.find((e) => e[2] === key);
    const head = el('div', { class: 'plan-row plan-head' },
      el('span', { text: '屬性' }),
      ...withElem.map((s) => el('span', { text: s.short + '幻紋' })),
      el('span', { text: '可用戰甲（含 Prime／Umbra）' }));
    const rows = ELEM.map(([key, label]) => {
      const cells = withElem.map((s) => {
        const e = byElem(s, key);
        const have = e && done[e[0]];
        return el('span', { class: have ? 'have' : 'miss', title: e ? e[1] : '', text: have ? '✓ 已有' : '缺' });
      });
      const missing = cells.some((c) => c.className === 'miss');
      return el('div', { class: 'plan-row el-' + key + (missing ? ' need' : '') },
        el('span', { class: 'el-name', text: label }),
        ...cells,
        el('span', { class: 'frames', text: PROGENITOR[key].map(zh).join('、') }));
    });
    return el('section', { class: 'card plan' },
      el('h2', { text: '下一隻用什麼戰甲生？' }),
      el('p', { class: 'muted', text: '赤毒與姐妹有 20% 機率帶幻紋，幻紋屬性＝生出牠的戰甲屬性。缺的屬性會亮起來。' }),
      el('div', { class: 'plan-grid', style: '--cols:' + withElem.length }, head, ...rows));
  }

  /** 把巫妖頁籤畫到 root；onlyMissingBox 是「只顯示還沒有的」勾選框，totalEl 顯示總進度 */
  function mount(root, onlyMissingBox, totalEl) {
    let done = readDone();
    try { onlyMissingBox.checked = localStorage.getItem(LS_ONLY_MISSING) === '1'; } catch (e) { /* ignore */ }
    const valence = valenceCard(); // 只建一次，重畫時放回去，輸入的數字不會被洗掉

    function render() {
      const onlyMissing = onlyMissingBox.checked;
      const show = (key) => !(onlyMissing && done[key]);
      const count = (list) => list.filter((x) => done[x[0]]).length;
      let wAll = 0, wHave = 0, eAll = 0, eHave = 0;
      root.replaceChildren(valence, plannerTable(done));

      SERIES.forEach((s) => {
        const wn = count(s.weapons), en = count(s.ephemera);
        wAll += s.weapons.length; wHave += wn;
        eAll += s.ephemera.length; eHave += en;

        const wRows = s.weapons.filter(([k]) => show(k))
          .map(([k, cat]) => row(k, zh(k), CAT[cat], !!done[k]));
        const eRows = s.ephemera.filter(([k]) => show(k))
          .map(([k, name, elem]) => row(k, name, elem ? ELEM_ZH[elem] : '', !!done[k], elem ? 'el-tag el-' + elem : ''));
        const list = (rows, allDone) => rows.length ? el('div', { class: 'lich-list' }, ...rows)
          : el('p', { class: 'empty', text: allDone });

        root.append(el('section', { class: 'lich-group' },
          el('div', { class: 'list-head' },
            el('h2', { text: s.zh + ' ' + s.en }),
            el('span', { class: 'muted', text: '武器 ' + wn + ' / ' + s.weapons.length + ' · 幻紋 ' + en + ' / ' + s.ephemera.length })),
          s.note ? el('p', { class: 'hint lich-note', text: s.note }) : null,
          el('h3', { class: 'lich-sub', text: '武器（60%）' }),
          list(wRows, '武器都有 60% 了'),
          el('h3', { class: 'lich-sub', text: '幻紋' }),
          list(eRows, '幻紋都有了')));
      });
      totalEl.textContent = '武器 ' + wHave + ' / ' + wAll + ' · 幻紋 ' + eHave + ' / ' + eAll;
    }

    root.addEventListener('change', (e) => {
      const key = e.target.dataset && e.target.dataset.key;
      if (!key) return;
      if (e.target.checked) done[key] = true;
      else delete done[key];
      writeDone(done);
      render();
      // 重畫後把焦點放回同一項（用鍵盤操作時不會跳掉）；只顯示還沒有的時它可能已被隱藏
      const again = root.querySelector('input[data-key="' + CSS.escape(key) + '"]');
      if (again) again.focus();
    });
    onlyMissingBox.addEventListener('change', () => {
      try { localStorage.setItem(LS_ONLY_MISSING, onlyMissingBox.checked ? '1' : '0'); } catch (e) { /* ignore */ }
      render();
    });
    // 其他分頁（或另一個視窗）改了勾選時同步
    g.addEventListener('storage', (e) => {
      if (e.key === LS_KEY) { done = readDone(); render(); }
    });

    render();
  }

  g.WFLich = { SERIES, PROGENITOR, mount, valence: { fuse, minDonor, chain } };
})(window);
