# Warframe 工具

夜靈時鐘、裂縫入侵、每日每週、遺物、取得方式、巫妖、賦能、紫卡、Baro。網頁與 Windows exe 共用 `web/` 這一份程式。

## 使用

| 方式 | 指令 |
|---|---|
| 直接用 exe | 執行 `dist\Warframe Tools 1.0.0.exe`（免安裝，可複製到別台電腦） |
| 網頁（本機） | `npm run web` → http://localhost:5173 |
| 網頁（上線） | 見下方「部署到 Netlify」；或把 `web/` 資料夾丟到任何靜態空間（GitHub Pages…） |
| 開發時跑 Electron | `npm start` |
| 重新打包 exe | `npm run dist` |

第一次 `npm install` 後若沒有 `node_modules/electron/dist`，再跑一次 `node node_modules/electron/install.js`。

## 部署到 Netlify

兩種方式擇一，網站內容完全一樣。

**A. 連動 GitHub 自動部署（推薦）**：之後每次 push 到 `main` 就會自動更新網站，開 PR 時還會產生預覽網址。

1. 登入 [Netlify](https://app.netlify.com/) → **Add new project** → **Import an existing project** → 選 GitHub，授權後選這個 repo。
2. 設定頁的欄位全部留空即可（Branch 用 `main`），設定會從根目錄的 `netlify.toml` 讀取：發布 `web/`，不執行建置、不跑 `npm install`。
3. 按 **Deploy**。完成後可在 **Project configuration → Change project name** 改網址名稱。

**B. 手動上傳**：在 Netlify 的 **Deploys** 頁面把整個 `web/` 資料夾拖進去。更新網站時再拖一次。

兩種方式 `web/_headers` 的回應標頭設定都會生效。

## 功能

**夜靈時鐘**：用電腦時間計算夜靈平原日夜（夜 50 分、晝 100 分），不需網路；啟動時會跟 api.warframestat.us 核對一次。勾選要預約的時段，選「提前 5 / 10 / 15 / 20 分鐘」，到時會跳通知、響聲、工作列閃爍（exe）。視窗要保持開著（可最小化）。

**裂縫入侵**：目前遊戲裡的虛空裂縫與入侵（exe 與本機版抓官方世界狀態，網頁版用 api.warframestat.us；每 60 秒更新）。裂縫可依遺物等級、一般／鋼韌之道／九重天風暴、任務類型篩選，剩餘時間即時倒數；按「用目前篩選建立提醒」，符合的新裂縫出現時會通知。入侵顯示雙方獎勵與進度，可勾選想等的獎勵（Orokin 反應器、Wraith／Vandal 武器等），出現時通知。網頁要開著才會提醒；同一個裂縫或入侵只提醒一次。

**每日每週**：突擊、執刑官狩獵、鋼韌之道榮譽本週商品、無盡巡迴可選戰甲與靈化武器、深度／時空探研的偏差與風險、午夜電波挑戰、墮落淵獄各層、1999 月曆，各自倒數到換新時間。打開頁籤才抓資料，之後每 5 分鐘一次，有東西到期會提早抓（來源同裂縫入侵：exe 與本機版用官方世界狀態，網頁版用 api.warframestat.us）。

**遺物**：遺物與 Prime 戰甲／武器。選 Prime 戰甲／武器 → 列出各部件與來源遺物（銅 → 銀 → 金，同稀有度機率高的在前，可切換精煉看機率）；點遺物 → 內容物與從哪些任務／賞金掉落。已入庫的標示「入庫中無法獲取」，可只顯示可獲取的。

**取得方式**：原版（非 Prime）戰甲／武器怎麼拿：各部件的掉落地點與機率、氏族道場研究（實驗室與前置研究）、商店價格；赤毒／教條武器標示從巫妖／姐妹身上獲得。

**巫妖**：列出赤毒（Kuva）、教條（Tenet）、勾瘩（Coda）的武器與幻紋。勾選已有 60% 加成的武器、已擁有的幻紋，沒勾的就是下一隻巫妖還要刷的；上方「下一隻用什麼戰甲生？」表格會亮出還缺幻紋的屬性和對應戰甲。可只顯示還沒有的。勾選紀錄存在瀏覽器裡（網頁版與 exe 分開）。

**賦能**：依裝備分類（戰甲、主武器、副武器、近戰、指揮官、增幅器、Zaw、Kitgun）列出全部賦能，顯示滿級效果與取得方式（掉落地點與機率、集團購買），可勾選已擁有、只顯示還沒有的、用名稱或效果搜尋。勾選紀錄存在瀏覽器裡。

**紫卡**：選紫卡類型（或輸入武器名稱自動帶出）、等級與卡上的詞條（2～3 正面、0～1 負面），可填卡上的實際數值，顯示每個詞條在這個組合下的數值範圍、實際數值落在範圍的位置（0% 下限～100% 上限，超出範圍會提示），以及卡上能用拼接器（Update 44.1）拼接的組合、拼接後的詞條與數值（沿用被消耗兩詞條中較高的隨機值）。

**Baro**：虛空商人的到站時間、地點與商品（官方世界狀態，網站版備援 warframestat）。他不在時只顯示下次到站時間。

**我的**（頁籤目前暫時隱藏，拿掉 `web/index.html` 裡 `tabBtnMine` 的 `hidden` 即恢復）：個人資料都在這，存在瀏覽器裡。
- 願望清單（目前暫時隱藏，把 `web/js/wishlist.js` 的 `visible` 改回 `true` 即恢復，已存的資料還在）：在遺物、取得方式、賦能、Baro 按星星加入。Prime 項目可勾已有的部件，只列還缺的，並標出能從哪些遺物拿到、現在有幾個該紀元的裂縫、Varzia 是否在賣；新一輪 Prime Resurgence 賣到願望上的 Prime 時提醒。取得方式頁籤可勾「已擁有」。
- 待辦：每日（UTC 0:00，台灣 8:00）、每週（週一 UTC 0:00）、一次性；勾掉後到重置時間自動變回未完成。
- 我的遺物：記每種遺物幾顆、精煉狀態，依手上的遺物與目前裂縫建議該開哪些。
- 備份：匯出／匯入 JSON（含巫妖、賦能勾選與提醒設定），換裝置或網頁版與 exe 之間搬資料用。

## 資料

- 遺物內容與掉落表：[drops.warframestat.us](https://github.com/WFCD/warframe-drop-data)（DE 官方掉落表的 JSON 版），快取 12 小時。
- 紫卡資料（`web/js/riven-data.js`）由 `python scripts/gen_riven.py` 產生（只需 Python 標準函式庫）：各紫卡類型的詞條、基礎值與名稱前後綴取自官方 PublicExport（ExportUpgrades），武器 → 紫卡類型取自 api.warframestat.us；拼接配方與詞條中文名（以官方 Mod 說明的用字為準）手動維護在腳本裡，依 Warframe Wiki「Riven Mods」。計算公式在 `web/js/riven.js`（傾向已取消，所有武器固定 1.2）。官方調整紫卡數值或新增詞條時重跑一次即可；腳本的測試：`python -m unittest discover -s tests -p "test_*.py"`。
- 繁體中文名稱：戰甲、武器、素材、Prime 部件、星球、任務取自 Warframe 官方 PublicExport 繁中資料（`web/js/names.js`，自動產生，勿手改）；任務類型、賞金、集團、敵人等官方資料沒有的部分手動維護在 `web/js/i18n.js`。沒收錄的名稱顯示英文原文，搜尋可用中文或英文。
- 稀有度不用官方 `rarity` 欄位（它把 25.33% 標成 Uncommon），改用 Intact 機率判斷。
- 「可獲取」＝遺物出現在任務／賞金／鑰匙掉落表。Varzia 限定販售不計入「可獲取」，但遺物頁籤的 Prime Resurgence 按鈕會列出現在 Varzia 賣的遺物（名單手動維護在 `web/js/resurgence.js` 的 `ROUNDS`，官方資料只有遺物包數量）。
- 巫妖武器、幻紋、戰甲屬性對照都手動維護在 `web/js/lich.js`（`SERIES`、`PROGENITOR`）。新巫妖武器在對應系列加一行 `['英文名', 類別]`，中文名稱自動帶入；新戰甲加到 `PROGENITOR` 對應屬性。幻紋譯名取自官方 PublicExport，屬性對照取自 Warframe Wiki。
- 裂縫入侵：官方世界狀態 `api.warframe.com/cdn/worldState.php` 沒有開放跨網域，exe 由主程式代抓，本機 `node serve.js` 內建同網域代理 `/api/worldstate`。Netlify 網站無法代理（官方會擋雲端伺服器的請求），直接用瀏覽器開 `index.html` 也沒有代理，這兩種情況會改用 api.warframestat.us；它停止更新時（裂縫全部過期），畫面會顯示「資料來源暫停更新」。節點、任務類型、陣營、獎勵的代碼對照表（`web/js/world-names.js`）由 `node scripts/gen_world.js` 從 [WFCD warframe-worldstate-data](https://github.com/WFCD/warframe-worldstate-data) 產生，遊戲新增節點時重跑一次即可。
- 每日每週：代碼對照表（`web/js/tasks-names.js`）由 `node scripts/gen_tasks.js` 產生，午夜電波與月曆挑戰是官方繁中；新一季午夜電波或新的探研條件出現時重跑一次。官方沒有匯出的探研條件、月曆增益、突擊詞綴說明是自行翻譯，寫在 `web/js/tasks-text.js`。鋼韌之道榮譽的輪替官方世界狀態沒有，照固定的 8 週順序自己算（`web/js/tasks-parse.js`），遊戲改清單時要手動更新。
- 賦能資料（`web/js/arcanes-data.js`）由 `python scripts/gen_arcanes.py` 產生，只需 Python 標準函式庫：名稱與效果取自官方 PublicExport 繁中／英文，分類與掉落取自 [WFCD warframe-items](https://github.com/WFCD/warframe-items)。DE 推出新賦能時重跑一次即可。掉落地點沿用 `i18n.js` 的翻譯，沒收錄的顯示英文。
