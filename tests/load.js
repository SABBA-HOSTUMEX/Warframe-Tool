/* 測試用：在獨立的 vm context 裡依序執行 web/js 底下的瀏覽器腳本（IIFE 掛在 window 上），回傳那個 window。 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function load(files) {
  const store = {};
  const ctx = {
    console,
    localStorage: {
      getItem: (k) => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: (k) => { delete store[k]; },
    },
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  for (const f of files) {
    const file = path.join(__dirname, '..', 'web', 'js', f);
    vm.runInContext(fs.readFileSync(file, 'utf8'), ctx, { filename: file });
  }
  return ctx;
}

module.exports = { load };
