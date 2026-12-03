/* 提醒：響聲、視窗內浮動通知、桌面通知、exe 工作列閃爍。夜靈時鐘與裂縫入侵頁籤共用。
 * 浮動通知放在頁面的 #toasts。 */
(function (g) {
  'use strict';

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

  let audioCtx = null;
  function beep() {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      [0, 0.22, 0.44].forEach((delay, i) => {
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.type = 'sine';
        o.frequency.value = i === 2 ? 1175 : 880;
        const t0 = audioCtx.currentTime + delay;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.25, t0 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2);
        o.connect(g).connect(audioCtx.destination);
        o.start(t0);
        o.stop(t0 + 0.22);
      });
    } catch (e) { /* 沒有音效裝置就算了 */ }
  }
  // 瀏覽器要求先有使用者操作才能發聲：第一次點擊時預先建立
  window.addEventListener('pointerdown', () => {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
    } catch (e) { /* ignore */ }
  }, { once: true });

  function toast(text) {
    const t = el('div', { class: 'toast', role: 'alert' }, el('span', null, text));
    const x = el('button', { type: 'button', 'aria-label': '關閉', text: '×' });
    x.addEventListener('click', () => t.remove());
    t.append(x);
    document.getElementById('toasts').append(t);
    setTimeout(() => t.remove(), 60000);
  }

  function notifySupported() { return typeof Notification !== 'undefined'; }

  function ensurePermission(onChange) {
    if (notifySupported() && Notification.permission === 'default') {
      Notification.requestPermission().then(() => onChange && onChange()).catch(() => {});
    }
  }

  function fire(title, body) {
    beep();
    toast(title + '　' + body);
    if (notifySupported() && Notification.permission === 'granted') {
      try { new Notification(title, { body, silent: true }); } catch (e) { /* ignore */ }
    }
    if (window.wfNative) window.wfNative.flash();
  }


  g.WFNotify = { fire, toast, supported: notifySupported, ensurePermission };
})(window);
