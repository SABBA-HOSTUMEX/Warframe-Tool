# Warframe 工具

夜靈時鐘 + 遺物查詢。網頁與 Windows exe 共用 `web/` 這一份程式。

## 使用

| 方式 | 指令 |
|---|---|
| 直接用 exe | 執行 `dist\Warframe Tools 1.0.0.exe`（免安裝，可複製到別台電腦） |
| 網頁（本機） | `npm run web` → http://localhost:5173 |
| 網頁（上線） | 把 `web/` 資料夾丟到任何靜態空間（GitHub Pages、Netlify…） |
| 開發時跑 Electron | `npm start` |
| 重新打包 exe | `npm run dist` |

第一次 `npm install` 後若沒有 `node_modules/electron/dist`，再跑一次 `node node_modules/electron/install.js`。

## 功能

**夜靈時鐘**：用電腦時間計算夜靈平原日夜（夜 50 分、晝 100 分），不需網路；啟動時會跟 api.warframestat.us 核對一次。勾選要預約的時段，選「提前 5 / 10 / 15 / 20 分鐘」，到時會跳通知、響聲、工作列閃爍（exe）。視窗要保持開著（可最小化）。

**遺物查詢**：選戰甲 → 列出各部件與來源遺物；或用「部件 / 藍圖」下拉、搜尋框篩選。排序：銅 → 銀 → 金，同稀有度機率高的在前；已入庫的標示「入庫中無法獲取」。

## 資料

- 遺物內容與掉落表：[drops.warframestat.us](https://github.com/WFCD/warframe-drop-data)（DE 官方掉落表的 JSON 版），快取 12 小時。
- 繁體中文名稱：戰甲、武器、素材、Prime 部件、星球、任務取自 Warframe 官方 PublicExport 繁中資料（`web/js/names.js`，自動產生，勿手改）；任務類型、賞金、集團、敵人等官方資料沒有的部分手動維護在 `web/js/i18n.js`。沒收錄的名稱顯示英文原文，搜尋可用中文或英文。
- 稀有度不用官方 `rarity` 欄位（它把 25.33% 標成 Uncommon），改用 Intact 機率判斷。
- 「可獲取」＝遺物出現在任務／賞金／鑰匙掉落表。Varzia 限定販售不計入。
