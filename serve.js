// 零相依的靜態伺服器：node serve.js [port]  → http://localhost:5173
const http = require('http');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, 'web');
const port = Number(process.argv[2]) || 5173;
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};

// 跟 Netlify 的 web/_redirects 一樣：官方世界狀態沒有 CORS，由這裡轉接
const WORLDSTATE = 'https://api.warframe.com/cdn/worldState.php';

http.createServer((req, res) => {
  const rel = decodeURIComponent(req.url.split('?')[0]);
  if (rel === '/api/worldstate') {
    fetch(WORLDSTATE)
      .then(async (r) => res.writeHead(r.status, { 'Content-Type': 'application/json; charset=utf-8' }).end(await r.text()))
      .catch(() => res.writeHead(502).end('Bad gateway'));
    return;
  }
  const file = path.join(root, rel.endsWith('/') ? rel + 'index.html' : rel);
  if (!file.startsWith(root)) {
    res.writeHead(403).end();
    return;
  }
  fs.readFile(file, (err, buf) => {
    if (err) {
      res.writeHead(404).end('Not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' }).end(buf);
  });
}).listen(port, () => console.log('http://localhost:' + port));
