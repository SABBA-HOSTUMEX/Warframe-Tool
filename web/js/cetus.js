/* 夜靈平原（Cetus）日夜循環：完全用本機時間計算，不需要網路。
 * 循環 = 白天 + 夜晚 50 分鐘。實測白天不是剛好 100 分鐘，而是 5998874 ms，
 * 基準點也要毫秒級（API 的 activation 只到整分鐘，會差十幾秒且隨時間累積）。
 * 數值同 meowxiaoxiang.github.io/Warframe-World-State-Timer 的 plains_earth。 */
(function (g) {
  const MIN = 60000;
  const DAY = 5998874;
  const NIGHT = 3000000;
  const CYCLE = DAY + NIGHT;
  const REF_DAY_START = 1766129867176;

  const mod = (a, b) => ((a % b) + b) % b;

  /** t 時刻所處的階段：{ isDay, start, end } */
  function phaseAt(t) {
    const pos = mod(t - REF_DAY_START, CYCLE);
    const cycleStart = t - pos;
    if (pos < DAY) return { isDay: true, start: cycleStart, end: cycleStart + DAY };
    return { isDay: false, start: cycleStart + DAY, end: cycleStart + CYCLE };
  }

  /** t 之後（不含目前階段）接下來 count 個階段 */
  function upcoming(t, count) {
    const out = [];
    let p = phaseAt(t);
    while (out.length < count) {
      p = phaseAt(p.end);
      out.push(p);
    }
    return out;
  }

  /** 跟伺服器核對：回傳 {ok, diffSec, stale} 或 null（連不上）。
   * 伺服器資料常常是舊快取（expiry 早已過去），所以不拿「現在」比，
   * 而是拿它記錄的那個時段來比：該時段的種類和結束點是否跟本機算的一致。 */
  async function checkAgainstServer() {
    try {
      const res = await fetch('https://api.warframestat.us/pc/cetusCycle', { cache: 'no-store' });
      if (!res.ok) return null;
      const j = await res.json();
      const serverEnd = Date.parse(j.expiry);
      if (isNaN(serverEnd)) return null;
      const mine = phaseAt(serverEnd - 1);
      const diffSec = Math.round((mine.end - serverEnd) / 1000);
      return { ok: mine.isDay === !!j.isDay && Math.abs(diffSec) <= 60, diffSec, stale: serverEnd < Date.now() - MIN };
    } catch (e) {
      return null;
    }
  }

  g.WFCetus = { MIN, phaseAt, upcoming, checkAgainstServer };
})(window);
