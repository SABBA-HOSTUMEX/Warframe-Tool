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

    function render() {
      const onlyMissing = onlyMissingBox.checked;
      const show = (key) => !(onlyMissing && done[key]);
      const count = (list) => list.filter((x) => done[x[0]]).length;
      let wAll = 0, wHave = 0, eAll = 0, eHave = 0;
      root.replaceChildren(plannerTable(done));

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

  g.WFLich = { SERIES, PROGENITOR, mount };
})(window);
