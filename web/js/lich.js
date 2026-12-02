/* 巫妖武器：列出赤毒（Kuva）／教條（Tenet）／勾瘩（Coda）武器，讓使用者勾選哪些已經有 60% 加成，用來決定下一隻巫妖要刷哪把。
 * 勾選狀態存在 localStorage（只存在這個瀏覽器）。
 *
 * 清單是手動維護的（從 api.warframestat.us/weapons 篩出名稱以 Kuva / Tenet / Coda 開頭的武器）。
 * DE 推出新巫妖武器時，在對應系列加一行 [英文名, 類別] 即可；中文名稱由 WFI18n.name 自動帶入，沒有譯名就顯示英文。 */
(function (g) {
  'use strict';

  const LS_KEY = 'wf.lich.v1';
  const LS_ONLY_MISSING = 'wf.lich.onlyMissing';

  const CAT = { P: '主武器', S: '副武器', M: '近戰', AG: 'Archwing 槍' };

  const SERIES = [
    {
      id: 'kuva', zh: '赤毒', en: 'Kuva',
      weapons: [
        ['Kuva Ayanga', 'AG'], ['Kuva Brakk', 'S'], ['Kuva Bramma', 'P'], ['Kuva Chakkhurr', 'P'],
        ['Kuva Drakgoon', 'P'], ['Kuva Ghoulsaw', 'M'], ['Kuva Grattler', 'AG'], ['Kuva Hek', 'P'],
        ['Kuva Hind', 'P'], ['Kuva Karak', 'P'], ['Kuva Kohm', 'P'], ['Kuva Kraken', 'S'],
        ['Kuva Nukor', 'S'], ['Kuva Ogris', 'P'], ['Kuva Quartakk', 'P'], ['Kuva Seer', 'S'],
        ['Kuva Shildeg', 'M'], ['Kuva Sobek', 'P'], ['Kuva Tonkor', 'P'], ['Kuva Twin Stubbas', 'S'],
        ['Kuva Zarr', 'P'],
      ],
    },
    {
      id: 'tenet', zh: '教條', en: 'Tenet',
      weapons: [
        ['Tenet Agendus', 'M'], ['Tenet Arca Plasmor', 'P'], ['Tenet Cycron', 'S'], ['Tenet Detron', 'S'],
        ['Tenet Diplos', 'S'], ['Tenet Envoy', 'P'], ['Tenet Exec', 'M'], ['Tenet Ferrox', 'P'],
        ['Tenet Flux Rifle', 'P'], ['Tenet Glaxion', 'P'], ['Tenet Grigori', 'M'], ['Tenet Livia', 'M'],
        ['Tenet Plinx', 'S'], ['Tenet Quanta', 'P'], ['Tenet Spirex', 'S'], ['Tenet Tetra', 'P'],
      ],
    },
    {
      id: 'coda', zh: '勾瘩', en: 'Coda',
      weapons: [
        ['Coda Bassocyst', 'P'], ['Coda Bubonico', 'P'], ['Coda Catabolyst', 'S'], ['Coda Caustacyst', 'M'],
        ['Coda Hema', 'P'], ['Coda Hirudo', 'M'], ['Coda Mire', 'M'], ['Coda Motovore', 'M'],
        ['Coda Pathocyst', 'M'], ['Coda Pox', 'S'], ['Coda Sporothrix', 'P'], ['Coda Synapse', 'P'],
        ['Coda Tysis', 'S'],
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

  /** 把巫妖武器頁籤畫到 root；onlyMissingBox 是「只顯示未達 60%」勾選框，totalEl 顯示總進度 */
  function mount(root, onlyMissingBox, totalEl) {
    let done = readDone();
    try { onlyMissingBox.checked = localStorage.getItem(LS_ONLY_MISSING) === '1'; } catch (e) { /* ignore */ }

    function render() {
      const onlyMissing = onlyMissingBox.checked;
      let all = 0, have = 0;
      root.replaceChildren();
      SERIES.forEach((s) => {
        const n = s.weapons.filter(([en]) => done[en]).length;
        all += s.weapons.length;
        have += n;
        const rows = s.weapons
          .filter(([en]) => !(onlyMissing && done[en]))
          .map(([en, cat]) => {
            const name = zh(en);
            const box = el('input', { type: 'checkbox', 'data-weapon': en });
            box.checked = !!done[en];
            return el('label', { class: 'lich-row' + (done[en] ? ' on' : '') },
              box,
              el('span', { class: 'lich-name' }, name, name !== en ? el('small', { text: en }) : null),
              el('span', { class: 'lich-cat', text: CAT[cat] }));
          });
        root.append(el('section', { class: 'lich-group' },
          el('div', { class: 'list-head' },
            el('h2', { text: (s.zh ? s.zh + ' ' : '') + s.en }),
            el('span', { class: 'muted', text: n + ' / ' + s.weapons.length })),
          rows.length ? el('div', { class: 'lich-list' }, ...rows)
            : el('p', { class: 'empty', text: '這個系列都有 60% 了' })));
      });
      totalEl.textContent = '已完成 ' + have + ' / ' + all;
    }

    root.addEventListener('change', (e) => {
      const en = e.target.dataset && e.target.dataset.weapon;
      if (!en) return;
      if (e.target.checked) done[en] = true;
      else delete done[en];
      writeDone(done);
      render();
      // 重畫後把焦點放回同一把武器（用鍵盤操作時不會跳掉）；只顯示未達 60% 時它可能已被隱藏
      const again = root.querySelector('input[data-weapon="' + CSS.escape(en) + '"]');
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

  g.WFLich = { SERIES, mount };
})(window);
