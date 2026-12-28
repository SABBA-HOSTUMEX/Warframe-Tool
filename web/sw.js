/* Service worker：讓網頁能離線開啟、能「加到主畫面」。
 * 只快取自己這個網站的檔案；遺物資料（drops.warframestat.us、api.warframestat.us）是跨網域請求，
 * 不經過這裡，仍由 app 自己快取 12 小時。
 * 檔案採「網路優先」，更新網站後使用者重新整理就拿到新版，不用改 VERSION；
 * 只有想強制清掉所有舊快取時才把 VERSION 加一。 */
const VERSION = 'wf-tools-v1';
const FILES = [
  './',
  'index.html',
  'manifest.json',
  'css/style.css',
  'js/cetus.js',
  'js/names.js',
  'js/research.js',
  'js/i18n.js',
  'js/relics.js',
  'js/resurgence.js',
  'js/personal.js',
  'js/wishlist.js',
  'js/lich.js',
  'js/arcanes-data.js',
  'js/arcanes.js',
  'js/riven.js',
  'js/riven-tab.js',
  'js/riven-data.js',
  'js/notify.js',
  'js/world-names.js',
  'js/world-parse.js',
  'js/world-data.js',
  'js/world.js',
  'js/baro.js',
  'js/mine.js',
  'js/tasks-names.js',
  'js/tasks-text.js',
  'js/tasks-parse.js',
  'js/tasks.js',
  'js/app.js',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()));
});

// 網路優先（有網路就拿最新版），失敗再用快取，所以更新網站後使用者不會卡在舊版
self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  // /api/ 是即時資料（官方世界狀態代理），不快取也不攔截
  if (req.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put(req, copy));
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match('index.html'))));
});
