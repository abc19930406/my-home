# PROJECT_PROGRESS.md
# The Corner Table — 功能清單與工作進度

> 每次開始新任務前，請先完整閱讀本文件、PROJECT_ARCHITECTURE.md 與 PROJECT_ARCHITECTURE_V2.md。

---

## 一、已完成功能

### ✅ 基礎建設
- Astro 主站建立，Tailwind CSS 設定完成
- GitHub Repository：https://github.com/abc19930406/my-home
- Vercel 部署上線：https://my-home-blond-tau.vercel.app
- Supabase 資料庫連接（含 RLS 權限設定）
- 管理員登入系統（/login 頁面，Supabase Auth）
- 管理後台（/admin 頁面，需登入才能進入）
- Vercel Deploy Webhook 正常運作（2026-07-11 安全重構：hook 網址收進後端 `/api/trigger-deploy`，前端不再暴露，詳見下方「安全修復」）
- **架構升級**：Astro output 改為 `server` 模式 + `@astrojs/vercel` 適配器
- **PWA**：manifest.json 設定，可從 Safari 加入主畫面（已移除 Service Worker）
- **全站 Pull to Refresh**：手機下拉重新整理功能，捲到頁面頂部往下拉超過 80px 即觸發 location.reload()，含白色 spinner 視覺回饋，實作於 Layout.astro

### ✅ 首頁
- 深木奶油色系視覺風格（背景 #2C1E14）
- 資料驅動卡片架構（src/data/links.ts 集中管理）
- 三個卡片分區：知識與創作 / 生活記錄 / 工具
- 登入後每張卡片出現編輯按鈕
- 「旅行地圖」卡片點擊後展開子選單（/travel 和 /japan，未來將導向 /trip）
- ⚠️ **重要澄清（2026-07-18）**：`src/data/links.ts` 現在只是**編譯期備援**，不是實際資料來源——`index.astro` 會先查詢 Supabase `cards` 資料表，查到非空結果就完全採用該表資料，`links.ts` 只有在查詢失敗或資料表是空的才會生效。實測確認 `cards` 表目前已有資料且與 `links.ts` 內容存在落差（例如「記帳系統」在 `cards` 表 url 為空、`links.ts` 為 `/ledger`），**修改 `links.ts` 不會反映到正式站，必須直接對 Supabase `cards` 表寫入才會生效**；`admin.astro` 的卡片編輯功能也只支援 `UPDATE`（依標題比對既有列），沒有新增列的介面，新增卡片目前只能手動在 Supabase Dashboard 執行 SQL INSERT。新增「日文學習」卡片（工具分區，連結 https://kotoba-delta.vercel.app）即依此方式完成：`links.ts` 新增對應項目維持兩邊同步、`cards` 表另外手動 INSERT 一列（id=14，使用者本人於 Dashboard 執行）
- 「工具」分區新增「日文學習」卡片（2026-07-18），連結外部獨立部署的日文學習工具 https://kotoba-delta.vercel.app，同視窗開啟，不涉及主站程式碼

### ✅ 現在狀態便條紙（首頁卡片上方）
- 淡黃色便條紙 + 頂部琥珀色紙膠帶 + 微傾斜
- 內容四欄：📖 正在讀的書 / 🎵 正在聽的音樂 / 💬 心情 / 🔨 最近在做的事
- 登入後 /admin 頁面可直接編輯儲存

### ✅ 短文模組（/posts）「日噹」
- 列表頁時間軸、單篇 Markdown 渲染、照片幻燈片
- 權限系統 public / friends / private
- 日夜切換主題、前台管理（新增/編輯/刪除）
- 單篇頁改為 SSR，權限控制在 client side JS
- 右上角登入/登出按鈕

### ✅ 語錄收藏（/quotes）
- 牛皮紙格紋背景、書頁卡片
- 新增語錄按鈕：紙膠帶風格（微傾斜 -3deg）
- 搜尋 + 分類篩選、前台管理
- 右上角登入/登出按鈕

### ✅ Polaroid 底片日記（/polaroid）
- 深木色底片風格 + 上下齒孔
- 同一日期跨年並排（今年最亮、去年次之、兩年前最暗）
- 日期導航、本月縱覽、新增/編輯/刪除
- 右上角登入/登出按鈕

### ✅ 記帳系統（/ledger）
- 私密頁面，未登入導向 /login
- 月份導航、三張指標卡片、橫條圖、明細列表
- 右上角「⚙️ 管理類別」+ 登出按鈕
- **自訂類別管理**：income_categories、expense_categories 動態管理
- **橫條圖點擊顯示明細**：所有分類都可點擊查看該月明細
- **日幣記帳功能**：即時匯率（後端 API /api/exchange-rate）、日幣換算

### ✅ 日本收藏（/japan）— 完整上線（舊頁面，將被 /trip 取代）
- 晨霧富士淡藍灰風格（#E8EEF5 + 格紋）
- 兩層分類系統（主分類 + 子分類）
- 收藏品搜尋框（即時過濾 name + note）
- 探索日本搜尋功能（SerpApi）
- **願望清單功能**：三種登入方式、白名單機制、管理者/朋友功能
- **「❤️ 我想買」雙層篩選**：點選後動態出現子分類篩選列
- **數量選擇功能**（完整上線）：
  - 已勾選商品旁顯示「－ N ＋」數量調整器
  - 管理者數量存於 japan_items.owner_quantity
  - 朋友數量存於 wishlist_items.quantity（需 UPDATE RLS policy）
  - 「❤️ N 人想買」彈出視窗顯示每人數量 + 合計
- **篩選列置頂**：搜尋框 + 分類篩選列 + 管理按鈕整區 sticky 吸頂，手機與網頁皆適用
- **朋友清單新增「所有人」模式**（管理員限定）：下拉選單可選「所有人」，顯示所有人標記的願望商品，點擊「❤️ N 人想買」跳出 Modal 列出每人 display_name 與數量
- **修正卡片點擊跳動**：點擊愛心/數量按鈕改為局部 DOM 更新（updateCardFooter），不再重建整個卡片網格
- **Modal 滾動鎖定**：所有 Modal 開啟時加上 modal-open class 鎖定背景捲動，關閉後移除
- 右上角登入/登出按鈕
- ⚠️ 此頁面已搬移核心元件至 `JapanCollection.astro`，整合進 /trip，舊頁面 /japan 是否下線待 /trip 全面穩定後評估

### ✅ 旅行地圖（/travel）— 完整上線（舊頁面，將被 /trip 取代）
- 日系清新白底暖木色系視覺風格（#FDFCF8）
- 行程切換列 + 編輯行程功能
- 景點類型自訂管理（兩層：主類型 + 子類型）
- 雙層篩選列 + 景點搜尋框
- Google Maps 動態載入（Places API New）
- 搜尋功能：即時聯想 + 按鈕搜尋（限制在地圖視野內）
- 點擊景點 Marker 顯示 InfoWindow
- 景點備註網址自動轉為超連結
- **每日行程功能**（完整上線）：
  - 「🗺 地圖模式」/「📅 行程模式」切換
  - 天數管理：新增/刪除/上下排序
  - 從想去清單選擇景點（含搜尋框）
  - 景點排序、刪除、點擊顯示詳情
  - 地圖連動：數字 Marker + 藍色虛線
  - 行程切換自動更新天數列表
- **連鎖店顯示/隱藏功能**：
  - spot_types、spot_subtypes 新增 is_chain_store boolean
  - 任一為 true 即視為連鎖店
  - 地圖標記縮小（scale 0.65）+ 變淡（opacity 0.6）
  - 篩選列「顯示連鎖店」開關，預設關閉，僅影響地圖顯示，不影響選點邏輯
  - fitBounds 與 Marker 渲染已拆分，切換開關不會重置地圖視野
- Supabase：trips、spots、spot_types、spot_subtypes、trip_days、day_spots
- 右上角登入/登出按鈕
- ⚠️ 此頁面已搬移核心元件至 `TripPlanner.astro`，整合進 /trip，舊頁面 /travel 是否下線待 /trip 全面穩定後評估

---

### ✅ /trip 整合頁面（階段 1-9 全部完成，Heisenbug 案已於 2026-07-16 結案，V2 九階段全綠）

將 `/travel` 與 `/japan` 整合為單一頁面 `/trip`，含 Desktop/Mobile 雙版面、AI 助手分頁（唯讀版 ✅ 已上線，V2 階段 7；寫入工具規劃中，階段 8）、協作者權限系統（✅ 已全數落實，V2 階段 4）。詳細架構規劃見 **PROJECT_ARCHITECTURE_V2.md**。

#### 已完成項目

- **頁面骨架**（trip.astro）：
  - Desktop / Mobile 雙版面（依裝置寬度切換完全不同版面模板）
  - 三分頁切換：行程 / 收藏 / AI（AI 分頁唯讀版已上線，見「V2 階段 7」）
  - 管理員判斷（admin-home-link 僅管理員顯示）
  - 返回首頁按鈕：Desktop 左上角、Mobile 選單展開列表最上方
  - Mobile 選單展開機制：改用 `position: fixed`（原 `absolute` 會被截斷）

- **元件搬移**：
  - `TripPlanner.astro`：從 travel.astro 搬移地圖/行程模式核心邏輯，移除 Layout 與獨立 header 登入區（後補回登入按鈕）
  - `JapanCollection.astro`：從 japan.astro 搬移收藏品瀏覽/願望清單核心邏輯，保留 top-right-auth-container
  - `window.currentTripId` 全域暴露機制：`selectTrip()` 設定 + `dispatchEvent('trip-changed')` 廣播，供收藏分頁未來依行程篩選使用

- **Supabase 單一入口架構**（重大重構，已完成並驗證）：
  - **問題背景**：原本 trip.astro / TripPlanner.astro / JapanCollection.astro 三個檔案各自呼叫 `createClient`、`waitForSupabase`、`getSession`，導致：
    - `GoTrueClient Multiple instances detected` 警告
    - OAuth 登入時觸發 `@supabase/xxx-js@版本號/+esm` 大量 404（子模組重複動態載入）
    - `Session as retrieved from URL was issued in the future` 警告
  - **解法**：重構為單一入口模式
    - `trip.astro` 是唯一執行 `createClient` + `getSession` + `onAuthStateChange` 的地方
    - Client 存於 `window.sharedSupabase`（單例）
    - 透過 `auth-state-changed` CustomEvent 廣播狀態給 TripPlanner / JapanCollection
    - 子元件改用 `waitForSharedSupabase()` 輪詢取得 client，不再自己 createClient 或 getSession
  - 已驗證：Console 不再出現 multiple instances 警告，OAuth 流程 404 消失

- **Race Condition（事件競態）修正**：
  - **問題**：TripPlanner.astro 的 `auth-state-changed` 監聽器原本綁定在 `await googleMapsPromise`（地圖腳本載入，需 300-800ms）之後；而 trip.astro 的 `getSession()` 通常 50ms 內完成並廣播。子元件常常綁定監聽時已經錯過廣播，導致登入按鈕在未登入狀態下也不會顯示（卡在 HTML 預設的 `display: none`）
  - **解法**：
    - 事件監聽提前到 `<script>` 最開頭（在任何 await 之前）
    - 新增 `window.__latestAuthState` 全域快照機制，trip.astro 每次廣播事件時同步寫入快照
    - 子元件綁定監聽後立即檢查快照，若已錯過廣播則補跑一次 `updateAuthUI()`
  - 已驗證：未登入狀態下，行程/收藏分頁的登入按鈕初次載入皆正確顯示

- **CDN 版本鎖定**：
  - Layout.astro 的 Supabase CDN import 原本未鎖定版本號（`@supabase/supabase-js/+esm`），先改為鎖定主版號 `@2`，避免 jsdelivr 抓取最新版造成子模組路徑解析不穩定
  - 2026-07-11 進一步凍結為確切版號 `@supabase/supabase-js@2.110.2/+esm`（Heisenbug 診斷後決策，消除「SDK 版本自行變動」變數，詳見下方進行中問題）

- **權限漏洞修正**：
  - TripPlanner.astro 的 `updateAuthUI` 原本只要有 session 就無條件設 `isAdminUser = true`，未比對 email，導致任何登入者都取得管理員權限
  - 已修正為嚴格比對：`currentSession.user.email === adminEmail`

- **朋友帳號三層權限顯示修復**（2026-06-22，commit `7973fc3`）：
  - **問題**：已在 `allowed_users` 白名單中的朋友帳號，登入後收藏分頁正確顯示已登入樣式，但行程分頁顯示與未登入完全相同的訪客樣式。初期誤判為「登入失敗」，實際上是登入成功但 UI 未正確切換
  - **根因**：`TripPlanner.astro` 的 `updateAuthUI` 只有「管理員 / 非管理員」二元判斷，沒有「已登入但非管理員的白名單朋友」這個第三種狀態。所有非管理員一律被丟進 `else` 分支，強制顯示成訪客樣式。`JapanCollection.astro` 原本就有正確的三層判斷，是搬移過程中兩者實作出現分歧
  - **修復內容**：
    - `updateAuthUI` 改為 `async function`，新增三層分支：管理員 / 白名單朋友（查 `allowed_users` 表）/ 訪客
    - 引入 `authUIUpdateSeq` 遞增序號防競態：每次呼叫遞增，`await` 後檢查序號，確保只有最後一次呼叫有權更新 DOM，避免非同步查詢結果互相覆蓋
    - `catch` 區塊加入 `console.warn('⚠️ allowed_users 查詢失敗或使用者不在白名單：', err)`，讓失敗有明確的 Console 線索
    - `JapanCollection.astro` 不動（原本邏輯正確）
  - **驗證結果**：朋友帳號登入後，行程/收藏分頁皆正確顯示「登出」按鈕 ✅；管理員登入行為不受影響 ✅；靜置後 `allowed_users` 查詢不再持續增長 ✅

- **衝突熱點稽核**（2026-06-22，commit `2317d2d`）：
  - **稽核範圍**：針對 trip.astro、TripPlanner.astro、JapanCollection.astro 三檔案，逐項檢查四個已知高風險模式，純稽核不修改程式碼
  - **稽核結果**：
    | 項目 | 結果 |
    |------|------|
    | CSS/ID 前綴隔離 | ⚠️ 有違規（詳見下方，已決議延後至階段 9） |
    | Modal 開關邏輯 | ⚠️ 有違規（已修復，見下方） |
    | Supabase 單一入口使用規範 | ✅ 無違規 |
    | z-index / stacking context | ⚠️ 有違規（已修復，見下方） |
  - **CSS/ID 前綴隔離違規內容（決議延後至階段 9 程式碼清理，暫不處理）**：
    - `TripPlanner.astro`（第 550、577、590、600 行）與 `JapanCollection.astro`（第 466 行）皆使用全域 `document.querySelectorAll('.admin-only')`，兩元件互相覆寫同一批元素（判斷為等冪操作，目前無實際功能危害，暫緩處理）
    - `TripPlanner.astro` 內 Modal ID 未加 `travel-` 前綴（`wishlist-modal`、`spot-detail-modal`、`trip-modal`、`spot-modal`、`type-management-modal`）
    - `JapanCollection.astro` 內 Modal ID 未加 `japan-` 前綴（`item-modal`、`collect-modal`、`auth-modal`、`wishlist-names-modal`）
    - `auth-modal` 被 trip.astro、TripPlanner、JapanCollection 三方共用選取，未依元件隔離（暫判斷為刻意共用登入 Modal，非誤用）
    - 延後原因：命名規則變更牽涉範圍大（HTML + JS 同步改），出錯風險高，適合與階段 9 整體 Modal/CSS 命名規則整併一次處理
  - **Modal 開關邏輯違規內容（已修復）**：
    - `JapanCollection.astro`（約第 1547 行）背景點擊關閉邏輯原本漏掉 `auth-modal`、`wishlist-names-modal` 兩個 Modal 的關閉處理
    - `TripPlanner.astro`（約第 3198 行）ESC 鍵全域監聽原本漏掉 `wishlist-modal`、`spot-detail-modal` 兩個 Modal 的關閉呼叫
    - **修復內容**：`JapanCollection.astro` 統一用 `.modal-overlay` class 加 ID 判斷處理四個 Modal 的背景點擊關閉；`TripPlanner.astro` 新增 `closeWishlistModal()`、`closeSpotDetailModal()` 兩個函式，ESC 監聽補齊呼叫全部六個關閉函式
    - **驗證狀態**：程式碼經肉眼核對邏輯正確、與既有寫法風格一致，已部署；⚠️ 尚未取得使用者手動測試 ESC / 背景點擊關閉的明確結果（測試過程中發現下方新問題，原定驗證被中斷）
  - **z-index / stacking context 違規內容（已修復）**：
    - 三檔案中完全未發現任何 `isolation: isolate` 或明確 `z-index` 設定，地圖容器缺乏 stacking context 隔離，屬於與歷史 bug（地圖 z-index 蓋住 Modal）相同的風險模式
    - **修復內容**：`TripPlanner.astro` `<style>` 區塊 `.map-wrapper` 補上 `isolation: isolate; position: relative; z-index: 0;`
    - **驗證狀態**：已部署，尚未有已知的 z-index 衝突案例回報

#### ✅ Heisenbug 案結案：OAuth 登入後 UI 間歇性未切換（2026-06-22 發現；2026-07-11 完成第一輪時序診斷；2026-07-16 結案）

- **症狀描述修正（2026-07-11 對照實驗結論）**：原「DevTools 關閉時必失敗、開啟時正常」的描述**不成立**——同一流程在 DevTools 關/開兩種環境各取得一份完整時序 log，兩組登入皆成功、時序逐筆等價。DevTools 開關與 bug 無因果關係，此為**間歇性時序問題**，兩種環境皆可能發生；該輪實驗 bug 未重現
- **已依時序證據排除的假設**：
  - 嫌犯一（trip.astro callback 內 `replaceState` 提前清除 OAuth hash）：不成立，該行**從未執行過**——hash 由 Supabase SDK 自行清除，這段清 hash 程式碼實為死碼，列入階段 9 清理
  - 嫌犯二（手動 INITIAL_SESSION(null) 覆寫 SIGNED_IN）：不成立，所有廣播皆攜帶有效 session，無任何 null 事後覆寫
  - trip.astro 的 auth 管線（getSession / onAuthStateChange / 事件廣播 / `__latestAuthState` 快照）整段經兩組 log 驗證健康；先前「真的未登入」的判斷需重新檢視——至少已證明 session 取得與廣播層面可靠
- **失敗取證 SOP（若未來重新插入診斷碼，比照此流程）**：日常使用中任何一次登入後顯示異常，**不關閉、不重整該分頁**，開 Console 執行 `copy(sessionStorage.__auth_debug_log)` 貼出剪貼簿內容，並截圖 Console（確認有無「🔑 朋友已登入」或 ⚠️ 警告）
- **診斷設施（已移除）**：trip.astro 原插入 `[DEBUG-HEISENBUG]` 標記的 sessionStorage 時序記錄碼（commit `5724f31` 新增，寫入 `sessionStorage.__auth_debug_log`，刻意不用 console 以免改變時序），已於 2026-07-16 案件結案時整批移除（`logAuth` 函式與所有呼叫點），`onAuthStateChange` 事件流程與移除前逐行等價，未改動任何登入邏輯
- **新觀察（留待未來若重啟排查時一併評估，非本次結案範圍）**：每次視窗焦點切換，Supabase 會重發 `SIGNED_IN`，TripPlanner 的 `updateAuthUI` 隨之重查一次 `allowed_users`。功能無害，但查詢次數隨使用時間持續累積，可評估白名單查詢結果快取
- **環境凍結（2026-07-11）**：瀏覽器端 Supabase CDN 由浮動 `@2` 鎖定為確切版號 `@2.110.2`——jsdelivr 對 `@2` 會自動升 minor/patch，「SDK 版本自行變動」是 6/22 故障、7/11 無法重現的最可能解釋
- **2026-07-16 結案結論**：
  - **根因未定案**——兩嫌犯（trip.astro callback 內提前清 hash、手動 INITIAL_SESSION(null) 覆寫 SIGNED_IN）已由 2026-07-11 時序 log 排除，但未找到真正觸發條件
  - **可疑溫床已根除**——CDN 浮動版本（最可能的成因）已於 2026-07-11 鎖定確切版號，並於 V2 階段 9 核心任務（2026-07-13～07-15）進一步從 CDN 動態注入改為 npm 打包，結構性消除「SDK 版本自行變動」這個變數
  - **兩輪浸泡期均未再現**——鎖版後（2026-07-11～07-13）與 npm 遷移後（2026-07-15 起）皆持續正常使用未再出現症狀
  - **結案方式**：以「可疑溫床已移除 + 長時間未重現」作為結案依據，非「找到真正根因並修復」；診斷碼已移除，若未來再現，需重新插入 `logAuth`/`[DEBUG-HEISENBUG]` 診斷碼取證，比照上述 SOP 處理
- **狀態**：✅ 結案（非「排除嫌疑後定案根因」，而是「風險因子已除、長期未重現」的務實結案）

#### Bug 修正記錄（供後續排查參考，技術細節見下方「重要注意事項」）

- Modal 點擊後立即消失/卡住：根因為 `japan.css` 與 `travel.css` 的 `.modal-overlay` class 衝突，已拆分為 `.japan-modal-overlay` / `.travel-modal-overlay`
- 行程分頁地圖 z-index 蓋住其他 Modal：用 `.map-wrapper { isolation: isolate }` 隔離 Google Maps 的 stacking context
- 管理景點類型 Modal 內按鈕被截斷：`.modal-box form { overflow: hidden }` 改為 `overflow: visible`，並修正誤用的不存在 CSS 變數
- TypeScript 語法殘留導致 esbuild 編譯失敗：Astro `<script>`（非 frontmatter）不支援 TS 語法，已全面清除型別標註與 `as` 斷言（重災區為 JapanCollection.astro，50+ 處）
- 重複初始化導致狀態混亂：已重構為 Supabase 單一入口架構（見上方）

#### 排查過程中確認的非根因項目（備查，避免未來重複走冤枉路）

| 假設 | 排除依據 |
|------|---------|
| CDN `@supabase/...+esm` 404 造成登入失敗 | `window.sharedSupabase` 與 `window.__latestAuthState` 在 Console 確認均正常，session 資料完整 |
| `modulepreload` 標籤被解析成本站相對路徑 | 搜尋 `modulepreload` 無任何結果，Vite plugin 運作正常 |
| Safari 無痕模式 localStorage 限制 | 換 Chrome 一般視窗後問題依然存在，排除此因素 |
| `allowed_users` 查詢失敗（白名單比對問題） | Network 分頁確認查詢回傳 200，白名單比對正常 |

#### 最近一次驗證狀態（2026-06-22）

- ✅ Console 無 SyntaxError、無 @supabase 404
- ✅ 未登入狀態下，行程/收藏分頁登入按鈕正常顯示
- ✅ Google 登入完整流程，OAuth 後停留 /trip 且正確顯示已登入
- ✅ 登入後行程/收藏分頁多次切換狀態穩定
- ✅ 登出再登入循環測試正常
- ✅ 管理員帳號：行程/收藏分頁皆正確顯示管理員介面
- ✅ 朋友帳號（allowed_users 白名單）：行程/收藏分頁皆正確顯示已登入樣式（登出按鈕），不顯示 admin-only 元素
- **但書（2026-07-11 更新，2026-07-16 結案）**：2026-07-11 對照實驗已確認 DevTools 開關與登入行為無因果，上述結果可視為一般情境的有效參考；「OAuth 登入後 UI 間歇性未切換」問題已於 2026-07-16 結案（見上方「Heisenbug 案結案」），結案基礎為「可疑溫床已除、長期未重現」而非「定案根因」，階段 2.5 依此結案標記為已完成

### ✅ 安全修復：Deploy Hook 後端化（2026-07-11，隱私修復任務 A，已結案）

- **問題**：`PUBLIC_VERCEL_DEPLOY_HOOK` 以 `define:vars` 暴露於 7 個頁面前端原始碼（index/Welcome、admin、posts、quotes、japan、travel、/trip 的 TripPlanner + JapanCollection），任何人取得網址可無限觸發部署。舊 hook 網址視為已洩漏
- **修復**：新增 `/api/trigger-deploy`（後端驗證 access token + `ADMIN_EMAIL` 比對後代呼叫 `VERCEL_DEPLOY_HOOK`），13 個前端呼叫點全數改為帶 Bearer token 呼叫此 API，移除所有 `PUBLIC_VERCEL_DEPLOY_HOOK` 引用與 `window.__WEBHOOK_URL__` 橋接。/trip 子元件 token 取自 `__latestAuthState` 快照（唯讀，不違反單一入口規則）
- **驗證**：build 產物已確認無任何 hook 網址/相關變數殘留
- **收尾完成（2026-07-11，使用者於 Vercel 後台操作並驗證）**：新 hook `backend-trigger` 建立、`VERCEL_DEPLOY_HOOK` 與 `ADMIN_EMAIL` 環境變數設定完成；管理員實測 /admin 儲存可觸發新部署 ✅；舊 Deploy Hook 已刪除（洩漏網址永久失效）、`PUBLIC_VERCEL_DEPLOY_HOOK` 變數已刪除；刪除後再次實測觸發部署正常 ✅
- **驗收紀錄**：無 token / 偽造 token 呼叫 `/api/trigger-deploy` 均回 401；Astro 內建 CSRF 防護（checkOrigin）額外阻擋非同源 POST（403）

### ✅ 安全修復：短文（posts）visibility 保護（2026-07-11，隱私修復任務 B，已結案）

- **問題**（見 SECURITY_AUDIT.md 盤點）：兩層問題疊加——(1) `posts` 的 RLS SELECT 政策 `Anyone can read post metadata`（`qual: true`）對匿名者完全開放，與 visibility 無關；(2) `posts/[id].astro` 的 SSR 查詢完全不過濾權限（註解原文：「只抓資料不檢查權限，交給前端處理」），只用前端 `display: none` 隱藏私人/朋友文章，資料早已寫進 HTTP 回應，檢視原始碼即可讀取
- **修復（架構細節見 PROJECT_ARCHITECTURE.md「短文（posts）visibility 權限架構」）**：
  - RLS：新增 `is_admin()`、`is_friend()` 兩個 `SECURITY DEFINER` 輔助函式，`posts` 的 SELECT 改為 `visibility='public' OR is_admin() OR (visibility='friends' AND is_friend())`，INSERT/UPDATE/DELETE 一律僅 `is_admin()`
  - 頁面：`posts/[id].astro` 移除「渲染全文 + display:none + 前端檢查」機制；SSR 抓不到（無權限或不存在，刻意不區分）一律渲染無內容外殼，登入後由前端以使用者 session 重新查詢，RLS 自動判權，動態渲染時 Markdown 轉換改用 CDN `marked@18.0.3`（鎖定確切版本）
  - `posts/index.astro` 不需改動（client-side `fetchPrivatePosts()` 原邏輯已相容 RLS 過濾）；過程中發現並順手修復一個既有 bug：發布/編輯成功後儲存按鈕永久卡在 disabled，導致第二次之後的送出完全沒反應（`resetForm()` 補上解除 disabled）
- **驗證結果（2026-07-11，使用者實測）**：
  - 無痕視窗開私人文章網址 → 顯示「需要登入」外殼，檢視原始碼搜尋不到文章內容 ✅
  - 無痕視窗開 `/posts` 列表 → 只看到 public 文章，原始碼搜尋不到非公開文章 ✅
  - 管理員登入 → 三種 visibility 皆可讀寫 ✅
  - 臨時建立朋友測試帳號（`allowed_users` 白名單）→ 看得到 public+friends、看不到 private ✅；嘗試編輯/刪除文章，Table Editor 直接確認資料庫未變動，RLS 正確擋下寫入 ✅（前端當下誤顯示「已更新/已刪除」，重新整理即恢復，是既有 UI 提示不準確問題，非安全漏洞，見下方待辦）
- ~~已知非安全性問題（待後續清理）：`posts/index.astro` 的編輯/刪除只檢查 `error` 是否為空，未檢查實際受影響筆數，非管理員操作被 RLS 擋下時前端仍誤報成功~~ **✅ 2026-07-11 收尾清理任務已修復**：update/insert/delete 三處呼叫比照 C3、任務 H 的做法補上 `.select()` 受影響筆數檢查，0 筆時提示「沒有權限或資料不存在」

### ✅ 安全修復：記帳（transactions）與白名單（allowed_users）鎖定管理員專用（2026-07-11，任務 D 稽核發現，已結案）

- **背景**：SECURITY_AUDIT.md 盤點列為 CRITICAL（transactions）與 HIGH（allowed_users）——兩張表的寫入政策只檢查 `auth.role() = 'authenticated'`，任何登入帳號（含 `allowed_users` 白名單的朋友/家人）皆可完整讀寫全部財務資料、讀寫整份白名單；`ledger.astro` 頁面本身也完全沒有管理員檢查，任何登入帳號手動打開 `/ledger` 即可直接操作
- **前提決策（供未來查閱）**：執行前與使用者確認記帳系統**無家人/朋友共用需求**，純管理員個人專用，因此設計為「僅 `is_admin()`」而非以 `user_id` 區分擁有權。若未來要開放家人共用記帳，此設計需重新評估（架構細節見 PROJECT_ARCHITECTURE.md「記帳與白名單權限架構」）
- **修復**：
  - RLS：重用任務 B 已建立的 `public.is_admin()`；`transactions` 的 SELECT/INSERT/UPDATE/DELETE 一律僅 `is_admin()`；`allowed_users` 的 SELECT 改為 `is_admin() OR (auth.jwt()->>'email' ilike email)`（管理員全讀，非管理員只讀自己那一列），INSERT/UPDATE/DELETE 一律僅 `is_admin()`
  - 頁面：`ledger.astro` 比照 `JapanCollection.astro` 的 `isAdminUser` 判斷模式，新增 `session.user.email !== adminEmail` 比對，非管理員（含白名單帳號）一律導回首頁並提示「僅管理員可使用記帳系統」
- **驗證結果（2026-07-11，使用者實測）**：
  - 白名單朋友測試帳號登入 → `/ledger` 被導回首頁 ✅
  - 朋友帳號 session 直接繞過頁面、對資料庫查 `transactions` → 回傳 0 筆、無錯誤，資料庫層確認擋住 ✅
  - 管理員帳號 → `/ledger` 正常讀寫 ✅
  - 朋友帳號的 `/trip`、`/japan` 既有白名單相關功能（願望清單等）不受影響 ✅
  - `allowed_users` 前台無管理 UI（依 PROJECT_ARCHITECTURE.md 是透過 Supabase Dashboard 手動管理），無對應前端可測，以 RLS 政策本身作為驗收依據
- **過程中發現、記錄但未處理的異常（不在本次任務範圍）**：驗證過程中一度出現「明確用朋友測試帳號（`abc19930406test@gmail.com`）登入 `/trip`，畫面卻顯示『管理員已登入，啟用前台管理介面』，但實際新增景點/行程失敗」的狀況；改用全新無痕視窗、關閉其他分頁後重測未再重現。判斷可能與「進行中問題：OAuth 登入後 UI 間歇性未切換」Heisenbug 同一根因家族（畫面顯示的登入身分與實際權限判斷不一致），方向相反（這次是誤判成管理員，而非誤判成訪客）。尚未診斷根因，不確定是否為同一問題，留待下次處理 Heisenbug 時一併納入排查線索

### ✅ 安全修復：日本收藏（japan_items / japan_categories）寫入鎖定管理員專用（2026-07-11，任務 D 稽核發現接續任務 G，已結案）

- **背景**：SECURITY_AUDIT.md 盤點列為 HIGH——兩張表的 SELECT 為刻意保留的公開展示設計（收藏頁本質上任何人瀏覽合理），本次**不動**；問題在寫入：INSERT/UPDATE/DELETE 政策只檢查 `auth.role() = 'authenticated'`，任何登入帳號（含白名單朋友/家人）皆可完整新增/修改/刪除全部收藏品項與分類
- **🔍 執行前稽核發現（本次任務的重要副產品，具獨立參考價值）**：動工前依任務要求逐一比對兩張表所有 `.insert()/.update()/.delete()` 呼叫點，是否都有 `isAdminUser` 判斷守護，結果「前端所有寫入功能都掛 isAdminUser 判斷」這個原始假設**不成立**：
  - `japan_categories`（4 個寫入點）：刪除主分類、刪除子分類、新增子分類 3 個——因為事件監聽器只在 `if (isAdminUser) { renderManageCategoryRows(); }` 分支內才會被綁定，等同被守住；**新增主分類**（`#btn-add-main-cat`）1 個——監聽器在 script 頂層無條件綁定，handler 內無任何 `isAdminUser` 檢查，純靠 CSS `admin-only { display:none }` 隱藏按鈕
  - `japan_items`（5 個寫入點）：僅「管理員調整數量」1 個有明確 inline `if (role === 'admin' && isAdminUser)` 檢查；其餘 4 個（新增/編輯品項表單送出、切換擁有者願望清單、刪除品項）皆透過掛在整個卡片容器（`itemsGrid`）上的**委派事件監聽器**處理，該監聽器無條件綁定，對應的 `if (btnEdit)/if (btnDelete)/if (btnWishlistAdmin)` 分支內完全沒有 `isAdminUser` 檢查
  - 關鍵技術細節：裝著編輯/刪除按鈕的 `.card-admin-actions` 容器**在每張卡片都會被渲染**（只是 inline style 依 `isAdminUser` 決定 `display: flex` 或 `none`），DOM 元素與事件監聽器對任何訪客（含完全未登入者）都實際存在，只是視覺隱藏。理論上任何人在瀏覽器 Console 對隱藏元素呼叫 `.click()`（不需先讓它可見）即可觸發寫入請求，此前資料庫端毫無防備
  - **教訓（已寫入 PROJECT_ARCHITECTURE.md 對應章節，供未來開發參照）**：「前端隱藏」（CSS `display:none`／`admin-only` class）與「資料庫規則」（RLS）是兩件完全獨立的事，看得到按鈕被藏起來不代表寫入請求真的被擋住。**新增任何寫入功能時，一律先確認 RLS 是否已限制，不要只靠前端判斷或按鈕隱藏當作安全邊界**
  - 此發現已回報使用者並取得明確同意後才繼續執行 RLS 修復；發現本身不影響 RLS 該怎麼設計（前端功能的設計意圖仍然是僅供管理員使用，只是實作有缺陷，缺陷本身正是需要 RLS 補上的理由）
- **修復**：RLS 重用任務 B 已建立的 `public.is_admin()`；`japan_items`、`japan_categories` 的 SELECT 政策維持不動，INSERT/UPDATE/DELETE 一律改為僅 `is_admin()`
- **驗證結果（2026-07-11，使用者實測）**：
  - 未登入訪客瀏覽 `/japan`、`/trip` 收藏分頁 → 正常瀏覽/搜尋/篩選，SELECT 不受影響 ✅
  - 管理員於 `/trip` 新增/編輯/刪除收藏品、管理分類 → 正常 ✅
  - 朋友帳號 session 直接繞過頁面呼叫 API：新增分類 → `403 Forbidden`（明確拒絕）✅；刪除品項 → 網頁回應 `success:true/204`，但 Table Editor 確認資料庫該筆資料**實際未被刪除**，確認是 RLS 靜默擋下（PostgREST 對 RLS 擋下的 DELETE 仍回傳成功狀態，不能只看回應，需查資料庫本身）✅
  - 朋友帳號既有的願望清單勾選、數量調整功能 → 不受影響，行為與修改前一致 ✅
- **過程中發現、記錄但未處理的異常（不在本次任務範圍，`/japan` 為凍結頁面不得修改）**：驗證時發現管理員在**舊版 `/japan` 頁面**（非 `/trip`）新增收藏品項時會完全卡住無反應、Console 無任何錯誤訊息、隨後整頁失去回應；同一管理員帳號在 `/trip` 操作完全正常。判斷與本次 RLS 修改無關（RLS 只認登入者身分，不分請求來自哪個頁面；且 `/trip` 用同一帳號寫入正常，證明 `is_admin()` 判斷本身沒問題），較可能是 `japan.astro` 獨立管理 Supabase session 的既有問題（架構與 `/trip` 單一入口不同）。因 `/japan` 屬凍結頁面，依規則不修改，僅記錄；`/trip` 才是實際使用中的頁面，不影響本次任務驗收
- 隱私修復任務 C（短文照片/媒體）已拆分為短文媒體改版任務 C1、C2、C3 執行完成，詳見下方對應章節

### ✅ 安全修復：短文照片改用私有 bucket + 簽名網址（2026-07-11，短文媒體改版任務 C1，已結案）

- **背景**：短文照片原存於 PUBLIC bucket `post_images`，網址一旦產生就永久公開，跟文章 visibility 完全脫鉤——即使文章設為 private，照片本身還是任何人都能直接連進去看
- **盤點結果**：`posts` 表僅 1 篇文章（id=7「躁鬱」，private）有照片；`post_images` bucket 實際有 11 個檔案，但只有 1 個真正被文章引用，其餘 10 個是孤兒檔案（無任何文章指向）
- **修復**：
  - 新增私有 bucket `post_media`，路徑規則 `{post_id}/{檔名}`；RLS 政策（重用 `is_admin()`/`is_friend()`）：SELECT 條件與 posts 表本身一致（public / 管理員 / friends 且在白名單），管理員另有無條件讀取整個 bucket 的例外（因應新增文章時照片先存 `pending/` 暫存資料夾、文章尚未存檔仍需預覽的情境）；INSERT/UPDATE/DELETE 一律僅 `is_admin()`
  - `posts.image_url`/`image_urls` 欄位語意改變：現在存**路徑**，不是網址（簽名網址 1 小時過期，不能落地存資料庫）；頁面渲染時才動態呼叫 `createSignedUrl` 換成當下有效網址
  - 唯一被引用的那個檔案手動搬遷至 `post_media/7/`，`posts` 表對應欄位更新前已請使用者匯出備份、確認試算清單
  - 新增文章的上傳流程改為：`pending/{隨機檔名}` 暫存 → 文章存檔拿到 `id` → `move()` 搬進 `{id}/` → 二次 `UPDATE` 寫回正式路徑；編輯既有文章則直接上傳至已知的 `{id}/`，不經過 `pending/`
- **驗證結果（2026-07-11，使用者實測）**：
  - 未登入訪客直接訪問 private 文章網址 → 完全看不到任何照片痕跡，原始碼無 storage 網址 ✅
  - 簽名網址過期測試：存下 `/posts/7` 的照片網址，超過 1 小時後重開 → 確認失效 ✅
  - 管理員/朋友帳號依權限各自看得到該看的照片 ✅
  - 管理員發新文章上傳照片 → 正常進 `post_media`、路徑正確、顯示正常（過程中出現一次性、無法重現的失敗，使用者判斷是「照片還沒上傳完成就按發布」，屬既有上傳流程沒有防呆的既知風險，非本次改動導致，記錄於下方待辦）
- **待辦（非本次任務範圍，僅記錄）**：上傳表單沒有「上傳中禁止送出」的防呆機制，太快按發布可能導致該次照片遺失（沿用既有設計缺口，新舊系統皆有此風險）；`post_images` 舊 bucket 內 11 個檔案原樣保留未刪，日後由使用者自行於 Dashboard 清理

### ✅ 短文照片呈現改版：瀑布流 + 燈箱（2026-07-11，短文媒體改版任務 C2，已結案）

- **背景**：C1 完成後，原本的簡易輪播呈現方式維持不變；此任務只改呈現，不動保護機制
- **修復**：
  - `posts/[id].astro`：多張照片改為 CSS columns 瀑布流（桌面 3 欄、手機 2 欄），照片保持原始比例（`width`/`height` HTML 屬性提供載入前佔位，避免跳版，載入後仍依實際比例顯示，不裁切）；點擊任一張開啟燈箱（全螢幕深色遮罩、置中大圖、左右箭頭、張數指示、右上關閉鈕、手機支援手指滑動切換）
  - 燈箱三種關閉路徑（關閉鈕、點遮罩空白處、ESC 鍵）皆清除 `body.modal-open`；相關 class/id 皆加 `post-` 前綴
  - `posts/index.astro`：列表卡片新增封面縮圖（取第一張照片）+ 右下角張數徽章（如「6 張」），單張不顯示徽章
  - 視覺沿用這兩頁既有的圓角卡片、陰影語彙，未引入新視覺語言；純 CSS + 原生 JS，無第三方套件
- **驗證結果（2026-07-11，使用者實測）**：多圖瀑布流排列、點圖放大、左右切換、三種關閉方式皆正常且捲動不卡住 ✅；單圖與無圖文章版面正常 ✅；手機 2 欄瀑布流 + 滑動切換正常 ✅；未登入看 public、朋友看 friends 呈現皆正常 ✅
- **過程中發現並修復的問題（本次任務範圍內的迴歸，已修正非僅記錄）**：
  - 列表頁一度出現同一篇文章重複顯示 3 次——根因是 `fetchPrivatePosts()` 新增的「算封面縮圖」非同步步驟，插在「檢查是否已顯示」與「插入畫面」中間，而 `onAuthStateChange` 本來就會連續觸發多次（見前述 Heisenbug 相關記錄），多次並發呼叫都在插入前通過了檢查。修法：插入前再檢查一次，徹底關閉這個競態窗口（JS 單執行緒特性下,兩次檢查中間沒有 await,可完整避免同一篇被搶插兩次）
  - 已確認資料庫本身沒有真的產生重複列，純屬前端渲染的競態，資料庫 `posts` 表 id=7 只有 1 筆

### ✅ 短文新增媒體支援：YouTube / 短片 / 錄音（2026-07-11，短文媒體改版任務 C3，已結案）

- **背景**：C1、C2 完成後，文章僅支援文字與照片；此任務新增 YouTube 非公開影片內嵌、短片上傳（50MB 內）、錄音上傳，短片與錄音沿用 C1 的私有 bucket 保護機制
- **新表**：`post_media_items`（id uuid、post_id→posts、kind：youtube/clip/audio、value：youtube 存解析出的影片 ID，clip/audio 存 `post_media` 路徑、sort_order、created_at）；RLS 重用 `is_admin()`/`is_friend()`，SELECT 條件與 posts 表一致，INSERT/UPDATE/DELETE 僅 `is_admin()`
- **編輯器（posts/index.astro）**：新增「媒體」區塊，YouTube 貼網址自動解析影片 ID（格式錯誤即時提示）、短片/錄音上傳（超過 50MB 直接擋下並提示改用 YouTube，上傳中/失敗皆有明確提示不靜默）；已加入項目可用 ↑↓ 排序、可個別刪除；新文章的短片/錄音沿用 C1 的 `pending/` 暫存機制，存檔取得 `id` 後搬移歸位並寫入 `post_media_items`；編輯既有文章則做差異同步（刪除、排序更新、新增）
- **渲染（posts/[id].astro）**：文字後方新增影片區塊（YouTube 用 `youtube-nocookie.com` 隱私增強模式內嵌、短片用原生 `<video>`）與錄音區塊（原生 `<audio>`），SSR（public）與前端動態渲染（friends/private）兩路徑皆支援；顯示順序為「照片瀑布流 → 文字 → 影片 → 錄音」（經與使用者確認，C2 既有的「照片在文字前」版面不變，僅在文字後方依序加影片、錄音區塊）；同類型（例如兩支短片）依 `sort_order` 排序，不同類型（影片 vs 錄音）的區塊順序固定，不受 `sort_order` 影響
- **驗證結果（2026-07-11，使用者實測）**：YouTube／短片／錄音三種皆可在文章內直接播放不跳離頁面 ✅；超過 50MB 短片被正確擋下並提示 ✅；private 文章未登入者完全看不到（含媒體）✅；朋友帳號看 friends 文章三種媒體皆正常播放 ✅；刪除媒體項目、同類型項目排序調整，單篇頁皆正確反映 ✅；1 小時簽名網址過期沿用 C1 已驗證機制，本次未重測
- **過程中發現並修復的問題（本次任務範圍內，已修正非僅記錄）**：
  - iOS「語音備忘錄」錄音檔在 `accept="audio/*"` 篩選下選不到（iOS 對這類匯出檔案的 MIME 類型判定不一致的已知現象）：放寬 `accept` 屬性加入 `.m4a,.caf,.aac,.mp3,.wav`；另確認 iOS 無法直接從網頁存取語音備忘錄 App 內部錄音，需先在語音備忘錄用「共用→儲存到檔案」匯出後才能上傳，此為蘋果平台限制非本站問題
  - 排序調整的 `UPDATE` 呼叫原本沒有檢查受影響筆數，若被 RLS 靜默擋下會誤判成功（此專案已多次遇到同一類坑）：補上 `.select()` 檢查回傳筆數，筆數為 0 時明確 alert
  - 手機上傳長檔名媒體（如 iOS 產生的 UUID 檔名）會把整個編輯表單卡片撐寬到超出螢幕，且外層 `overflow-x: hidden` 讓使用者完全無法捲動觸及被推出畫面的「發布/更新文章」按鈕：第一次僅修正媒體清單本身的 flex `min-width:0` 不夠，實際根因是外層 `.notebook-page`（flex 項目）沒有 `min-width: 0`，導致內容撐大整張卡片；用瀏覽器工具在 375px 手機視窗實測確認根因與修法後才寫入正式修復，補上 `.notebook-page { min-width: 0 }`
  - YouTube 一度「上傳失敗」，事後確認是使用者貼完網址後忘記點「新增」按鈕，非程式問題
- 至此短文媒體改版任務 C1（私有 bucket）、C2（瀑布流+燈箱）、C3（YouTube/短片/錄音）全數結案；未做項目維持任務排除範圍：頁面內直接錄音、影片轉檔壓縮、既有照片搬進 `post_media_items`

### ✅ 安全修復：語錄（quotes）收斂為三級保護（2026-07-11，隱私修復任務 H，已結案）

- **背景**：`quotes` 表雖然前端表單早就有 public/friends/private 三級選項，但資料庫從未真正把關——任何登入帳號（含朋友）皆可讀寫全部語錄；`fetchPrivateQuotes` 的渲染邏輯把 `isAdmin` 寫死 `true`，只要有 session 就顯示編輯/刪除按鈕、也把 private 語錄一併顯示給朋友看
- **修復（架構細節見 PROJECT_ARCHITECTURE.md「語錄三級保護架構」）**：
  - RLS：重用 `is_admin()`/`is_friend()`，SELECT 收斂為 `visibility='public' OR is_admin() OR (visibility='friends' AND is_friend())`，INSERT/UPDATE/DELETE 一律僅 `is_admin()`
  - 前端：`fetchPrivateQuotes` 的 `isAdmin` 改為真正比對 `session.user.email === adminEmail`（新增 `adminEmail` 透過 `define:vars` 注入，此頁原本沒有這個管道）；update/delete 呼叫補上 `.select()` 檢查受影響筆數，0 筆時明確提示「沒有權限或資料不存在」而非誤報成功
- **驗證結果（2026-07-11，使用者實測）**：未登入僅見 public 語錄 ✅；朋友帳號看得到 public+friends、看不到 private，friends 語錄卡片不再顯示編輯/刪除按鈕 ✅；管理員三級皆可讀寫，下拉選單三值各測一輪正常 ✅；朋友帳號透過 Console 強行呼叫寫入得到明確「沒有權限」提示而非誤報成功 ✅
- **過程中的插曲（已釐清，非 bug）**：
  - 朋友帳號在 **public 語錄卡片**（SSR 渲染）上仍看得到編輯/刪除按鈕、且當下（RLS 未收緊前）能成功寫入——這是既有的、範圍外的 `checkAdmin()` 全域「有 session 即管理員」判斷造成，`.admin-only` class 在編譯時已寫死在 public 卡片 HTML 裡，不受本次 `fetchPrivateQuotes`（2026-07-11 稍後更名為 `refreshQuotesList()`，見下方排序修正記錄）修正影響；RLS 收緊後實際寫入已被擋下，僅剩 UI 顯示不精確，記錄於 PROJECT_ARCHITECTURE.md，留待未來一併處理
  - 管理員將一則語錄的 visibility 從 public 改為 friend，更新當下「看起來沒反應」：實際上 Table Editor 確認資料庫已正確變更，且程式碼覆核確認成功提示 toast 有無條件觸發，只是 1.5 秒的提示訊息被使用者切換視窗查資料庫時錯過，非真正的靜默失敗
- ~~測試中發現、記錄但未處理的獨立問題：`posts`、`quotes` 兩個頁面登入狀態下的列表排序皆會錯亂~~ **✅ 2026-07-11 已修復**（獨立 session 執行，見下方「posts/quotes 列表排序修正」記錄）

### ✅ posts/quotes 列表排序修正（2026-07-11，已結案，於獨立 session/分支執行後合併）

- **背景**：任務 H 驗證時發現的獨立問題（見上方），與當時任務的 RLS/isAdmin 修改無關
- **根因**：`posts/index.astro`、`quotes/index.astro` 原本 build time 只抓 `visibility='public'` 內容排序後烘進靜態 HTML；登入後另外呼叫 `fetchPrivatePosts()`/`fetchPrivateQuotes()` 抓 friends/private 內容，用 `insertAdjacentHTML('afterbegin', ...)` 逐筆插在最前面。造成 (1) private/friends 內容一律排在所有 public 內容之前，不管實際發布時間早晚 (2) 逐筆 `afterbegin` 插入還會讓 private 內容彼此之間的順序反過來
- **修復**：兩頁改為一致做法——`refreshPostsList()`/`refreshQuotesList()`：登入後一次性重抓「全部」內容（不分 public/friends/private，交由 RLS 過濾），依 `created_at` 整體排序後整個列表重繪（不再是插入式的局部更新）；用遞增 `seq` 序號避免 `onAuthStateChange` 短時間內連續觸發時，較舊的回應覆蓋較新的畫面（沿用 trip.astro 的 `authUIUpdateSeq` 手法）；`quotes` 的 `page-num` 頁碼標籤原本因插入邏輯只能顯示死值 `"new"`，改為依整體重繪後的陣列位置正確計算
- **狀態**：commit `051d33d`，已合併進 main（`d664c92`），commit message 記錄「已在 Preview 部署驗證正確」；本記錄由後續 session 依 commit 內容整理，非本 session 直接參與開發或於正式環境重新驗證，若後續發現排序異常可從這裡回頭查

### ✅ V2 階段 3：收藏依行程篩選（2026-07-12，已結案）

- **背景**：`japan_items` 支援歸屬行程，`/trip` 收藏分頁可依行程篩選；架構規劃詳見 PROJECT_ARCHITECTURE_V2.md 第四節
- **資料庫**：新增 `japan_items.trip_id`（可空，FK → `trips.id`，`ON DELETE SET NULL`——刪除行程時品項自動退回一般收藏，不連帶刪除）；RLS 未改動，SELECT 本就是刻意公開的展示設計、寫入已於任務 G 收斂為僅 `is_admin()`，新欄位不改變保護模型
- **前端（`JapanCollection.astro`）**：
  - 篩選為前端邏輯，資料照現行方式全量載入後在瀏覽器端過濾
  - 管理員新增/編輯品項表單新增「歸屬」下拉（一般收藏 + 行程清單）
  - 歸屬行程的品項卡片顯示行程名稱徽章，一般收藏不顯示
  - **與原規劃不同**：原規劃是篩選跟隨「行程」分頁目前選中的行程（透過既有的 `window.currentTripId`/`trip-changed` 掛鉤），且僅管理員可切換篩選範圍。開發驗收時使用者提出調整：(1) 收藏分頁改用完全獨立的行程下拉選單直接選行程，與「行程」分頁選中哪個行程無關；(2) 篩選器開放給所有人使用（含朋友帳號、未登入訪客），不再限管理員。已依新方向重新實作，`window.currentTripId`/`trip-changed` 機制本身未被移除，仍供「行程」分頁自己使用
  - `japan.astro`、`travel.astro` 兩個凍結頁面完全未修改，diff 為零
- **驗證結果（2026-07-12，使用者實測）**：未指派品項前顯示與改版前完全一致 ✅；指派/切換/改回一般收藏，卡片徽章與篩選結果皆正確反映 ✅；收藏分頁切換行程即時重篩 ✅；設計調整後的獨立選單與開放對象（管理員/朋友/訪客皆可用）驗證通過 ✅；`/japan` 舊頁面全量顯示、功能照舊 ✅

### ✅ V2 階段 4 任務一：協作者權限系統地基（2026-07-12，已結案，共三個子任務，本次僅第一個）

- **背景**：階段 4 規劃建立 `trip_collaborators` 表，讓每個行程可指定協作者並給予「調整願望清單」「編輯行程」兩個獨立權限開關；規劃詳見 PROJECT_ARCHITECTURE_V2.md 第六節。本任務範圍**只建地基**（資料表 + RLS + 管理員管理 UI），刻意不落實任何實際權限效果——新增協作者此時不會讓對方獲得任何額外寫入權限，是預期行為
- **執行前盤點（唯讀，供後續兩個子任務設計參考）**：
  - `spots` 表已有 `trip_id`（uuid，FK → `trips.id`），是景點的唯一歸屬欄位；但該欄位資料庫層**可為 NULL**，`TripPlanner.astro` 的 `spotPayload`（約第 2864 行）目前每次寫入都會帶 `trip_id`，實務上不會留空——與 `japan_items.trip_id`（NULL 是刻意設計的「一般收藏」）意義不同，這裡的可空比較像遺留而非刻意設計，留意未來若要以「景點屬於哪個行程」做協作者權限判斷的邊界情況
  - `day_spots` 只有 `spot_id → spots.id`、`day_id → trip_days.id` 兩條獨立外鍵，**資料庫層沒有任何約束驗證「spot 的 trip_id」與「day 所屬 trip_days 的 trip_id」一致**，也沒有 UNIQUE 擋住同一個 spot_id 出現在多筆 day_spots。目前是靠前端（`TripPlanner.astro` 第 1980 行，選點清單過濾 `spot.trip_id == currentTripId`）限制使用者只能把自己行程的景點排進自己行程的天數，繞過前端理論上可讓一個 spot 被跨行程引用。屬記錄性質，本次任務範圍不修
  - `TripPlanner.astro` 新增/編輯景點寫入的欄位（`spotPayload`）：`trip_id`、`name`、`place_id`、`spot_type_id`、`spot_subtype_id`、`address`、`lat`、`lng`、`open_hours`、`price`、`note`、`status`、`rating`、`images`，共 13 個；`spots.category`/`spots.icon`（DB 為 `NOT NULL`，有預設值）從未被前端寫入，一律吃預設值 `'景點'`/`'📍'`，推測是被 `spot_type_id`/`spot_subtype_id` 兩層分類系統取代後尚未清理的舊欄位
- **資料庫**：新增 `trip_collaborators`（`id` uuid PK、`trip_id` uuid NOT NULL FK→`trips.id` `ON DELETE CASCADE`、`user_email` text NOT NULL、`can_edit_wishlist`/`can_edit_itinerary` boolean 預設 false、`created_at`，`UNIQUE(trip_id, user_email)`）；RLS 重用既有 `public.is_admin()`：SELECT 為 `is_admin() OR lower(user_email)=lower(auth.jwt()->>'email')`（協作者可讀到自己那一列），INSERT/UPDATE/DELETE 一律僅 `is_admin()`
- **前端（`TripPlanner.astro`）**：行程標題（「景點清單」旁）新增 👥 圖示按鈕（`admin-only`），開啟 `travel-collaborators-modal`：列出目前選中行程的協作者（email + 兩個開關 + 移除鈕），下方表單可新增協作者（email 前端 trim + 轉小寫）；新增/切換開關/移除三種寫入操作皆用 `.select()` 檢查受影響筆數，0 筆時明確提示「沒有權限或資料不存在」而非誤報成功；Modal 三種關閉路徑（按鈕、背景點擊、ESC）統一收斂到 `closeCollaboratorsModal()`，皆會清除 `body.modal-open`；Modal ID/class 加 `travel-` 前綴
- **驗證結果（2026-07-12，使用者實測）**：管理員新增協作者、切換兩個開關、移除再重新加入，清單皆正確反映 ✅；朋友帳號登入看不到協作者管理入口，Console 直查 `trip_collaborators` 只回傳自己那一列，寫入被拒且提示正確 ✅；Modal 三種關閉方式後頁面捲動正常 ✅；`/japan`、`/travel` 凍結頁面完全未修改，diff 為零
- **明確排除（留待階段 4 後續兩個子任務）**：`can_edit_wishlist`/`can_edit_itinerary` 兩個欄位目前只是被記錄，`spots`/`trip_days`/`day_spots`/`japan_items` 等表的 RLS 完全沒有讀取這兩個欄位，協作者此時仍無法編輯任何東西；Sandbox 模式未開發

### ✅ V2 階段 4 任務二：落實 can_edit_itinerary（2026-07-13，已結案）

- **背景**：任務一（見上方）建好 `trip_collaborators` 地基後，`can_edit_itinerary` 欄位只是被記錄，未在任何表的 RLS 中生效。本任務讓協作者可依授權實際編輯行程；同時關閉任務一盤點發現的 `day_spots` 跨行程資料完整性漏洞
- **資料庫**：
  - 新函式 `public.can_edit_trip(p_trip_id uuid)`（`SECURITY DEFINER`）：`is_admin() OR EXISTS(該行程 trip_collaborators 中 can_edit_itinerary=true 的自己那一列)`
  - `trips`：INSERT/UPDATE/DELETE 收斂為僅 `is_admin()`——協作者不能建立/改名/刪除行程本身
  - `trip_days`（原為一條 `Authenticated users can manage trip_days` 的 ALL 政策）、`spots`（原 `spots_insert`/`spots_update`/`spots_delete`）：拆分/替換為用 `can_edit_trip(trip_id)` 判斷；`spots.trip_id` 為 NULL 的遺留景點（任務一盤點發現的邊界情況）因 `EXISTS` 子查詢比對 NULL 恆為 false，`can_edit_trip(NULL)` 只剩 `is_admin()` 會過，只有管理員能動，符合預期
  - `day_spots`（原為一條 `Authenticated users can manage day_spots` 的 ALL 政策）：改用 `can_edit_trip((SELECT trip_id FROM trip_days WHERE id = day_id))`；INSERT/UPDATE 的 `WITH CHECK` 額外檢查 `(SELECT trip_id FROM spots WHERE id = spot_id) = (SELECT trip_id FROM trip_days WHERE id = day_id)`——關閉任務一盤點 Q2 發現的「可把 A 行程景點塞進 B 行程某一天」漏洞，只擋新寫入不影響既有資料
  - 四張表的 SELECT 政策完全不動（公開展示為刻意設計）
- **前端（`TripPlanner.astro`）**：
  - 新增 `canEditItinerary(tripId)` 判斷（管理員恆真，或協作者在該行程 `can_edit_itinerary=true`）；登入後（`updateAuthUI` 的非管理員分支）查詢 `trip_collaborators` 取得自己在各行程的授權並快取為 `collaboratorTripPermissions`
  - 四個編輯進入點（新增景點按鈕、地圖點擊新增提示、新增一天按鈕、從想去清單選擇按鈕）從 `admin-only` 改為新的 `itinerary-edit-only` class，由 `updateItineraryEditUI()` 依目前選中行程動態切換顯示
  - 天數上下移/刪除、景點卡片編輯/刪除、每日行程項目移動/移除、地圖 InfoWindow 編輯鈕等原本內嵌 `isAdminUser` 判斷的渲染邏輯，一併改用 `canEditItinerary(currentTripId)`
  - 監聽 `trip-changed` 事件，切換行程時重新評估並刷新 `itinerary-edit-only` 元素顯示
  - 行程本身建立/改名/刪除、協作者管理、管理類型維持 `admin-only` 不變，未受影響
  - 授權撤銷生效時機：資料庫層即時（下一次寫入就被拒），前端 UI 允許在重新整理或切換行程時更新，未做即時推播
- **驗證結果（2026-07-13，使用者實測）**：管理員所有行程的所有編輯功能一切照舊 ✅；協作者（對行程 A 開啟 `can_edit_itinerary`）選中行程 A 可見編輯功能，新增景點、加入天數、調整順序、刪除皆成功 ✅；同一協作者切到未授權的行程 B，編輯功能消失，Console 直接寫入 `trip_days`/`spots`/`day_spots` 皆 0 筆生效且前端提示正確 ✅；關閉該協作者的 `can_edit_itinerary` 後續寫入被拒 ✅；非協作者的白名單朋友與未登入訪客頁面瀏覽與既有功能行為不變 ✅；Console 嘗試把行程 A 的景點塞進行程 B 的某一天，被完整性檢查擋下 ✅；`/japan`、`/travel` 凍結頁面完全未修改，diff 為零
- **明確排除（留待階段 4 任務三）**：`can_edit_wishlist` 未落實，`japan_items` 的 RLS 未讀取此欄位，協作者尚無法調整願望清單；Sandbox 模式未開發；願望清單機制未變動；任務一盤點發現的 `spots.category`/`icon` 遺留欄位問題未修（見待辦清單）

### ✅ V2 階段 4 任務三：落實 can_edit_wishlist + Sandbox 模式（2026-07-13，已結案，階段 4 全部結案）

- **背景**：任務二落實了 `can_edit_itinerary`，本任務落實剩下的 `can_edit_wishlist`（行程收藏品的願望清單由協作者權限管控），並收緊 `wishlist_items` 原本對「任何登入帳號」開放的寫入縫隙；同時完成 Sandbox 模式（非管理員在 `/trip` 看不到 AI 分頁與任何連回主站的入口）
- **資料庫**：
  - 新函式 `public.can_wishlist_item(p_item_id bigint)`（`SECURITY DEFINER`，注意 `japan_items.id` 是 `bigint` 非 `uuid`）：管理員恆可；品項 `trip_id IS NULL`（一般收藏）→ 沿用白名單機制回傳 `is_friend()`；品項有 `trip_id`（行程收藏）→ `EXISTS(該行程 trip_collaborators 中 can_edit_wishlist=true 的自己那一列)`
  - `wishlist_items`（原政策 `Users can manage own wishlist`(INSERT)、`Users can update own wishlist quantity`(UPDATE) 只檢查 `auth.uid()=user_id`，任何登入帳號皆可對任意品項寫入）：INSERT/UPDATE 改為 `auth.uid()=user_id AND can_wishlist_item(japan_item_id)`；**DELETE（`Users can delete own wishlist`）與 SELECT（`Authenticated users can read wishlist`）刻意不動**——就算權限被撤，本人永遠能收回自己標過的願望，不留殘留；SELECT 對所有登入帳號開放是既有設計（「❤️ N 人想買」統計依賴它），本次不動
- **前端（`JapanCollection.astro`）**：
  - 新增 `canWishlistItem(item)` 判斷，邏輯與 SQL 函式一致；登入的白名單使用者另外查詢自己的 `trip_collaborators` 授權並快取為 `collaboratorTripPermissions`（此元件自己查一次，不與 `TripPlanner.astro` 共用快取，避免耦合）
  - 願望清單 📌 圖示的渲染條件從單純 `isAllowedUser` 改為「有權限操作(`canWishlistItem`)或已經標記過(`isUserWishlisted`)任一為真」；不符合任一條件的品項完全不渲染操作 UI（沿用既有訪客看到的樣式，未發明新樣式）
  - **驗證中發現並修復的問題**：第一版把 📌 圖示完全綁在 `canWishlistItem(item)` 上，權限被撤後圖示直接消失，導致使用者無法透過畫面收回已標記的願望，跟 DELETE 政策「永遠可收回」的設計初衷矛盾（commit `f51c13d`）。修復為：已標記或仍有權限任一為真就顯示 📌；數量調整器則維持只在仍有權限時才顯示，避免點了卻被 RLS 拒絕產生困惑
- **Sandbox 模式（`trip.astro`）**：
  - AI 分頁的 Desktop 側欄圖示與 Mobile 選單項新增 `trip-admin-only` class（預設 `display: none`），與既有 `admin-home-link`（返回首頁連結）合併在同一段管理員判斷邏輯中一起顯示
  - **全站盤點結果**：`trip.astro`/`TripPlanner.astro`/`JapanCollection.astro` 全文搜尋所有 `<a>` 標籤與 `window.location.href` 賦值，僅 2 個「返回首頁」連結（Desktop + Mobile），已由既有 `admin-home-link` 正確控制；其餘 `<a>` 皆為外部連結（Google Maps、使用者筆記網址、探索日本來源網站），與站內導覽無關；`Layout.astro` 未注入任何全站共用導覽列/footer，無其他洩漏管道；`TripPlanner.astro` 登入按鈕有一個 `window.location.href='/login'` fallback（僅 `auth-modal` 元素不存在時觸發，正常不會執行），判斷為所有人皆需要的登入入口，非站內導覽洩漏，不處理
  - AI 分頁內容本身仍為佔位文字（功能本體屬階段 7）；`switchTab()` 函式技術上可被 Console 直接呼叫繞過按鈕隱藏，但佔位內容無實質資訊，非本階段修補範圍，記錄備查
- **驗證結果（2026-07-13，使用者實測，含一輪修復後複測）**：白名單朋友（非協作者）一般收藏品操作與改版前一致、行程收藏品顯示為不可操作 ✅；協作者對行程 A（開 `can_edit_wishlist`）可標可調、行程 B 不可、不在白名單的一般收藏不可 ✅；關閉協作者的 `can_edit_wishlist` 後新增/調整被拒但可刪除已標記的（第一輪測試失敗，定位為前端渲染邏輯問題並修復後複測通過）✅；管理員一切照舊，含「所有人」模式與「N 人想買」統計 ✅；非白名單陌生 Google 帳號的願望清單寫入被拒 ✅；協作者與朋友帳號檢視 `/trip` 看不到 AI 分頁與任何連回主站的連結，管理員照舊 ✅；`/japan`、`/travel` 凍結頁面完全未修改，diff 為零
- **明確排除**：DELETE 與 SELECT 政策未動；K2 的行程編輯權未動；AI 分頁功能本體未做（仍為佔位，屬階段 7）；一般收藏的白名單機制本身未動

### ✅ V2 階段 5 任務一：「行程」主分頁子分頁化 + 優惠券牆（2026-07-13，已結案）

- **背景**：階段 5 規劃「行程」主分頁底下再分「行程」「交通查詢」「資源」三個子分頁；本任務只建「行程」「資源」兩個子分頁的骨架（「交通查詢」留待階段 6，不放死佔位），並完成「資源」子分頁裡的優惠券區塊，規劃詳見 PROJECT_ARCHITECTURE_V2.md 第三節
- **執行前盤點**：`travel_coupons` 欄位（`id` uuid、`title` NOT NULL、`description`、`image_url`、`link_url`、`sort_order` 預設 0、`created_at`）與 RLS（`travel_coupons_select_all` SELECT 全開、`travel_coupons_admin_all` ALL 鎖 `auth.jwt()->>'email' = 'abc19930406@gmail.com'`）皆與 SECURITY_AUDIT.md 稽核記錄一致，本次未異動 RLS
- **前端（`TripPlanner.astro`）**：
  - 新增子分頁導覽（「行程」「資源」），純前端顯示切換（`switchTripSubtab()`），不重新查詢資料；登入/登出按鈕移至子分頁列，不隨子分頁切換而消失
  - 切回「行程」子分頁時，若地圖容器曾因子分頁切換被隱藏，僅對 Google Maps 觸發 `resize` 事件並用切換前記下的 `center` 還原視野中心，修正可能的 tile 渲染問題，但**不呼叫 `fitBounds`**，避免重置使用者已調整的地圖視野與選取狀態（吸取先前 fitBounds 與渲染耦合的教訓）
  - 「資源」子分頁新增優惠券牆：卡片式呈現圖片（無圖時顯示 placeholder）、標題、說明、連結（`target="_blank"`）；管理員可見卡片右上角編輯/刪除圖示（`admin-only` class，沿用既有機制）；新增/編輯用 Modal（`travel-coupon-modal`，`travel-` 前綴隔離，三種關閉路徑收斂到 `closeCouponModal()`）；圖片上傳沿用 `TripPlanner.astro` 既有的 spot 圖片上傳模式（`crypto.randomUUID()` 檔名 + 直接上傳至 `travel_coupons` public bucket 取得公開網址），未引入新套件；新增/更新/刪除皆用 `.select()` 檢查受影響筆數
  - 資料/渲染/Modal 開關函式（`loadCoupons`/`renderCoupons`/`openCouponModal`/`closeCouponModal` 等）定義在 `initEvents` 外層作用域，因為 `initAuthAndData()` 需要在外層呼叫 `loadCoupons()`——初版誤把這些函式寫在 `initEvents` 內層作用域，導致外層呼叫不到，開發階段自查修正，未流出到驗證階段
- **首頁連結（`CardSection.astro`，使用者追加請求）**：「旅行地圖」卡片子選單新增「🧭 行程與收藏（新版）」連結至 `/trip`，排序置頂於既有 `/travel`、`/japan` 兩個連結之上
- **驗證結果（2026-07-13，使用者實測）**：子分頁來回切換，地圖視野、選中行程、篩選狀態皆保持不變 ✅；管理員新增（含圖片）/編輯/刪除優惠券即時反映 ✅；訪客與朋友帳號看得到卡片與連結、無編輯入口，Console 強行寫入 0 筆生效 ✅；Mobile 版面子分頁與卡片排版正常，Modal 開關後可正常捲動 ✅；首頁「旅行地圖」子選單新連結驗證正常 ✅；`/japan`、`/travel` 凍結頁面完全未修改，diff 為零
- **明確排除**：地鐵圖（`travel_subway_maps` 分類化、`trip_subway_categories`）未做；交通查詢子分頁未做（階段 6）；RLS 未異動

### ✅ V2 階段 5 任務二：地鐵圖改為跨行程共用的全域資源庫（2026-07-13，已結案，階段 5 全部結案）

- **背景**：任務一完成子分頁骨架與優惠券牆後，本任務把地鐵圖從原本規劃的單一行程綁定，改為依 `category`（如「東京」「大阪」）分組的全域資源庫，每個行程透過關聯表選用要顯示的分類，避免同一張圖被不同行程重複上傳，規劃詳見 PROJECT_ARCHITECTURE_V2.md 3.3 節
- **執行前盤點**：`travel_subway_maps` 欄位（`id` uuid、`trip_id` uuid 可空、`title` NOT NULL、`image_url`、`external_url`、`sort_order` 預設 0、`created_at`）與 RLS（`travel_subway_maps_select_all` SELECT 全開、`travel_subway_maps_admin_all` ALL 鎖管理員 email）皆與 SECURITY_AUDIT.md 稽核記錄一致；資料筆數為 0（符合預期，此表 UI 從未開發過），直接照設計動工，未觸發「筆數 > 0 先停下回報」的排除條件
- **資料庫**：
  - `travel_subway_maps` 新增 `category`（text，NOT NULL）欄位；原 `trip_id` 欄位**停用不刪**——新程式碼不再讀寫，保留至階段 9 評估是否清理，這是刻意決定不是遺漏；寫入 RLS 維持管理員限定，本次未異動
  - 新表 `trip_subway_categories`（`id` uuid PK、`trip_id` FK→trips `ON DELETE CASCADE`、`category` text NOT NULL、`UNIQUE(trip_id, category)`）；RLS 建表當下即設計：SELECT 開放，INSERT/DELETE 重用 V2 階段 4 任務二的 `can_edit_trip()` 函式（管理員或該行程 `can_edit_itinerary` 協作者），UPDATE 不開放（要改就刪了重加）
- **前端（`TripPlanner.astro`）**：「資源」子分頁優惠券下方新增地鐵圖區塊，預設依目前行程關聯的分類分組顯示圖片，點圖沿用既有 `#lightbox`（與景點照片共用同一份燈箱元件，未另建新元件）放大檢視；管理員專屬「上傳地鐵圖」Modal（圖片 + 名稱 + 分類 + 選填原始連結，上傳至 `travel_subway_maps` bucket，沿用既有 spot/優惠券圖片上傳模式）；監聽 `trip-changed` 事件，切換行程時重新查詢該行程關聯的分類，全域地鐵圖清單本身只在頁面初次載入時抓取一次，不隨行程切換重抓；「AI 幫我找圖」明確遞延至階段 7（依賴階段 7 才會建置的 AI 後端），本次僅實作手動上傳
- **驗證中發現並修復的問題（本次任務範圍內，已修正非僅記錄）**：
  1. **分類欄位雙控制項設計造成誤解**：第一版「上傳地鐵圖」的分類欄位做成「下拉選單（選既有分類）/文字框（輸入新分類，依下拉選單值動態顯示或隱藏）」，使用者驗收時反映即使從下拉選單選了既有分類，仍誤以為「新分類名稱」是必填，體驗混淆（用瀏覽器直接測試過切換邏輯本身沒有錯，純粹是雙欄位設計不夠直覺）。改為單一輸入框 + `<datalist>` 自動建議既有分類，選現有或打新分類都在同一欄位完成（commit `f82b4ee`）
  2. **「瀏覽全部分類」開放對象與原規劃不同**：原規劃「此功能對管理員與該行程 `can_edit_itinerary` 協作者顯示，與 RLS 一致」。使用者驗收時提出調整：希望朋友/訪客/協作者都能瀏覽並勾選要看哪些分類的相關資訊。因為勾選動作原本會直接寫入 `trip_subway_categories`（全站共用、永久生效），若無條件開放給任何人（含未登入訪客）寫入，會讓匿名訪客永久竄改其他人看到的行程預設內容，於是先用 `AskUserQuestion` 向使用者確認開放範圍，使用者選擇「個人篩選（推薦）」——按鈕改為所有人可見，但勾選行為依身分分流：管理員/`can_edit_itinerary` 協作者的勾選依舊寫入資料庫（設定行程對所有人的預設）；其餘所有人（朋友、無編輯權協作者、匿名訪客）的勾選只更新前端本地變數 `personalSubwayCategorySelection`，不寫入資料庫、不影響其他人，切換行程或重新整理會重置回該行程的預設分類，Modal 內說明文字依身分顯示不同版本（commit `8cb9614`）
- **驗證結果（2026-07-13，使用者實測，含二輪調整後複測）**：管理員上傳兩張不同分類的圖、行程各自關聯不同分類、切換行程只看到自己關聯的、「瀏覽全部分類」兩個行程都能選用同一分類 ✅；協作者（`can_edit_itinerary`）可為有權限的行程加/移分類、對無權限行程不行 ✅；朋友與訪客看得到目前行程的地鐵圖與放大、開放後可個人篩選且不寫入資料庫（瀏覽器實測確認勾選無任何寫入請求、無錯誤）✅；燈箱三種關閉方式後頁面捲動正常、Mobile 排版正常 ✅；`travel_subway_maps.trip_id` 欄位確認未被刪除 ✅；`/japan`、`/travel` 凍結頁面完全未修改，diff 為零
- **明確排除**：「AI 幫我找圖」未做（依賴階段 7 AI 後端）；`trip_id` 欄位未刪除（留待階段 9）；交通查詢子分頁未做（階段 6）
- **本任務的文件同步曾經遺漏**：commit `f358a68`、`f82b4ee`、`8cb9614` 上線後，三份文件（本檔、PROJECT_ARCHITECTURE_V2.md、SECURITY_AUDIT.md）一開始未同步更新，直到使用者主動指出才補做。已將「文件同步與程式碼屬同一任務範圍，文件未更新前不得回報任務完成」寫入 CLAUDE.md 部署規則區，作為後續任務的硬性檢查點

---

### ✅ V2 階段 6 任務一：交通查詢子分頁 + spot_transport_routes（2026-07-13，已結案）

- **背景**：「行程」主分頁新增第三個子分頁「交通查詢」，選起訖點查看/管理兩點間已儲存的交通方式；建立新表 `spot_transport_routes` 作為資料基礎，規劃詳見 PROJECT_ARCHITECTURE_V2.md 3.2 節。本任務設計已定案（新表，非既有表調整），不需要執行前盤點
- **資料庫**：新表 `spot_transport_routes`（`id` uuid PK、`origin_spot_id`/`destination_spot_id` 皆 FK→`spots.id` `ON DELETE CASCADE`、`mode` text NOT NULL、`duration_minutes`/`cost`/`note`/`timetable_url`/`subway_map_category` 皆可空、`sort_order` 預設 0、`created_at`，`CHECK(origin_spot_id <> destination_spot_id)`）；RLS 建表當下即設計：SELECT 開放，INSERT/UPDATE/DELETE 重用 V2 階段 4 任務二的 `can_edit_trip((SELECT trip_id FROM spots WHERE id = origin_spot_id))`，INSERT/UPDATE 的 `WITH CHECK` 另加跨行程完整性——起訖點的 `spots.trip_id` 必須相等，`trip_id` 為 NULL 的遺留景點因 NULL 比較特性自然無法建立路線，屬預期行為
- **前端（`TripPlanner.astro`）**：
  - `switchTripSubtab()` 從寫死「行程/資源」二選一，泛化為依 `.trip-subtab-pane` 的 id 與 `.trip-subtab-btn` 的 `data-subtab` 屬性通用處理任意數量子分頁，新增第三個子分頁「交通查詢」不需要重寫切換邏輯
  - 交通查詢 UI：起點/終點下拉（選項為目前行程景點，監聽 `trip-changed` 重新載入，且切換到此子分頁時也會重新整理一次）、⇄ 反向按鈕一鍵交換起訖點重查；結果卡片列表顯示 mode 圖示（依關鍵字比對電車/巴士/步行/計程車/渡輪，其餘用預設圖示）+ 名稱、時間、費用，展開見備註、時刻表連結（新分頁）、對應地鐵圖分類
  - 點擊地鐵圖分類會呼叫 `jumpToSubwayCategory()`：切到「資源」子分頁並捲動定位到該分類，若該分類當下未在顯示範圍內（不在行程預設或個人篩選中）會暫時加入個人篩選以便看到，不寫入資料庫，沿用 V2 階段 5 任務二已有的個人篩選機制
  - 管理員與該行程 `can_edit_itinerary` 協作者可新增/編輯/刪除路線（Modal `travel-transport-route-modal`，`travel-` 前綴隔離，三種關閉路徑收斂到 `closeTransportRouteModal()`，寫入皆檢查受影響筆數）；「新增交通方式」按鈕的顯示條件比 `itinerary-edit-only` 多一層（還需已選起訖點），未使用該 class，獨立由 `updateAddTransportButtonVisibility()` 管理，並掛在 `updateItineraryEditUI()` 尾端一併更新
  - 「AI 搜尋交通方式」明確不做（依賴階段 7-8 才會建置的 AI 後端），UI 未放置任何佔位按鈕
- **驗證結果（2026-07-13，使用者實測）**：見下方自我驗收對照表，a-e 全數通過
- **明確排除**：行程模式內嵌交通方式區塊（M2，3.1 節）未做；「AI 搜尋」未做；未異動任何既有表

#### 自我驗收對照表

| 驗收項目 | 對應設計 | 結果 |
|---|---|---|
| a. 管理員建立三筆不同交通選項，查詢如實列出、展開細節正常 | 結果卡片列表 + 展開備註/連結 | ✅ |
| a. 反向查詢為空（方向性驗證，A→B 與 B→A 是兩筆不同資料） | RLS 不限制方向；UI `.eq('origin_spot_id', ...).eq('destination_spot_id', ...)` 精確比對方向 | ✅ |
| b. 協作者（`can_edit_itinerary`）可增刪改行程 A 的路線 | INSERT/UPDATE/DELETE 用 `can_edit_trip()` | ✅ |
| b. 協作者對行程 B 的景點 Console 強行寫入 0 筆生效 | `can_edit_trip()` 綁定起點所屬行程，非全域協作者身分 | ✅ |
| c. 朋友/訪客可查詢瀏覽，無編輯入口 | SELECT 開放；「新增交通方式」與卡片編輯/刪除圖示皆依 `canEditItinerary()` 顯示 | ✅ |
| d. 跨行程完整性：行程 A 起點 + 行程 B 終點寫入被拒 | INSERT/UPDATE 的 `WITH CHECK` 起訖點 `trip_id` 相等檢查 | ✅ |
| e. 切換行程後起訖點下拉正確重載 | 監聽 `trip-changed` 呼叫 `populateTransportSpotOptions()` | ✅ |
| e. Mobile 排版與 Modal 正常 | 沿用既有 `.transport-*` 響應式樣式與 Modal 慣例 | ✅ |
| `spot_transport_routes` 為新表，`travel_subway_maps.trip_id` 不受影響 | 本任務未異動任何既有表 | ✅ |

---

### ✅ 刪除行程功能（2026-07-13，已結案，使用者臨時追加需求，非 V2 分階段任務）

- **背景**：`/trip` 行程分頁原本可以新增/編輯行程，但沒有刪除功能，使用者提出補上（僅管理員可用）
- **設計決策**：刪除行程時，底下的景點（`spots`）該如何處理，經 `AskUserQuestion` 詢問使用者後決定「退回一般狀態」（trip_id 清空，景點本身不刪除），比照 `japan_items.trip_id` 既有的 `ON DELETE SET NULL` 設計，而非連同景點一起永久刪除
- **資料庫**：`spots.trip_id` 外鍵刪除規則由 `CASCADE` 改為 `SET NULL`（原本是 CASCADE，代表刪行程會連景點一起刪掉，與決策不符，需要調整）
- **前端（`TripPlanner.astro`）**：編輯行程 Modal 底部新增「刪除行程」按鈕（`.btn-danger`，新樣式），只在編輯既有行程時顯示；點擊 `confirm()` 明確告知底下每日行程/景點排序/協作者設定/地鐵圖分類關聯會一併永久刪除（這些表的 `trip_id` 皆為 `ON DELETE CASCADE`），景點本身不會被刪除但會退回沒有歸屬行程的狀態；刪除成功後重繪行程列表、自動選中下一個行程，若已無任何行程則清空地圖標記並顯示既有的「目前沒有行程」空狀態
- **已知限制（已與使用者確認可接受）**：`/trip` 目前沒有瀏覽「沒有歸屬行程」景點的畫面（不同於 `japan_items` 有「一般收藏」篩選可查看），退回一般狀態的景點目前無法從介面找到或管理，只能透過 Supabase Dashboard 直接查詢/改 `trip_id`；本次不開發對應瀏覽功能

#### 🔴 事故記錄：測試順序錯誤導致一個測試行程的景點資料遺失

- **經過**：SQL（外鍵改 `SET NULL`）與程式碼（commit `a57ad25`）同一則訊息交付，指引使用者「等 Vercel Ready 後」測試，但沒有明確要求「先確認 SQL 已在 Dashboard 執行完成」才能測試。使用者先測試了刪除行程，此時外鍵仍是舊的 `CASCADE` 規則，資料庫依照舊規則把該行程底下的景點一併永久刪除；事後才補執行 SQL
- **影響**：一個測試行程底下的景點資料遺失，使用者確認為測試用資料非正式行程，不追究、不嘗試復原；使用者的 Supabase 專案為免費方案，本來就沒有自動備份/PITR，即使是正式資料也無法復原
- **根因**：涉及「資料庫外鍵/RLS 變更」與「會觸發該變更行為的功能」交付時，兩者存在隱性依賴（SQL 必須先執行，功能測試才會是安全的），但當時只寫了「等 Vercel Ready 後測試」，沒有把「SQL 已執行」列為前置條件明確講出來
- **教訓（已寫入 CLAUDE.md）**：往後任何任務只要同時包含「資料庫 schema/RLS/外鍵變更」+「會觸發該變更所保護行為的功能測試」，必須在指引使用者測試前，明確要求並確認 SQL 已經執行完成，不能只用「等 Vercel Ready 後」帶過，兩個前置條件（部署完成 + SQL 已執行）要分開列出

---

### ✅ V2 階段 6 任務二：行程模式內嵌交通方式（M2）（2026-07-13，已結案，階段 6 全部結案）

- **背景**：任務一完成獨立的「交通查詢」子分頁後，本任務把交通方式資訊內嵌進行程模式本身——同一天相鄰兩個景點之間直接顯示交通區塊，與交通查詢子分頁共用同一份 `spot_transport_routes` 資料、雙向同步，規劃詳見 PROJECT_ARCHITECTURE_V2.md 3.1 節。不需要新 SQL
- **最大風險點與排除過程**：任務指示點名「交通區塊不得干擾既有的景點拖曳排序功能」為最高風險。實作前先讀 `moveSpotOrder()` 原始碼確認其為**純陣列運算**（`daySpotsCache.findIndex` 找位置、交換兩筆 `order_index`、`Array.sort` 重排、呼叫 `renderDaySpots()` 重繪），完全不依賴 DOM 節點順序、`nextElementSibling` 或 `nth-child` CSS，也確認 travel.css 沒有任何 `.itinerary-spot-item:nth-child` 選擇器。因此交通區塊以獨立 sibling 元素插入景點卡片之間，於陣列運算層面與 DOM 樣式層面皆不構成干擾，此風險點在實作前即以程式碼閱讀方式排除，非事後補救
- **前端（`TripPlanner.astro`）**：
  - `renderDaySpots()` 改為 `async`：先依「目前顯示順序」計算所有相鄰景點配對（陣列運算，不查資料庫），再用一次 `origin_spot_id IN (...)` 批次查詢取代逐對查詢，取回後在前端依確切 origin+destination 過濾成每對的路線清單（`inlineTransportRoutesByPair`），配對每次重繪都重新計算，資料庫本身不因排序異動任何路線資料
  - 交通區塊樣式：虛線左框、淡色背景，故意不用實心卡片樣式，避免搶走景點卡片的視覺主體
  - 已有路線：收合狀態顯示第一筆 mode + 時間，點擊展開全部選項，含備註、時刻表連結、地鐵圖分類（點擊呼叫既有的 `jumpToSubwayCategory()` 跳轉並定位，沿用 V2 階段 5 任務二的機制不重寫）
  - 無路線：只有 `canEditItinerary(currentTripId)` 為真時才顯示「+ 交通方式」，無編輯權者完全不顯示任何東西（不留視覺痕跡）
  - 新增/編輯：`openInlineTransportRouteModal(originId, destId, route)` 開啟前把交通查詢子分頁的起訖點欄位（`transport-origin-select`/`transport-destination-select`）設為預填值，再呼叫既有的 `openTransportRouteModal()`——因為該 Modal 的 submit handler 讀取的正是這兩個欄位，此設計讓內嵌入口與交通查詢子分頁**共用同一套送出邏輯**，不需要另外重寫；submit 成功後同時呼叫 `queryTransportRoutes()`（更新交通查詢子分頁）與 `renderDaySpots()`（更新內嵌區塊），達成雙向同步；標準查詢子分頁的刪除也同樣補上 `renderDaySpots()` 呼叫
- **驗證結果（2026-07-13，使用者實測）**：見下方自我驗收對照表，a-e 全數通過，其中 b（排序不受干擾）為最高優先項目
- **明確排除**：AI 搜尋交通方式未做（遞延階段 7-8）；交通查詢子分頁本身邏輯未變動（除共用 Modal 的預填參數）；未新增 SQL

#### 自我驗收對照表

| 驗收項目 | 對應設計 | 結果 |
|---|---|---|
| a. 有路線的相鄰景點間顯示收合區塊，展開細節正確 | `renderInlineTransportBlock()` + `renderInlineTransportRouteRow()` | ✅ |
| a. 內嵌新增的路線在交通查詢子分頁立即可見（反之亦然） | submit/delete 成功後同時呼叫 `queryTransportRoutes()` + `renderDaySpots()` | ✅ |
| b.（最高優先）拖曳排序功能與改版前完全一致 | `moveSpotOrder()` 純陣列運算，不依賴 DOM 順序，實作前已讀碼確認 | ✅ |
| b. 排序後交通區塊依新相鄰關係重新配對 | 配對於每次 `renderDaySpots()` 依目前陣列順序即時重算 | ✅ |
| c. 刪除中間景點後，前後兩景點間顯示新配對區塊 | 同上，配對即時重算不依賴既有路線資料 | ✅ |
| d. 協作者於授權行程可用「+ 交通方式」 | `canEditItinerary(currentTripId)` 判斷 | ✅ |
| d. 朋友/訪客看不到新增入口，已有路線可展開瀏覽 | 同上；展開/瀏覽不受 `canEditItinerary` 限制 | ✅ |
| e. Mobile 排版與展開收合順暢 | 沿用既有響應式版面與全站 Modal/展開慣例 | ✅ |

---

### ✅ 交通查詢起訖點搜尋（2026-07-13，已結案，使用者臨時追加需求，非 V2 分階段任務）

- **背景**：階段 6 驗收通過後，使用者反映行程景點動輒上百筆，「交通查詢」子分頁原生 `<select>` 選起訖點很難用，要求加搜尋功能
- **實作（`TripPlanner.astro`）**：起點/終點從 `<select>` 改為搜尋輸入框 + 下拉建議清單，沿用既有 `.search-dropdown`/`.search-result-item` 樣式（與地圖模式的地點搜尋同一套視覺語彙，未寫新 CSS）；實際選取值仍保留在原本 id 的 hidden input（`transport-origin-select`/`transport-destination-select`），因此查詢、送出、內嵌區塊預填等既有讀取 `.value` 的邏輯完全不用改動，只新增搜尋框的輸入/點選/還原邏輯
- **輸入行為**：即時篩選目前行程的景點（大小寫不敏感、子字串比對）；點擊建議項目才算真正選定；未點選就切走焦點（blur）時自動還原顯示文字為上次有效選擇或清空，避免顯示文字與實際選取值不一致；⇄ 反向按鈕同步交換隱藏值與顯示文字
- **驗證結果（2026-07-13，瀏覽器對真實行程資料端到端驗證）**：搜尋比對（含日文全形字元）、點選、方向性、反向交換、查詢結果皆正確；Mobile 排版正常

---

### ✅ V2 階段 7：AI 助手唯讀版（2026-07-13，已結案）

- **背景**：`/trip` AI 分頁原為佔位文字（詳見 PROJECT_ARCHITECTURE_V2.md 第五節），本階段實作唯讀版——僅管理員可用的對話助手，能讀取目前選中行程與收藏資料回答問題，不提供任何寫入工具
- **後端（`src/pages/api/ai-assistant.ts`，`prerender = false`）**：
  - 身分驗證完全比照既有 `/api/trigger-deploy` 模式：前端帶 Supabase access token（`Authorization: Bearer`），後端 `supabase.auth.getUser(token)` 驗證後比對後端環境變數 `ADMIN_EMAIL`（沿用既有過渡期 fallback `PUBLIC_ADMIN_EMAIL`），不符一律 401，不信任前端任何身分宣告
  - 查詢 context 一律用「請求者的 token」建立的 client 讓 RLS 生效，**不使用 service role**
  - 呼叫 Anthropic API 直接用原生 `fetch`（比照 `src/pages/api/explore.ts` 呼叫外部 API 的既有寫法），**未安裝 `@anthropic-ai/sdk`**，不觸碰「安裝依賴套件」安全紅線；model `claude-sonnet-5`，`max_tokens: 2048`，非串流，`AbortController` 30 秒逾時
  - Context 組成：`trips`（名稱/emoji）、`trip_days`+`day_spots`+`spots`（依天數排序的景點名稱/備註/類型/子類型/是否連鎖店）、`spot_transport_routes`（該行程景點間路線）、`japan_items`（`trip_id` 等於該行程或為 NULL）+`wishlist_items`（供判斷願望清單數量問題）；只留必要欄位，不含 images 陣列與座標
  - system prompt 明確要求：以繁中回答、只依提供資料回答、資料裡沒有的一律誠實說沒有、回答精簡
- **前端（新元件 `src/components/AiAssistant.astro`）**：
  - Token 取自 `window.__latestAuthState` 快照（單一入口規則，不自行呼叫 `getSession()`）；tripId 取自 `window.currentTripId` 並監聽 `trip-changed`，套用與 auth 快照相同的 Race Condition 雙保險（監聽器提前綁定 + 綁定後立即檢查快照補跑），避免 `TripPlanner.astro` 掛載時搶先廣播的第一次 `trip-changed` 被錯過
  - 訊息氣泡列表（可捲動）+ 底部輸入框，元素 `ai-` 前綴隔離；送出後鎖定輸入框顯示等待動畫；401/500/504 分別顯示對應中文錯誤提示
  - 對話歷史存於記憶體陣列，每次送出前只保留最近 20 則（超過丟最舊，控制成本），不做持久化，重新整理即重置
  - `trip.astro` 的 `#tab-ai` 佔位內容改為 `<AiAssistant />`，比照 `#tab-trip`/`#tab-japan` 既有的 `style="padding:0"` 寫法
- **已知限制（非本階段修補範圍）**：`.trip-main-content` 依賴 `body.trip-page` class 才會有 `height:100vh`+`overflow:hidden` 版面鎖定，但 `Layout.astro` 從未把此 class 加到 `<body>` 上，是全站既有、與本次改動無關的落差，導致 AI 對話框是「隨內容增高、捲動整個分頁」而非「固定視窗高度」，功能不受影響，詳見 PROJECT_ARCHITECTURE_V2.md 5.3 節
- **提交節奏**：分兩輪 commit+push（後端 API 一輪、前端 UI 一輪），皆已推送並確認成功
- **明確排除**：任何寫入工具（tools 參數不出現）、串流、桌面浮動視窗，皆遞延至階段 8 或後續優化

#### 自我驗收對照表

| 驗收項目 | 對應設計 | 結果 |
|---|---|---|
| d. 未帶 Authorization header 呼叫 API | 回 401 | ✅（本機 curl 驗證） |
| d. 帶假造/無效 token 呼叫 API | `getUser` 驗證失敗，回 401 | ✅（本機 curl 驗證） |
| e. 前端原始碼與已提交檔案搜尋不到 `ANTHROPIC_API_KEY` 的值 | 金鑰只讀取自後端 `import.meta.env.ANTHROPIC_API_KEY`，`git grep` 確認只出現在 `src/pages/api/ai-assistant.ts` | ✅ |
| c（程式碼面）401 判斷邏輯無遺漏 | email 嚴格比對 `adminEmail`，不符一律拒絕 | ✅（程式碼審查） |
| a. 管理員提問與實際行程/收藏資料相符，資料庫沒有的如實說沒有 | 使用者本人登入瀏覽器實測（例：問 Day 1 景點，正確回答「目前資料中沒有安排景點，只有住宿資訊」，未編造資料） | ✅ |
| b. 切換行程後提問，context 跟著換 | 使用者本人登入瀏覽器實測 | ✅ |
| c（實測）朋友帳號看不到 AI 分頁入口 | Sandbox 既有機制 | ✅ |

- **上線過程的一個插曲**：驗收 a 時第一次提問曾遇到 500 錯誤，函式日誌顯示 Anthropic `400 Your credit balance is too low`——這其實是好消息，代表 token 驗證、email 比對、context 組裝、呼叫 Anthropic API 整條流程都正常，只是帳戶額度不足；使用者儲值後重測即全數通過，不是程式碼或設定問題，過程中沒有修改任何程式碼
- **model 修正**：原始指示的 `claude-sonnet-4-6` 並非有效 model ID，已改為 `claude-sonnet-5`（commit `729ac7f`），三份文件同步更新

---

### ✅ V2 階段 8 第一批：AI 助手開放行程類寫入工具（2026-07-13，已結案）

- **背景**：V2 階段 7 的 AI 助手為純唯讀，本批開放四個「行程類」寫入工具，讓 AI 能直接依對話指令修改行程資料；delete 類與收藏類工具明確排除在本批之外，架構詳見 PROJECT_ARCHITECTURE_V2.md 5.2 節
- **Context 擴充**：`buildTripContext()` 的 `spots`/`days` 改為同時攜帶 `spot_id`/`day_id`（stage 7 為精簡只留名稱，本批工具需要精確定位，避免同名景點造成模糊比對）
- **四個工具（`src/pages/api/ai-assistant.ts`）**：
  - `add_spot`：`name`+`address` 必填，後端呼叫 Google Geocoding API（當時重用既有 `PUBLIC_GOOGLE_MAPS_KEY`；2026-12-19 起改用 `GOOGLE_MAPS_SERVER_KEY`，見「Google 地圖金鑰拆分」）換算 `lat`/`lng`/`place_id`；可選 `day_number`+`position`（1-based）同時排入某天，內部與 `reorder_day_spots` 共用同一個「整批重新編號 order_index」的 helper（`applyDaySpotOrder`）
  - `update_spot`：只更新有提供的欄位；改 `address` 會重新 geocode；執行前確認 `spot_id` 確實屬於目前 `tripId`（完整性檢查，防止模型幻覺 ID 誤寫其他行程）
  - `reorder_day_spots`：輸入的 `ordered_spot_ids` 必須與該天目前實際的 spot_id 集合完全一致（數量、成員都要對得上），對不上直接回工具錯誤，不做部分執行
  - `add_transport_route`：欄位對齊 V2 階段 6 任務一建立的 `spot_transport_routes` 表（`TripPlanner.astro` 既有 payload 寫法），執行前確認起訖點皆屬於目前行程
- **Anthropic tool-use 迴圈**：`stop_reason === 'tool_use'` 時執行工具、把 `tool_result`（含 `is_error`）附回訊息陣列再呼叫，上限 10 輪；超過上限仍未拿到最終文字，回報「操作過於複雜，請拆小」。每輪呼叫沿用既有 30 秒逾時
- **權限與安全**：寫入沿用查詢 context 同一支「請求者 token 的 client」，不使用 service role；由於本階段僅管理員能呼叫此 API（既有 401 gate 未變），RLS 的 `is_admin()` 一律放行，協作者權限完全不受影響
- **失敗如實回報**：每個工具執行後檢查受影響筆數，0 筆一律視為失敗（`{success:false, error}`），不得對 AI 或使用者謊報成功
- **前端未改動**：`AiAssistant.astro` 維持原樣，工具完全在後端執行，對話 UI 只顯示模型回覆的文字
- **本地驗證**：型別檢查（`astro check`）通過；`curl` 確認未帶/假 token 皆回 401（改動未破壞既有身分驗證）；`git grep` 確認 `ANTHROPIC_API_KEY` 只出現在後端檔案，`PUBLIC_GOOGLE_MAPS_KEY` 沿用既有前端變數未新增機密
- ⚠️ **已知風險**：10 輪迴圈 × 每輪最多 30 秒逾時，理論上限可能達數分鐘；若 Vercel 方案的 serverless function 逾時上限（Hobby 方案固定 10 秒）比這短，複雜多工具操作可能被 Vercel 中途砍斷而非我們自己回報「操作過於複雜」，這不是本次改動能解決的，待實測後視情況再討論對策

#### 自我驗收對照表

| 驗收項目 | 對應設計 | 結果 |
|---|---|---|
| 型別檢查無新增錯誤 | `astro check` | ✅ |
| 未帶/假 token 回 401 | 既有身分驗證未被破壞 | ✅（本機 curl 驗證） |
| 金鑰未外洩 | `git grep` 確認 `ANTHROPIC_API_KEY` 只在後端；`PUBLIC_GOOGLE_MAPS_KEY` 為既有前端變數，未新增機密 | ✅ |
| a.「幫我把已存在的景點加進 Day 1」→ 景點真實出現在行程，AI 回覆明確描述；行程分頁重整後可見 | 第一次實測用 `add_spot` 設計缺口失敗，修復後用新工具 `assign_spot_to_day` 重測 | ✅ 使用者實測通過（修復後） |
| b. 「把 Day 1 的順序倒過來」→ 順序真實改變 | `reorder_day_spots` | ✅ 使用者實測通過 |
| c. 「新增京都站到清水寺的巴士 20 分鐘」→ 交通查詢可見 | `add_transport_route` | ✅ 使用者實測通過 |
| d. 修改景點備註 → 生效 | `update_spot` | ✅ 使用者實測通過 |
| e. 對照 a-d 每項，資料庫實際狀態與 AI 宣稱一致（重整頁面驗證，不信對話文字） | 全部工具的 0 筆受影響檢查 | ✅ 全數確認 |

- **驗收 a 失敗記錄與修復（2026-07-13，commit `be4914e`）**：使用者實測時要求把「大國藥妝 國際通縣廳前店」(已存在於行程景點清單中)加進 Day 1。原始四工具設計有缺口:`add_spot` 只能新增全新景點(會產生重複資料)、`reorder_day_spots` 只能調整既有成員順序、不能新增成員,兩者之間沒有「把既有景點掛進某一天」的工具。**AI 的實際反應是正確的**:如實告知現有工具做不到、主動提出「用 add_spot 重新建立同名新景點」的替代方案並先詢問使用者是否要這樣做,而不是自行決定用不適合的工具硬做或憑空宣稱成功——系統提示裡「不確定就先確認、不要猜測執行」與「如實回報」在此發揮了預期效果,只是暴露了工具集本身不完整。已新增 `assign_spot_to_day` 工具補上此缺口(對應既有前端 `TripPlanner.astro` 的 `addSpotToDay()`/「從想去清單選擇」既有功能),重用既有的 `applyDaySpotOrder` 排序邏輯;若該景點已在該天則回報失敗而非重複加入。同時更新 `add_spot` 的工具說明與 system prompt,引導模型依「全新景點」或「已存在景點」正確選擇工具

---

### ✅ V2 階段 8 第二批：AI 助手開放收藏類工具與 delete_spot，階段 8 全部結案（2026-07-13）

- **背景**：V2 階段 8 第一批已開放行程類寫入工具，本批補齊剩下的 `delete_spot`（唯一的刪除工具）、`toggle_wishlist`/`update_wishlist_quantity`/`add_japan_item`（收藏類），完成後 V2 階段 8 全部結案
- **關鍵澄清（依現有程式碼校正任務描述）**：原始任務描述寫「toggle_wishlist / update_wishlist_quantity 操作管理員自己的願望清單列（user_id 為管理員）」，但查證 `JapanCollection.astro` 第 1370、1397 行既有寫法後發現：**管理員自己的願望清單狀態存在 `japan_items.owner_wishlist`/`owner_quantity` 兩個欄位本身**，不是寫入 `wishlist_items` 表（那張表是朋友/家人專用，有獨立的 `user_id`/`japan_item_id`/`quantity`，管理員的資料從來不會出現在裡面）。本批依實際 schema 實作，避免工具行為與既有 UI 顯示邏輯脫節
- **Context 擴充**：`japan_items` 補上 `item_id`（沿用批次一原則，工具需要 ID 才能精確定位）與解析後的 `category` 名稱；新增查詢 `japan_categories`，回傳 `categories` 陣列並建立 `categoryIdByName` lookup
- **四個工具（`src/pages/api/ai-assistant.ts`）**：
  - `delete_spot`：唯一的刪除工具，執行前確認 `spot_id` 屬於目前行程，成功訊息固定含「已刪除，若為誤刪需手動重建」。⚠️ **確認流程屬提示詞層級的行為約束，非程式碼層級強制擋修**——規則寫在 system prompt 與工具 description：只有使用者明確點名要刪除某景點才可考慮呼叫，呼叫前必須先文字複述景點名稱與所屬行程並等待使用者在下一則訊息明確確認；程式碼本身不會技術性阻止模型提前呼叫，完全仰賴模型對提示詞的遵循程度
  - `toggle_wishlist`：`japan_items.update({ owner_wishlist, owner_quantity: 1 })`，勾選與取消皆重置數量為 1，完全比照既有手動 UI 行為
  - `update_wishlist_quantity`：`japan_items.update({ owner_quantity })`，比照既有手動 UI
  - `add_japan_item`：欄位對齊既有 `itemData`（`name`/`note`/`image_url`/`category_id`/`trip_id`）；AI 無法上傳圖片，`image_url` 固定 null；`scope` 省略時預設歸屬目前行程，需明確指定 `general` 才存進一般收藏
- **System prompt 增補**：`japan_items` 的 `scope` 語意說明（`general`=一般收藏、`trip`=歸屬目前行程）；`delete_spot` 的確認流程規則
- **本地驗證**：型別檢查（`astro check`）通過；`curl` 確認未帶/假 token 皆回 401；`git grep` 確認 `ANTHROPIC_API_KEY` 只在後端
- **前端未改動**：`AiAssistant.astro` 維持原樣

#### 自我驗收對照表

| 驗收項目 | 對應設計 | 結果 |
|---|---|---|
| 型別檢查無新增錯誤 | `astro check` | ✅ |
| 未帶/假 token 回 401 | 既有身分驗證未被破壞 | ✅（本機 curl 驗證） |
| a. 刪除流程：要求刪除 → AI 複述並要求確認 → 未確認不執行 → 確認後才真刪 | `delete_spot` + system prompt 確認規則 | ✅ 使用者實測通過 |
| b. 「把 XX 加進願望清單、數量 2」→ 收藏分頁重整後如實反映 | `toggle_wishlist` + `update_wishlist_quantity` | ✅ 使用者實測通過 |
| c. 新增收藏品指定行程 → 收藏分頁重整後帶行程徽章出現 | `add_japan_item`（scope=trip） | ✅ 使用者實測通過 |
| d. 每項以頁面重整後的實際狀態為準核對 | 全部工具的 0 筆受影響檢查 | ✅ 全數確認 |

---

### ✅ V2 階段 9 第一個任務：/japan、/travel 正式退役（2026-07-13，已結案）

- **前提**：使用者已明確確認 `/japan`、`/travel` 功能已全數遷移至 `/trip` 並穩定運行多個階段（V2 階段 1-8），同意正式退役
- **`astro.config.mjs`**：新增 `redirects: { '/japan': '/trip', '/travel': '/trip' }`，字串簡寫預設 301 永久轉址
- **封存**：`src/pages/japan.astro`、`src/pages/travel.astro` 以 `git mv` 搬移至 `src/_archived/`（不刪除，保留至階段 9 收尾批次）；因 `src/_archived/` 與 `src/pages/` 同層，檔案內既有的 `../layouts/`、`../lib/`、`../styles/` 相對路徑深度不變，未修改任何 import；frontmatter 開頭加封存說明註解
- **連結盤點**：全站 grep `/japan`、`/travel` 後，唯一需要更新的活連結是 `src/components/CardSection.astro` 首頁「旅行地圖」卡片子選單（第 67-69 行），把 `href="/travel"`、`href="/japan"` 改成 `href="/trip"`；其餘出現的字串皆是兩個封存檔**自己內部**的邏輯（OAuth `redirectTo`、登入 `from` 參數），封存後不再是路由、屬死碼，未修改
- ⚠️ **副作用告知**：改完後首頁子選單三個連結全部導向同一個 `/trip`（僅文字標籤不同），是忠實執行「連結改指 /trip」的必然結果；選單本身瘦身（例如砍成一個連結）屬介面重新設計，不在本次範圍，留待後續清理批次評估
- **本地驗證**：`astro check` 無新增錯誤（封存檔沿用原有既存警告，非新增）；`curl` 確認 `http://localhost:4321/japan`、`/travel` 皆回 301 且 `location: /trip`；瀏覽器確認首頁子選單三個連結皆為 `/trip`；`/trip` 本身功能不受影響
- **文件同步**：`CLAUDE.md` 的「凍結頁面」規則改寫為退役說明；`PROJECT_ARCHITECTURE.md` 目錄結構圖同步移除 `japan.astro`/`travel.astro` 於 `src/pages/` 的條目、新增 `src/_archived/` 區塊（順帶補上先前遺漏的 `ai-assistant.ts`/`AiAssistant.astro` 條目）

#### 自我驗收對照表

| 驗收項目 | 對應設計 | 結果 |
|---|---|---|
| 型別檢查無新增錯誤 | `astro check` | ✅ |
| 本機 `/japan`、`/travel` 皆 301 轉址 `/trip` | `astro.config.mjs` redirects | ✅（本機 curl 驗證） |
| 首頁子選單三個連結皆為 `/trip` | `CardSection.astro` href 更新 | ✅（本機瀏覽器驗證） |
| `/trip` 本身功能不受影響 | 轉址設定不影響既有路由 | ✅（本機瀏覽器驗證） |
| a. 正式站 `/japan`、`/travel` 網址轉址（登入、未登入各一次） | Vercel 部署後實測 | ✅ 使用者實測通過 |
| b. 首頁各處入口點擊皆到 `/trip`，全站無殘留舊連結 | 同上 | ✅ 使用者實測通過 |
| c. `/trip` 全功能抽測正常 | 同上 | ✅ 使用者實測通過 |

---

### ✅ 地鐵圖新增刪除功能（2026-07-13，已結案，非分階段任務，使用者臨時追加需求）

- **背景**：「資源」子分頁的地鐵圖（V2 階段 5 任務二）原本只有管理員上傳功能，沒有刪除功能，使用者測完階段 9 第一個任務後提出這個小需求
- **執行前確認**：`travel_subway_maps` 的 RLS 早已就緒——`travel_subway_maps_admin_all` 是 `FOR ALL`（涵蓋 SELECT/INSERT/UPDATE/DELETE）鎖管理員 email 的既有政策，DELETE 本來就被允許，只是前端從未做過對應按鈕，**本次不需要任何 SQL/RLS 變更**
- **實作（`TripPlanner.astro`）**：完全比照既有「優惠券刪除」模式——`renderSubwayGroups()` 每張圖新增 `admin-only` 垃圾桶按鈕（`.subway-map-admin-actions`），點擊 `confirm()` 後 `.delete().eq('id', id).select()`，檢查受影響筆數為 0 時明確提示失敗，成功後更新本地快取、重繪、`showToast()`、`triggerBuildWebhook()`；按鈕點擊 `stopPropagation()` 避免誤觸底下景點放大檢視的 lightbox
- **明確不做的事（比照既有慣例維持一致性）**：不刪除 Storage 裡的圖片檔（比照 `travel_coupons`/`post_images` 既有孤兒檔案慣例，不引入新清理邏輯）；不處理 `trip_subway_categories`（該表以 `trip_id`+分類名稱關聯，非外鍵指向 `travel_subway_maps.id`，刪除單張圖片不影響任何行程的分類關聯設定）
- **本地驗證**：`astro check` 無新增錯誤；瀏覽器強制顯示 `admin-only` 元素後確認按鈕外觀與位置正確、`confirm()` 對話框正確跳出（stub 攔截確認訊息文字無誤）、點擊不觸發底下的 lightbox 放大
- **上線後回報 bug 與修復（2026-07-13，commit `0f1584e`）**：使用者實測反映垃圾桶「時而出現、時而消失」。**根因**：`renderSubwayGroups()`（以及既有的 `renderCoupons()`）的 admin-only 刪除按鈕容器寫死 `style="display: none"`，只靠登入當下一次性的全域 `updateAuthUI()` 的 `.admin-only` 掃描補上顯示；但這兩個函式會在切換分類、切換行程、上傳/刪除後反覆重新產生 `innerHTML`，每次重繪都會把 style 重置回 `display:none`，且不會有任何後續動作再次觸發全域掃描，導致按鈕「重繪後就消失、只有剛登入那一刻曾經短暫出現過」。修法比照 `JapanCollection.astro` 既有同類重繪函式（第 921 行）的寫法，直接在樣板字串內插入當下的 `isAdminUser` 狀態（`style="display: ${isAdminUser ? 'flex' : 'none'}"`），不再依賴外部單次全域補丁；優惠券刪除按鈕原本就有同樣的潛在問題（只是尚未被注意到，因為 `renderCoupons()` 平常重繪頻率較低），一併修正，避免同一根因的 bug 只修一半

#### 自我驗收對照表

| 驗收項目 | 對應設計 | 結果 |
|---|---|---|
| 型別檢查無新增錯誤 | `astro check` | ✅ |
| 刪除按鈕外觀、位置、confirm() 觸發正常 | 本機瀏覽器強制顯示驗證 | ✅ |
| 點擊刪除按鈕不誤觸景點放大檢視 | `stopPropagation()` | ✅（本機驗證） |
| 垃圾桶按鈕在切換分類/行程/上傳/刪除後仍持續顯示，不再消失 | `isAdminUser` 直接插入樣板（commit `0f1584e`） | ✅ 使用者實測通過 |
| 優惠券刪除按鈕同一根因修復，行為一致 | 同上 | ✅ 使用者實測通過 |
| 管理員上傳測試圖 → 刪除 → 重整後確認資料庫真的消失 | 使用者以真實管理員帳號實測 | ✅ 使用者實測通過 |
| 非管理員身分看不到刪除按鈕 | 使用者實測 | ✅ 使用者實測通過 |

---

### 🔶 V2 階段 9 核心任務：Supabase 瀏覽器端由 CDN 動態注入改為 npm 打包（進行中，四波執行）

- **背景**：CDN 動態注入是歷史上 modulepreload 錯誤、版本浮動、多實例、race condition（含 Heisenbug 登入異常）等一整類問題的共同根源；改由 `@supabase/supabase-js`（npm 套件，SSR 端 `src/lib/supabase-client.ts` 已在用）打包後，版本由 `package-lock.json` 鎖死、載入時序交給 Vite，結構性消除這類問題
- **鐵律**（貫穿四波）：純機械轉換，不改任何業務邏輯/函式內容/事件流程；`/trip` 單一入口架構與子元件事件接收端完全不動；Heisenbug 診斷碼（`logAuth` 與所有 `[DEBUG-HEISENBUG]` 呼叫點）原樣保留；每波獨立 commit+push，使用者以 **DevTools 全程關閉**的方式實測登入（歷史觸發條件），異常立刻停下取 `sessionStorage.__auth_debug_log` 回報，不自行往下修
- **四波規劃**：① `trip.astro`（本次執行）② 逐頁轉換其餘消費 CDN 的頁面 ③ 拆除 `Layout.astro` CDN 注入 + `astro.config.mjs` modulepreload 移除 plugin ④ 浸泡一至兩週無異常後結案，改寫 `PROJECT_ARCHITECTURE.md`/`CLAUDE.md` 對應規則

#### ✅ 第一波：`trip.astro`（已結案）

- 新增 `src/lib/supabase-browser.js`：模組層級單例，`import { createClient } from '@supabase/supabase-js'`，內部讀 `import.meta.env.PUBLIC_SUPABASE_URL`/`PUBLIC_SUPABASE_ANON_KEY`，匯出 `getSupabaseBrowserClient()`
- `trip.astro`：移除 `<script define:vars={...} is:inline>` 橋接區塊（其存在理由是讓不經 Vite 打包的 `is:inline` script 拿到值，改為 npm 匯入後不再需要）；主要 Heisenbug 診斷 `<script>`（本來就非 `is:inline`/`define:vars`，已經過 Vite 打包）改為直接 `import` 該模組 + 直讀 `import.meta.env.PUBLIC_ADMIN_EMAIL`；`waitForSupabase()` 輪詢 CDN 就緒的邏輯整段移除，改為直接呼叫 `getSupabaseBrowserClient()`
- 子元件（`TripPlanner.astro`/`JapanCollection.astro`/`AiAssistant.astro`）完全不動，接收 `window.sharedSupabase`/`auth-state-changed`/`window.__latestAuthState` 的方式不變

- **本地驗證（commit `54f4548`）**：`astro check` 無新增錯誤（既有 baseline 錯誤不變）；瀏覽器確認 `window.sharedSupabase` 正確建立且帶完整 `auth` 方法、`auth-state-changed`/`__latestAuthState` 序列與改動前一致、無 console 錯誤、Supabase 改由 `node_modules`（非 CDN jsdelivr）載入
- **Fable 覆核（commit `54f4548`，2026-07-13）**：逐項覆核機械性、事件流程、Heisenbug 診斷碼、新模組正確性、script 標籤是否真的經 Vite 處理、賦值時機提早是否引入新 race condition，**六項全數 PASS**；並實際跑 `astro build` 讀取產出的 client chunk，確認 `import.meta.env.PUBLIC_*` 確實在 build time 被正確替換為真實值（非只是「dev 環境剛好沒報錯」）
  - **發現並已修復的問題（commit `11234f1`）**：`package-lock.json` 原鎖定 `@supabase/supabase-js@2.105.4`，與先前 CDN 特地凍結、驗證過的 `2.110.2` 不一致——這正是當初凍結想排除的「SDK 版本自行變動」變數，若不修，之後的登入測試會多一個版本差異的干擾因素。已取得使用者明確同意（依安全紅線，依賴版本變更須先問），將 `package.json` 改為確切版號 `2.110.2`（不浮動），重新 `npm install` 更新 `package-lock.json`，使這次遷移真正做到「版本中性」，本機重新驗證（`astro check`、瀏覽器 `window.sharedSupabase`/`__latestAuthState`）皆正常
  - **記錄供第二波參考的潛在陷阱**：`TripPlanner.astro:875` 讀取 `window.__ADMIN_EMAIL__`，目前只靠 `JapanCollection.astro` 的 `define:vars` 橋接還在運作才沒有壞掉（trip.astro 自己的橋接已在本波移除）。第二波若把 `JapanCollection.astro` 也轉換為 npm 匯入、順手移除它的橋接，**必須在同一個 commit 內一併把 `TripPlanner.astro` 這處讀取改掉**，否則管理員身分判斷會靜默退化成空字串
  - 兩份 SDK 並存的過渡期現象（`/trip` 頁面本身仍會下載 Layout.astro 注入的 CDN 版本，但完全未被使用；其餘尚未轉換的頁面仍在跑 CDN 版本）：功能上相容，預期在第三波拆除 CDN 注入後消失，非本波需要處理的問題

#### 自我驗收對照表（第一波）

| 驗收項目 | 對應設計 | 結果 |
|---|---|---|
| diff 只觸碰載入機制，事件流程/診斷碼逐行比對一致 | Fable 覆核（見上） | ✅ |
| 型別檢查無新增錯誤 | `astro check` | ✅ |
| `window.sharedSupabase` 正確建立、auth 事件序列正常 | 本機瀏覽器驗證 | ✅ |
| SDK 版本與先前凍結的 CDN 版本一致（2.110.2） | Fable 覆核發現版本落差後修復 | ✅（commit `11234f1`） |
| 正式站登入實測（DevTools 全程關閉，對照歷史觸發條件） | 使用者操作 | ✅ 使用者實測通過 |

#### ✅ 第二波：其餘頁面轉為 npm 匯入（已結案）

- **全域盤點結果（與任務原先預期清單有出入）**：Grep 全站 `window._supabaseCreateClient`/`supabase-ready`/`waitForSupabase` 後，真正消費 CDN 就緒信號的頁面只有 4 個：`Welcome.astro`（首頁）、`admin.astro`、`ledger.astro`、`polaroid.astro`；`src/_archived/` 內的封存檔依規則跳過
- **重要發現**：`posts/[id].astro`、`posts/index.astro`、`quotes/index.astro` 完全沒有出現在盤點結果——查證後這三個頁面（含 client-side script）本來就直接 `import { supabase } from '../../lib/supabase-client'`（SSR 端既有模組），從來沒有走過 CDN，不在本次遷移範圍內，任務原先列的「posts/[id]」是誤植，本波不動這三個檔案
- **轉換模式**：4 個檔案皆為單一 `<script define:vars={{ supabaseUrl, supabaseAnonKey[, adminEmail] }}>` 標籤、內含該頁全部 client-side 邏輯；移除 `define:vars` 屬性（變成一般 script，經 Vite 打包）、script 內加 `import { getSupabaseBrowserClient } from '../lib/supabase-browser.js'`、移除 CDN 等待邏輯改呼叫 `getSupabaseBrowserClient()`；`ledger.astro` 的 `adminEmail` 改直讀 `import.meta.env.PUBLIC_ADMIN_EMAIL`；其餘業務邏輯一行不動
- 每個檔案獨立 commit，四個都完成後送 Fable 覆核，通過才請使用者於 DevTools 全程關閉狀態下逐頁實測登入相關功能

- **實作完成（commit `cedc22d` Welcome.astro、`c67eec7` admin.astro、`6b0f779` ledger.astro、`3dd4150` polaroid.astro）**：四個檔案皆為單一 `define:vars` script 內含全部業務邏輯的結構；轉換手法與盤點時預期一致，`ledger.astro` 的 `adminEmail` 改直讀 `import.meta.env.PUBLIC_ADMIN_EMAIL ?? ''`。每個檔案本機皆驗證：`astro check` 無新增錯誤、瀏覽器無 console 錯誤、頁面行為與改動前一致（首頁狀態小工具正常渲染、`/admin` 未登入正確顯示登入表單、`/ledger` 未登入正確導向 `/login?from=/ledger`、`/polaroid` 正常渲染）
- **Fable 覆核（涵蓋四個 commit，2026-07-13）**：七項檢查（機械性、業務邏輯逐行比對、無殘留參照、`ledger.astro` 的 `adminEmail` 讀取方式、跨頁全域變數依賴排查、相對路徑正確性、`astro build` 產出檢查）**全數 PASS**；額外確認這四個頁面都不依賴 `window.__ADMIN_EMAIL__`/`__SUPABASE_URL__`/`__SUPABASE_ANON_KEY__`（那是 trip.astro/JapanCollection.astro 專用的橋接，彼此獨立無交叉依賴）
  - **非阻塞性觀察（記錄供第三波參考，不需現在處理）**：目前全站（除 `src/_archived/` 內的封存頁）已沒有任何頁面消費 `window._supabaseCreateClient`，`Layout.astro` 的 CDN 注入變成純粹的多餘流量，預期第三波拆除後消失；`src/lib/supabase-client.ts`（SSR/`login.astro`/`posts`/`quotes` 用）與新的 `src/lib/supabase-browser.js` 是兩支獨立的 client 單例，目前沒有任何頁面兩者都用，暫不需要合併，留待未來評估
- **整體結論**：安全，可進行四個頁面的正式站登入實測

#### 自我驗收對照表（第二波）

| 驗收項目 | 對應設計 | 結果 |
|---|---|---|
| 全域盤點完成，確認實際只有 4 個頁面消費 CDN | grep 全站 | ✅ |
| 四個檔案 diff 皆只觸碰載入機制，業務邏輯逐行比對一致 | Fable 覆核（見上） | ✅ |
| 型別檢查無新增錯誤 | `astro check` × 4 | ✅ |
| 本機瀏覽器驗證四頁皆無 console 錯誤、既有行為不變 | 本機驗證 | ✅ |
| 四頁皆不依賴 trip.astro 專用的 `window.__ADMIN_EMAIL__` 等全域變數 | Fable 覆核 | ✅ |
| 正式站四頁登入相關功能實測（DevTools 全程關閉） | 使用者操作 | ✅ 使用者實測通過 |

#### ✅ 第三波：拆除 CDN 基礎設施（已結案，風險最高的一波）

- **範圍**：`Layout.astro` 的 CDN 注入 `<script is:inline>`、`astro.config.mjs` 的 `remove-modulepreload` plugin 與 `optimizeDeps.exclude`、`TripPlanner.astro`/`JapanCollection.astro` 兩個 `/trip` 子元件內殘留的 `waitForSharedSupabase` 輪詢
- **關鍵發現（影響拆分方式）**：`TripPlanner.astro` 第 875 行讀 `window.__ADMIN_EMAIL__`，但這個值從未由 `TripPlanner.astro` 自己的 `define:vars` 提供，完全依賴 `JapanCollection.astro` 的橋接先執行過——這是遷移前就存在的脆弱跨元件全域變數耦合（第一波 Fable 覆核已預先示警）。若只改 `JapanCollection.astro` 拿掉橋接，`TripPlanner.astro` 的管理員判斷會靜默壞掉。**兩個檔案必須同一個 commit 一起修**，`TripPlanner.astro` 順勢改為直接讀 `import.meta.env.PUBLIC_ADMIN_EMAIL`，徹底擺脫這個依賴
- **另一發現**：兩個檔案的 `define:vars` 內都夾帶 `supabaseUrl`/`supabaseAnonKey`，但兩者在各自的業務邏輯裡從未被實際使用（死變數，推測是更早期直接 `createClient` 寫法留下的殘骸），移除時一併清掉
- **決策**：`vite.build.modulePreload` 設定與 `trip.astro` 本身的 `window.sharedSupabase = ...` 賦值本波皆不動，降低風險、避免擴大範圍
- **提交拆分**：Commit 1（`Layout.astro` + `astro.config.mjs`）、Commit 2（`JapanCollection.astro` + `TripPlanner.astro`，因上述耦合必須同批）

- **實作完成**：
  - **Commit `ef5c436`**：`Layout.astro` 刪除 CDN 注入 `<script is:inline>`（與同檔案的 SW 清除、下拉重新整理兩段腳本無關，未受影響）；`astro.config.mjs` 移除 `remove-modulepreload` plugin 與 `optimizeDeps.exclude`，`vite.build.modulePreload` 保留不動
  - **Commit `b9bcde6`**：`JapanCollection.astro`/`TripPlanner.astro` 移除 `define:vars`/`is:inline`，改直接 `import getSupabaseBrowserClient`；修復跨檔案耦合——`TripPlanner.astro` 原本讀 `window.__ADMIN_EMAIL__` 但自己從未設定過這個全域變數，完全依賴 `JapanCollection.astro` 的橋接先執行過（第一波 Fable 覆核已預先示警），兩檔案改為各自獨立讀 `import.meta.env.PUBLIC_ADMIN_EMAIL`，徹底解除依賴；兩檔案內未使用的死變數 `supabaseUrl`/`supabaseAnonKey` 一併移除；`TripPlanner.astro` 的 `mapsKey` 同步改直讀 `import.meta.env.PUBLIC_GOOGLE_MAPS_KEY`
  - 本機驗證：`astro check` 無新增錯誤；`/trip` 行程與收藏兩分頁資料正常抓取、Google Maps 正常初始化、無 console 錯誤、無 CDN 請求
- **Fable 覆核（涵蓋兩個 commit，2026-07-13）**：七項檢查**全數 PASS**，額外做了 `astro build` 產出檢查確認 `trip.astro`/`TripPlanner`/`JapanCollection` 三者都 import 同一個 `supabase-browser` chunk（共用同一個 client 單例，無多實例風險）；`auth-state-changed`/`__latestAuthState` 事件機制逐行比對位置與內容完全一致，且因為 `waitForSharedSupabase` 這個唯一的前置 `await` 被移除，監聽器綁定時機反而變得比之前更早（race condition 防護只有變強，沒有變弱）
- **Fable 提出的非阻塞觀察**：
  1. `trip.astro` 第 128 行 `window.sharedSupabase = getSupabaseBrowserClient();` 目前已無任何讀者（死賦值），留待第四波或未來清理批次移除
  2. `src/pages/quotes/index.astro` 仍有一組**自成一體**的 `window.__ADMIN_EMAIL__` 橋接（設定與讀取都在同一檔案內，走既有的 `supabase-client.ts`，從未依賴本次移除的 CDN 注入），不在本波範圍，非阻塞
  3. **文件同步的時機提醒**：Fable 指出 `CLAUDE.md`、`PROJECT_ARCHITECTURE.md` 目前仍描述已被本波刪除的 CDN 注入機制與規則（例如 `CLAUDE.md` 的「不可改為直接 import CDN URL」硬性規則）。這是刻意的——任務設計把「文件改寫為 npm 架構說明」明確排在第四波（浸泡一至兩週確認穩定後），現在改寫言之過早；但為避免浸泡期間有人依賴這些已經過時的規則做出錯誤判斷，待與使用者確認是否需要在第四波之前先做「不算數的過渡性澄清」（不改變規則本身，只加註記說明目前正在遷移中、機制已變更）
- **整體結論**：安全，可進行**全站**登入回歸測試（每一頁、三種身分）

#### 自我驗收對照表（第三波）

| 驗收項目 | 對應設計 | 結果 |
|---|---|---|
| 全站無殘留 CDN 消費點（`window._supabaseCreateClient`/`supabase-ready`） | Fable 覆核 grep 全站 | ✅ |
| `Layout.astro` 刪除範圍精確，未動到 SW 清除/下拉重新整理 | Fable 覆核 | ✅ |
| `adminEmail` 跨檔案耦合修復正確，兩處比對邏輯不變 | Fable 覆核 | ✅ |
| 業務邏輯逐行比對完全一致 | Fable 覆核（含 diff 逐行核對） | ✅ |
| 死變數（`supabaseUrl`/`supabaseAnonKey`）確認真的未使用 | Fable 覆核 | ✅ |
| `auth-state-changed`/`__latestAuthState` 事件機制位置與內容不變 | Fable 覆核 | ✅ |
| `astro build` 產出檢查（含三元件共用同一 client 單例） | Fable 覆核 | ✅ |
| 全站登入回歸測試（每一頁、三種身分，DevTools 全程關閉） | 使用者操作 | ✅ 使用者實測通過（另發現一項與遷移無關的既有權限漏洞，見下方獨立章節，已修復） |

---

### ✅ 既有安全漏洞修復：polaroid.astro 權限判斷（2026-07-13，V2 階段 9 全站回歸測試時發現，已結案）

- **背景**：使用者執行 V2 階段 9 第三波的全站登入回歸測試時，發現白名單朋友帳號能編輯、刪除 `/polaroid` 的底片日記內容
- **確認與本次遷移無關**：比對第二波 `polaroid.astro` 的實際 commit diff（`3dd4150`），只動了取得 supabase client 的那幾行，完全沒有碰任何權限判斷邏輯，確認是遷移前就存在的既有漏洞
- **根因（頁面層）**：`checkAuth()` 只檢查「是否有登入 session」就設 `isAdmin = true`，從未比對登入者 email 是否為管理員本人——與 2026-07-11 修復 `posts`/`quotes`/`transactions`/`japan_items` 時的同一類舊模式，`SECURITY_AUDIT.md` 當時已將 `daily` 表列為已知但優先度標記 LOW 的未修復項目，這次全站回歸測試意外把它重新浮上來
- **根因（資料庫層，使用者提供 `pg_policies` 查詢結果確認）**：`daily` 表的 INSERT/UPDATE/DELETE 政策雖命名為「admin」，實際條件只寫 `auth.role() = 'authenticated'::text`，任何登入帳號都符合，資料庫層本身也沒有擋下非管理員的寫入，是真正能寫入成功的漏洞，不是前端誤導的假象
- **修復（commit `74a3fcb`，頁面層）**：`isAdmin` 改為嚴格比對 `session.user.email === adminEmail`；新增/刪除按鈕的 `onclick` handler 額外加 `if (!isAdmin) return;`（不只靠隱藏按鈕擋，比照 `japan_items` 曾經的委派事件繞過教訓）
- **修復（資料庫層，使用者於 Supabase SQL Editor 執行）**：沿用既有 `public.is_admin()` 輔助函式（重用 2026-07-11 建立的函式，未新建），`ALTER POLICY` 修正 INSERT 的 `WITH CHECK`、UPDATE 的 `USING`/`WITH CHECK`、DELETE 的 `USING` 為 `public.is_admin()`；SELECT（公開可讀）維持不動，符合頁面本來就公開的設計
- **文件同步**：`SECURITY_AUDIT.md` 的 `daily` 列與「authenticated 被當成 admin」清單同步標記為已修復（比照既有 `posts`/`quotes` 等的刪除線標記慣例）

#### 自我驗收對照表

| 驗收項目 | 對應設計 | 結果 |
|---|---|---|
| 確認漏洞與 CDN 遷移無關 | 比對 commit `3dd4150` diff | ✅ |
| 頁面層 `isAdmin` 改為嚴格 email 比對 | commit `74a3fcb` | ✅ |
| 寫入 handler 加 `isAdmin` 檢查，不只靠隱藏按鈕 | commit `74a3fcb` | ✅ |
| 資料庫層確認實際漏洞（非前端誤判） | 使用者提供 `pg_policies` 查詢結果 | ✅ |
| 資料庫層 RLS 修復為 `is_admin()` | 使用者於 Supabase SQL Editor 執行，回報成功 | ✅ |
| `SECURITY_AUDIT.md` 同步更新 | 本輪文件同步 | ✅ |

---

### 🔶 V2 階段 9 最終任務（O3）：清空歷史遺留（已完成，僅餘 Heisenbug 兩項待浸泡期滿後獨立處理）

- **範圍調整聲明**：使用者下達任務時指示調整：「Heisenbug 診斷碼移除」與「Heisenbug 案結案記錄」本輪不做（浸泡期未滿），留待浸泡期滿（一至兩週）後以獨立小任務處理；其餘項目全部執行。本輪結束後 V2 階段表第 9 列標記為 🔶（僅餘浸泡期收尾）而非全 ✅
- **檔案刪除批次（commit `d63ceaf`，使用者逐項核准後執行）**：
  - `src/_archived/japan.astro`、`travel.astro`（已退役頁面，原網址已 301 轉址 `/trip`）
  - `PROJECT_NOTES.md`（自行標註已於 2026-07 廢棄的舊版說明書）
  - 根目錄 9 個除錯遺留：`check-console.cjs`、`check-dom.cjs`、`check-duplicates.cjs`、`check-mutations.cjs`、`verify-css-fix.cjs`、`verify-modals.cjs`、`dev_server.log`、`dev_server2.log`、`dev_server3.log`
  - 額外發現並經使用者確認一併清除：`test_diagnose.js`（同類除錯 stub，命名不符原清單規則）、`.CLAUDE.md.swp`（未追蹤的 vim 暫存檔）
  - `.gitignore` 補上 `*.log`，避免未來再度誤入版控
  - 本機驗證：`astro check` 無新增錯誤；`/trip`、`/japan`（轉址）皆正常運作無 console 錯誤
- **資料庫遺留欄位（讀寫皆由使用者於 Supabase 執行，不可逆操作慣例，已完成）**：
  - 程式碼面已確認 `spots.category`/`spots.icon`（被 `spot_type_id`/`spot_subtype_id` 取代）、`travel_subway_maps.trip_id`（被 `trip_subway_categories` 取代）全站皆無讀寫引用
  - 唯讀確認 SQL 結果（`spots.category`/`spots.icon` 資料分佈）：`購物/🛍️` 1 筆、`景點/⛩️` 1 筆、`景點/🎡` 1 筆、`景點/📍`（文件記載的預設值）113 筆——絕大多數確為預設值，僅 3 筆非預設組合，但程式碼面已確認全站無任何讀寫路徑會用到這兩欄，此 3 筆歷史資料不影響任何現行功能
  - 使用者已於 Supabase SQL Editor 執行 `ALTER TABLE ... DROP COLUMN`，三欄（`spots.category`、`spots.icon`、`travel_subway_maps.trip_id`）皆一併執行成功，欄位已刪除
- **Modal/CSS 命名稽核（commit `8d713f9`）**：CLAUDE.md 的前綴隔離規則限定「多元件共存頁面」，全站只有 `/trip`（`TripPlanner.astro`+`JapanCollection.astro`）符合。盤點結果：容器層級已正確做前綴隔離；內層按鈕/標題 ID 本身沒有前綴，但目前彼此巧合不重複、無實際衝突；`JapanCollection.astro` 內部發現一處不一致——`item-modal` 的關閉按鈕用泛用 ID `btn-modal-close`，同檔案的 `collect-modal` 卻有專屬的 `btn-collect-modal-close`。已改為 `btn-item-modal-close`（比照既有慣例），同步更新對應 `getElementById` 呼叫點。**刻意不做**全站 Modal ID 大規模重新命名（`TripPlanner.astro`/`JapanCollection.astro` 皆為高風險大檔案，目前無實際衝突，重新命名的手滑風險大於預防性補前綴的效益），若未來需要全面補齊前綴另立任務處理
- **明確排除本輪**：`[DEBUG-HEISENBUG]` 診斷碼與 Heisenbug 案結案記錄（浸泡期未滿）

#### 自我驗收對照表

| 驗收項目 | 對應設計 | 結果 |
|---|---|---|
| 檔案刪除清單經使用者逐項核准 | 本輪文件呈現的清單 | ✅ |
| 檔案刪除後型別檢查與 `/trip`/`/japan` 功能正常 | 本機驗證 | ✅ |
| 資料庫遺留欄位程式碼面確認無引用 | grep 全站 | ✅ |
| 資料庫欄位刪除，使用者確認執行成功 | 唯讀確認 SQL + 刪除 SQL，三欄皆執行成功 | ✅ |
| Modal 命名稽核完成，範圍內修正已驗證 | 本機瀏覽器實測開關 modal | ✅ |
| V2 階段表第 9 列標記為 🔶（非全 ✅） | `PROJECT_ARCHITECTURE_V2.md` | ✅ |

---

### ✅ Heisenbug 診斷碼移除 + 案件結案（2026-07-16，O3 浸泡期滿後的獨立任務）

- **執行前確認**：使用者反映先前一輪「移除 Heisenbug 診斷碼」的任務，GitHub 上 `trip.astro` 仍有 10 處 `[DEBUG-HEISENBUG]` 標記與 `logAuth` 函式，文件也未更新。查證 `git log --all` 只找到插入診斷碼的 commit（`5724f31`）與第一輪時序診斷結論的文件 commit（`8cd1111`），**沒有任何移除診斷碼的 commit**；`git status` 確認工作區乾淨、無未提交的殘留變更。可確認的事實是：程式碼與文件都停在「診斷碼仍在線上」的狀態，前一輪任務並未在此專案留下任何 commit 痕跡（是完全沒執行，或在別的情境執行但沒有落地到這個 repo，本任務無法從這個 repo 的歷史判斷；可確定的是「未 commit/push」違反 CLAUDE.md 的部署規則，故本次重新完整執行一次）
- **移除範圍**：`src/pages/trip.astro` 的 `logAuth` 函式定義（含其 catch 區塊內的診斷註解）與全部 9 處呼叫點（page-load 基準點、`onAuthStateChange` 進入點、清 hash 前、SIGNED_IN/SIGNED_OUT 廣播前、`getSession` 返回後、手動廣播 INITIAL_SESSION 前、init 例外 catch），共 10 處 `[DEBUG-HEISENBUG]` 標記全數移除
- **邏輯完整性**：移除後 `onAuthStateChange` callback、`getSession` 初始化、`auth-state-changed` 事件廣播、`window.__latestAuthState` 快照賦值等所有實際邏輯行**逐行保留、順序未變**，只移除診斷專用的函式定義與呼叫敘述；全站搜尋 `DEBUG-HEISENBUG`/`logAuth`/`__auth_debug_log` 確認歸零
- **案件結案結論**：詳見上方「Heisenbug 案結案」章節，結案基礎為「兩嫌犯已排除 + 可疑溫床（CDN 浮動版本）已隨 npm 遷移根除 + 兩輪浸泡期均未再現」，**非**「定案根因並修復」；若未來再現需重新插入診斷碼取證
- **文件同步**：`PROJECT_PROGRESS.md`（本節 + 上方 Heisenbug 案結案章節 + 待辦清單第 1、11 項）、`PROJECT_ARCHITECTURE_V2.md`（階段 2.5、階段 9 兩列改 ✅，九、已完成項目總覽新增結案記錄）、`CLAUDE.md`（移除 CDN 過渡性註記，改寫為 npm 架構的正式硬性規則）三份文件同步更新

#### 自我驗收對照表

| 驗收項目 | 對應設計 | 結果 |
|---|---|---|
| 確認前一輪是否曾 commit/push | `git log --all`/`git status` 查證 | ✅ 確認未曾提交，本輪重新完整執行 |
| 全站搜尋不到 `DEBUG-HEISENBUG` | `grep -rn` src/ 全目錄 | ✅ |
| `onAuthStateChange` 事件流程與移除前一致 | 逐行比對移除前後程式碼 | ✅ |
| 未改動任何登入邏輯 | diff 僅刪除診斷相關行 | ✅ |
| PROJECT_PROGRESS.md 案結案 + 待辦更新 | 本輪文件同步 | ✅ |
| PROJECT_ARCHITECTURE_V2.md 階段 2.5、9 皆 ✅ | 本輪文件同步 | ✅ |
| CLAUDE.md 過渡性註記清除 | 本輪文件同步 | ✅ |
| commit + push 並貼出終端機輸出 | 見下方 | ✅ |
| 使用者登入實測（DevTools 關閉） | 等 Vercel Ready 後由使用者實測 | ⏳ 待使用者測試 |

---

### ✅ V3-1:讀書筆記模組資料地基 + /notes 頁面骨架（2026-08-06）

新模組「讀書筆記/知識庫」第一階段，設計依據 `PROJECT_NOTES_V3.md`。與 `/posts`（對外短文）完全分離，不共用表或頁面；全站權限最單純的模組，讀寫一律僅 `is_admin()`。

- **資料庫（六張表，使用者於 Dashboard 執行）**：`topics`（含「未分類」預設項）、`sources`、`notes`、`tags`、`note_tags`、`note_media`。任務訊息原寫「五張表」，經確認 `PROJECT_NOTES_V3.md` 2.6 節與「設計已定案」段落皆要求 `note_media` 獨立建表，故六張表全數建立
  - `notes.topic_id` 的孤兒重新指派：**原生 `ON DELETE SET DEFAULT`**，「未分類」seed 時用固定字面值 UUID（`00000000-0000-0000-0000-000000000001`）而非隨機產生，讓 `DEFAULT` 子句可直接引用；「不可刪除、唯一」這兩項 FK 語法管不到的保護，另外用 `topics` 表的 `BEFORE DELETE` trigger + partial unique index 補強——原生 FK 做重新指派、trigger 只補 FK 做不到的部分，兩者分工不重疊
  - `note_media` 私有 bucket（`public=false`）+ `storage.objects` RLS，比照 `post_media` 私有媒體機制（`{note_id}/{檔名}` 路徑、`createSignedUrl`），但因本模組無公開/朋友分級，RLS 直接鎖 `is_admin()`，不需要 `post_media` 那套依 `visibility` 分支的邏輯
  - 使用者已於 Dashboard 依序執行唯讀確認、正式建置、seed 三段 SQL，並回報「未分類」seed 成功、`is_admin()` 函式確認存在
- **`/notes` 頁面骨架**：`src/pages/notes.astro`（`prerender = false`）、`src/styles/notes.css`。SSR frontmatter 不查詢任何資料（六張表 RLS 連 SELECT 都鎖管理員，SSR 用 anon key 查了也是 0 筆）；前端用 `getSupabaseBrowserClient()` 取得 session，比對 `PUBLIC_ADMIN_EMAIL`：未登入與已登入非管理員（含朋友帳號）**顯示同一組「僅管理員可用」畫面**，不透露差異；管理員登入顯示空狀態引導畫面
- **追加修正（使用者驗收時發現）**：管理員登入後的畫面原本無法直接看出登入狀態，補上右上角「已登入：{email}」+ 登出按鈕，比照 `ledger.astro`/`admin.astro` 既有的 `top-right-auth-container` 慣例，方便測試時確認身分並原地登出重測
- **明確排除本階段**：任何 CRUD、圖片上傳 UI、標籤/篩選、AI 彙整、匯出、首頁入口（待模組可用後再加，避免連到空頁）

#### 自我驗收對照表

| 驗收項目 | 對應設計 | 結果 |
|---|---|---|
| 六張表 + RLS + note_media bucket 建立成功 | 使用者於 Dashboard 執行三段 SQL，回報「未分類」seed 成功 | ✅ |
| a. 未登入開 `/notes` 顯示「僅管理員可用」，原始碼無資料 | fetch `/notes` 原始 HTML 確認無 `sources`/`notes`/`topic_id` 等字樣 | ✅ |
| b. 朋友帳號登入同上；Console 對六張表查詢/寫入皆 0 筆或被拒 | 使用者於 `/trip` 頁面 Console 執行查詢，六表皆 0 筆；`INSERT` 測試收到 403 `new row violates row-level security policy` | ✅ |
| c. 管理員登入顯示空狀態引導畫面，無錯誤 | 使用者實測確認，並回報「其他測試皆通過」 | ✅ |
| d. 「未分類」存在且 `is_default=true`；嘗試刪除被擋 | 使用者查詢確認存在；trigger 刪除保護測試通過 | ✅ |
| e. 手機與桌機版面骨架正常 | 使用者實測 + 本機瀏覽器 375px/桌機雙寬度確認 | ✅ |
| commit + push 並貼出終端機輸出 | 見下方 | ✅ |

---

### ✅ V3-2：出處與主題的管理 CRUD（2026-08-06，已結案）

`/notes` 管理員空狀態新增工具列，讓 V3-1 建好的 `sources`/`topics` 兩張表有對應的新增/編輯/刪除介面，為 V3-3 的筆記 CRUD 準備可選清單。

- 先盤點過 `ledger.astro`（收支類別管理）、`JapanCollection.astro`（分類管理面板）兩個既有類似 CRUD，發現都沒有真正落實 CLAUDE.md 的兩條硬性規則（`body.modal-open` 三路徑清除、寫入受影響筆數檢查），這次依規則本身重新正確實作，不照抄
- 出處（`#notes-sources-modal`）：kind 下拉篩選（前端過濾已載入清單）、新增/編輯共用表單（隱藏 id 欄位切換）、刪除前提示「引用此出處的筆記將變為無出處」，允許刪除由 `ON DELETE SET NULL` 處理
- 主題（`#notes-topics-modal`）：`sort_order` 排序 + 上下移動按鈕；「未分類」（`is_default=true`）**完全不提供編輯入口**（連 `description` 一起鎖，不只鎖 `name`）——用「編輯功能整個關閉」取代「表單內鎖個別欄位」，簡化實作與稽核範圍；點擊事件另外加 `if (row.is_default) return;` 程式碼守衛，不只靠隱藏按鈕擋
- Modal 開關統一收斂 `openModal()`/`closeCurrentModal()`，按鈕/背景點擊/ESC 三路徑共用同一函式，確實清 `body.modal-open`；所有 insert/update/delete 皆 `.select()` 確認受影響筆數

#### 自我驗收對照表

| 驗收項目 | 對應設計 | 結果 |
|---|---|---|
| a. 新增三個不同 kind 的出處、編輯、刪除，kind 篩選正確 | 使用者實測 | ✅ |
| b. 新增主題、調整順序、編輯、刪除 | 使用者實測 | ✅ |
| c. 「未分類」無編輯/刪除入口；Console 直接 delete/update name | delete 被 V3-1 trigger 擋下；update name 因設計範圍只在前端擋（未加 `BEFORE UPDATE` trigger），Console 直接呼叫會成功——已向使用者說明此為既有設計範圍，非漏洞 | ✅ |
| d. 朋友帳號看不到管理入口；Console 對 sources/topics 寫入被拒 | 使用者於 `/trip` Console 實測，六表查詢 0 筆、`INSERT` 收到 403 | ✅ |
| e. Modal 三種關閉方式後可捲動；手機版正常 | 使用者實測 + 本機驗證 | ✅ |
| commit + push 並貼出終端機輸出 | `41123b1` | ✅ |

---

### ✅ 全站 Pull to Refresh 誤觸修復：Modal 內捲動下拉時停用（2026-08-06，已結案）

`/notes` 開發期間發現：Modal 內容捲到底繼續往下拉時，會被 `Layout.astro` 的下拉刷新腳本誤判成「頁面頂端下拉」，整頁重新整理。這是全站共用腳本的既有 bug（任何有長 Modal 的頁面都可能中招），不是 `/notes` 專屬。

- **繞了一次彎路**：第一次診斷誤判為「內容短的頁面稍微往上滑也會誤觸」，改了 `touchmove` 判斷邏輯 + 加 `overscroll-behavior-y: contain`（commit `3b5cf39`）。使用者實機指出真正根因是「Modal 內捲動到底繼續下拉」，且新加的 `overscroll-behavior` 反而關掉了原生下拉刷新手感，於是完整還原該次改動（commit `22b97be`，`git diff` 確認與改動前逐字元相同）
- **正確根因**：下拉刷新腳本判斷整個 `window.scrollY`，無法區分「頁面頂端下拉」與「Modal 內部捲動到底後繼續下拉」
- **正確修法**（commit `35f09a4`）：`touchstart` 開頭加一個閘門，`body` 有 `modal-open` class（全站 Modal 開啟時的既有慣例）時直接放棄追蹤，不設 `isPulling`；`scrollY`/`deltaY` 既有判斷邏輯完全不動，不使用 `overscroll-behavior`
- **已知落差，本次不處理**：`admin.astro`（原生 `<dialog>`）與 `ledger.astro`（三個 Modal 皆只切換 `display`）未設 `body.modal-open`，這次的閘門對它們無效，經使用者確認暫不處理，留待未來獨立任務

#### 自我驗收對照表

| 驗收項目 | 對應設計 | 結果 |
|---|---|---|
| a. `/notes` 開 Modal、內部捲到底、往下拉不再誤觸重整 | 使用者實機測試 | ✅ |
| b. `/notes` 無 Modal、頁面頂端下拉正常觸發重整 | 使用者實機測試 | ✅ |
| c. 首頁等其他頁面下拉刷新正常 | 使用者實機測試 | ✅ |
| d. 其他有 Modal 的頁面（短文/收藏/行程）開 Modal 下拉不誤觸 | 使用者實機測試 | ✅ |
| commit + push 並貼出終端機輸出 | `3b5cf39`（誤判，已還原）→ `22b97be`（還原）→ `35f09a4`（正確修法） | ✅ |

---

### ✅ 全站安全修復：短文/語錄/登入頁瀏覽器端誤用 SSR 專用 client（2026-08-29，已結案）

V2 階段 9 npm 遷移時遺漏的 4 個瀏覽器端腳本，誤 `import { supabase } from '.../lib/supabase-client'`（SSR 專用、讀不到瀏覽器 session），導致對應頁面的登入狀態判斷失效。

- **全站排查（唯讀，先於動工前回報）**：`grep` 全站所有 `from '.../lib/supabase-client'`，逐一比對落在 SSR frontmatter（正確，不動）或瀏覽器 `<script>`（需修正）。確認 4 處誤用：`posts/index.astro:178`、`posts/[id].astro:194`、`quotes/index.astro:180`、`login.astro:30`；`ledger.astro`/`polaroid.astro`/`admin.astro` 的瀏覽器端本來就正確使用 `getSupabaseBrowserClient()`，不受影響
- **修法**：4 個檔案各自獨立 commit，僅換瀏覽器端 client 來源（`import { getSupabaseBrowserClient } from '.../lib/supabase-browser.js'; const supabase = getSupabaseBrowserClient();`），SSR frontmatter 的 `supabase-client.ts` 用法（build time 查詢）與 auth 邏輯、RLS、資料抓取流程完全未動
- **追加修正（使用者實測時發現，同一根因的延伸案例）**：`posts/index.astro` 的 `refreshPostsList()` 在沒有 session 時提前 `return`，導致負責更新登入/登出按鈕的 `checkAdmin()`（透過 `bindActions()` 呼叫）完全沒機會執行，登出後兩顆按鈕卡在預設的 `display:none`，看起來像沒有登入入口。修法：把 `checkAdmin()` 呼叫移到提前 return 之前，讓按鈕顯示狀態不受「有無 session」擋住（commit `069aa37`）
- **同一模式的第二個案例**：使用者依「排查其他頁面」驗收時，發現 `quotes/index.astro` 的 `refreshQuotesList()` 有一模一樣的提前 return 問題，登出後語錄頁同樣不顯示登入按鈕。比照同樣手法修正（commit `8d663f2`）

#### 自我驗收對照表

| 驗收項目 | 對應設計 | 結果 |
|---|---|---|
| 全站排查清單完整（唯讀，動工前回報） | `grep` 全站比對 frontmatter vs 瀏覽器 script | ✅ |
| 4 個誤用檔案修正，各自獨立 commit | `posts/index.astro`(`9a304c6`)、`posts/[id].astro`(`c1b0968`)、`quotes/index.astro`(`c2a9202`)、`login.astro`(`bdedf94`) | ✅ |
| 未動 SSR client、RLS、auth 邏輯 | 逐檔 diff 確認僅換 import 來源 | ✅ |
| a. 手機登入後點進 `/posts` 顯示已登入 | 使用者實機驗證 | ✅ |
| 登出後 `/posts` 顯示登入按鈕（實測追加發現的延伸問題） | 修正 `refreshPostsList()`（`069aa37`），使用者手機/桌機皆驗證通過 | ✅ |
| c. 排查修正的其他頁面登入狀態正常 | 發現 `quotes` 同一根因的登出後無登入按鈕，修正（`8d663f2`）後使用者確認通過 | ✅ |
| b、d（管理功能、桌機） | 使用者確認「手機與桌機皆已修正完成」 | ✅ |
| e. 短文三級 visibility 顯示正確 | 使用者確認通過 | ✅ |

---

### ✅ MC-1：多國家擴充資料地基——countries 表 + japan_items/trips 加 country_id（2026-09-16，已結案）

收藏／行程從日本專屬擴充為多國家的第一階段，設計依據 `PROJECT_NOTES_MULTICOUNTRY.md`。本階段只建資料地基，前端 UI（國家切換器、國家選擇下拉、國家管理 CRUD）留待 MC-2/MC-3，完成後系統行為與遷移前完全一致（所有既有資料都歸日本）。

- **開工前確認現有結構**：`trips.id` 為 `uuid`（`trip_collaborators.trip_id` 已是 uuid FK 佐證）、`japan_items.id` 為 `bigint`（`can_wishlist_item()` 函式註解已載明）；`country_id` 是新欄位指向新表 `countries.id`（uuid），不會重演先前 posts 那次 bigint/uuid 外鍵型別不符的問題，仍以唯讀查詢實際核對過一次（`information_schema.columns`），非僅憑文件記憶
- **安全遷移流程（強制，逐步執行）**：
  1. 建 `countries` 表 + seed「日本」（`is_default=true`）+ RLS（SELECT 開放、寫入僅 `is_admin()`，重用既有函式）——無風險，直接執行
  2. 試算查詢：確認 `country_id` 目前不存在於兩表（避免撞名）、`japan_items`=167 筆、`trips`=2 筆（回填基準）
  3. 使用者於 Dashboard 對兩表各自 Export CSV 備份，確認完成才進下一步
  4. 分四小步執行且逐步回報：① 加欄位（可空，FK→`countries.id`，`ON DELETE RESTRICT`）② 回填為日本 id ③ 驗證零 NULL 殘留、筆數與基準一致（167/2）、零錯配國家 ④ 設 `NOT NULL`
- **⚠️ 遷移過程中發現並修正的坑**：`country_id` 設 `NOT NULL` 後若無預設值，既有四個寫入點（`TripPlanner.astro` 新增行程、`JapanCollection.astro` 兩處新增收藏品、`/api/ai-assistant.ts` 的 `add_japan_item` 工具）都還沒有國家欄位（UI 要到 MC-2 才做），INSERT 會被 `NOT NULL` 約束直接擋下，新增功能整個壞掉，不符合「系統行為與遷移前一致」的目標。比照 V3 讀書筆記模組 `topics`「未分類」的既有慣例，額外對兩表的 `country_id` 補上 `DEFAULT`（日本那一列的固定 uuid 字面值），任何沒有明確指定 `country_id` 的寫入自動歸類日本
- **明確排除本階段**：不做國家切換 UI（MC-2）、不做行程分組（MC-3）、不做連動（MC-4）、不改任何既有命名、不動 `japan_items`/`trips` 既有 RLS、分類系統（`japan_categories`）不動

#### 自我驗收對照表

| 驗收項目 | 對應設計 | 結果 |
|---|---|---|
| countries 表 + seed 日本 + RLS 建立成功 | 使用者於 Dashboard 執行 SQL，查詢確認「日本」`is_default=true` | ✅ |
| 試算與撞名確認 | `country_id` 遷移前確認兩表皆不存在；基準筆數 japan_items=167、trips=2 | ✅ |
| 兩表資料備份 | 使用者於 Table Editor 各自 Export CSV，確認完成 | ✅ |
| a. countries 有「日本」且 is_default=true | 查詢確認 | ✅ |
| b. japan_items 全部 country_id=日本，無 NULL，筆數與遷移前一致 | 驗證查詢：null_count=0、row_count=167、wrong_country=0 | ✅ |
| c. trips 全部 country_id=日本，無 NULL，筆數與遷移前一致 | 驗證查詢：null_count=0、row_count=2、wrong_country=0 | ✅ |
| d. 前端 /trip 收藏與行程功能與遷移前一致（含新增，驗證 DEFAULT 生效） | 使用者實測新增行程、新增收藏品，皆正常無錯誤 | ✅ |
| e. countries 寫入鎖 is_admin（朋友帳號 Console 寫入被拒） | 朋友帳號於 `/trip` Console 對 `countries` INSERT，收到 403 `42501`，`data` 為 `null` | ✅ |
| commit + push 並貼出終端機輸出 | `ca957bf`（文件開工）；本次結案 commit 見下方 | ✅ |

---

### ✅ MC-2：收藏頁國家切換器 + 國家管理 CRUD（2026-09-17，已結案）

MC-1 資料地基之上，在 `JapanCollection.astro`（/trip 收藏分頁）實作前端：國家切換器、收藏品的國家選擇、國家管理 Modal。

- **國家切換器**：頁面頂部橫向切換列，比照行程頁 `.trip-tab` 的互動樣式（視覺改用 `--japan-*` 配色）；預設選中 `is_default` 國家（日本），選中狀態跨 `init()` 重跑（登入/登出、儲存後刷新）保留，不會被重置
- **精確篩選**：`filterAndRenderItems()` 最先以 `country_id` 篩選，每個國家是獨立收藏世界（比對 id，不是聯集）；願望清單子分類選項、行程篩選下拉皆同步限定在目前國家範圍內（國家 → 該國行程 → 品項）；切換國家時既有的行程篩選重置為「全部」
- **新增/編輯收藏品表單**加「國家」下拉：新增時預設目前切換中的國家，編輯時帶入品項現有國家；國家改變會連動重新限定「歸屬」行程下拉的選項，避免存出 `country_id` 與 `trip_id` 所屬國家對不上的資料
- **國家管理 Modal**（僅管理員，`japan-` 前綴隔離）：新增/編輯/上下排序/刪除，比照短文分類管理的既有模式；「日本」（`is_default`）一律禁止刪除（保護 MC-1 建立的 `country_id` `DEFAULT` 不會變成懸空參照）；其餘國家若因 `ON DELETE RESTRICT` 被資料庫擋下（仍有收藏品/行程），攔截 `23503` 錯誤轉換成友善提示
- **順手修正的既有缺陷**：編輯品項原本從卡片 dataset 重組品項物件，未帶 `trip_id`/`country_id` 兩個欄位，導致編輯時「歸屬行程」從未正確帶入；改為直接從 `itemsCache` 取完整物件，一併修正
- **行動版版面**：新增的國家切換器與既有 `.japan-filter-bar` 一樣在小螢幕改為 `position:fixed` 疊加顯示；`.japan-container` 的 `padding-top` 用瀏覽器實際量測（模擬管理員展開子分類的最高情況）重新校正，避免固定區塊互相重疊或蓋住卡片列表
- **明確排除本階段**：不做行程分組（MC-3）、不做連動（MC-4）、不改任何既有命名、不動 `japan_items`/`countries` 既有 RLS

#### 自我驗收對照表

| 驗收項目 | 對應設計 | 結果 |
|---|---|---|
| a. 現況（只有日本）：預設顯示日本收藏，與 MC-1 前一致 | 使用者實測確認 | ✅ |
| b. 新增韓國並切換：韓國為空清單，切回日本 167 筆都在 | 使用者實測確認 | ✅ |
| c. 新增一筆收藏到韓國：只在韓國看得到 | 使用者實測確認 | ✅ |
| d. 國家內行程篩選正常運作，切換國家時行程篩選重置 | 使用者實測確認 | ✅ |
| e. 刪除日本（仍有收藏品）被擋且提示友善；刪除空的測試國家成功 | 使用者實測確認 | ✅ |
| f. 朋友帳號看得到國家切換與收藏，無管理入口；Console 對 countries 寫入被拒 | 使用者實測確認 | ✅ |
| g. 手機桌機、Modal 開關（按鈕/背景/ESC）正常 | 使用者實測確認 | ✅ |
| commit + push 並貼出終端機輸出 | `3ae2fec` | ✅ |

---

### ✅ MC-5a：國家協作授權地基——country_collaborators + created_by + RLS 調整（2026-09-17，已結案）

多國家擴充的協作授權第一階段，設計依據 `PROJECT_NOTES_MULTICOUNTRY.md` 附錄 MC-5 C/D 節。目標是讓管理員能授權特定朋友「新增特定國家的收藏品」，本階段只建資料與權限地基，前端協作管理 UI 留待 MC-5b，完成後系統行為與現在完全一致（尚無授權朋友、既有品項 `created_by` 皆為管理員）。

- **開工前發現 `country_collaborators` 表、RLS、`can_add_country_item` 函式已存在於資料庫**：逐項核對欄位結構、RLS 政策文字、函式定義（`pg_get_functiondef`）皆與附錄設計完全相符，判斷為先前已執行過，跳過重建、直接沿用，未重複動作
- **`japan_items` 加 `created_by`**：uuid 可空、FK→`auth.users(id)`，刻意不設 `NOT NULL`（附錄明訂保留彈性）；既有 167 筆回填為管理員的 `auth.users` uid，寫法用 `(SELECT id FROM auth.users WHERE email = '...')` 子查詢即時取得，不要求使用者手動貼 UUID、也不寫死來歷不明的值；驗證零 NULL 殘留、筆數與基準一致（167）
- **`japan_items` 寫入 RLS 調整（取代任務 G 政策）**：用 `ALTER POLICY` 原地修改既有三條政策的條件，不改政策名稱、不動 SELECT 公開政策：
  - INSERT `WITH CHECK`：`can_add_country_item(country_id) AND (is_admin() OR created_by = auth.uid())`
  - UPDATE `USING`/`WITH CHECK`：`is_admin() OR (can_add_country_item(country_id) AND created_by = auth.uid())`
  - DELETE `USING`：`is_admin() OR (can_add_country_item(country_id) AND created_by = auth.uid())`
  - **超出附錄字面規定的判斷**：附錄 D 只寫了 UPDATE 的 `USING`，UPDATE 的 `WITH CHECK` 額外明訂為與 `USING` 相同條件（而非留空讓 Postgres 預設沿用），目的是避免被授權朋友透過 UPDATE 把自己建立的品項的 `country_id`/`created_by` 改到規則檢查不到的地方，屬收斂而非放寬，不影響管理員分支
- **`can_wishlist_item` 函式擴充**：純 `OR` 新增第四個分支（該品項所屬國家的 `country_collaborators` 授權朋友亦可標願望），前三個既有分支（`is_admin()`、一般收藏白名單、行程協作 `can_edit_wishlist`）逐字元未變，已用實際部署後的函式定義文字比對確認未被改動
- **現況推算**：`country_collaborators` 目前是空表，`can_add_country_item()` 對任何非管理員恆為 `false`，三條新政策實際效果退化為等價於 `is_admin()`，與 MC-5a 之前完全一致
- **明確排除本階段**：不做前端協作管理 UI 與文字動態化（MC-5b）、不改任何命名、不動 SELECT 公開政策、不動 `trip_collaborators`（獨立系統）

#### 自我驗收對照表

| 驗收項目 | 對應設計 | 結果 |
|---|---|---|
| a. country_collaborators 建立，RLS 正確（朋友只查得到自己的列） | 查詢確認結構、RLS 政策、函式定義與設計相符 | ✅ |
| b. japan_items 每筆 created_by 有值，筆數與遷移前一致（167） | 驗證查詢：still_null=0、total=167 | ✅ |
| c. 現況（尚無授權朋友）：管理員新增/編輯/刪除收藏品、標願望，全部與 MC-5a 前一致 | 使用者實測確認 | ✅ |
| d. 朋友帳號（未被授權任何國家）：無法新增品項（Console 寫入被拒）；一般收藏願望清單既有行為不變 | Console INSERT 收到 403 `42501`；白名單朋友一般收藏標願望正常 | ✅ |
| e. can_wishlist_item 擴充未破壞既有：一般收藏白名單、行程協作分支不變 | 前者實測正常；後者無測試對象（使用者目前未設定任何 trip_collaborators），改用部署後函式定義逐字元比對確認未變 | ✅ |
| commit + push 並貼出終端機輸出 | 見下方 | ✅ |

---

### ✅ MC-5b：國家協作前端 + 探索功能改為日本專屬（2026-09-17，已結案）

MC-5a 權限地基之上，在 `JapanCollection.astro` 實作對應前端，設計依據 `PROJECT_NOTES_MULTICOUNTRY.md` 附錄 MC-5 E 節。

- **國家協作管理 UI**（僅管理員）：國家管理清單每列新增 👥 按鈕，開啟獨立 Modal 管理該國授權朋友（email 新增/移除），比照 `TripPlanner.astro` 的 `trip_collaborators` 管理模式，但國家層級只有單一權限（能不能在此國新增品項）
- **被授權朋友的新增/自管 UI**：「新增品項」入口從純 `admin-only` 拆出獨立顯示邏輯，管理員或目前切換中國家的被授權協作者皆可見，切換國家時重新評估；表單「國家」下拉對非管理員只列出自己被授權的國家；卡片編輯/刪除鈕改依 `created_by` 判斷（`canEditOwnItem`），管理員恆可，其餘僅能動自己建立的品項，點擊處理常式也重新檢查一次防止 DOM 被竄改繞過；新增品項一律帶 `created_by`（含管理員）
- **願望清單放行**：`canWishlistItem()` 新增國家協作者分支（不分是否歸屬行程）；登入守門邏輯放寬為「在白名單 OR 是任一國家協作者」皆可進入，避免純國家協作者被既有的「僅限受邀用戶」檢查提前踢出
- **⚠️ 開工前發現並與使用者確認的問題**：附錄列的 5 個文字動態化位置中，有 4 個（探索標題、搜尋中提示、結果標題、快速收藏成功訊息）其實都屬於「探索日本」功能，其後端 `/api/explore.ts` 本身寫死搜尋日本（query 固定加「日本」、`gl=jp`），若只動前端標籤會讓訊息不實。使用者決定維持這 4 處寫死「日本」，只動了刪除預設國家保護提示這一處真正國家無關的文字
- **⚠️ 追加調整（使用者實測發現，2026-09-17）**：探索區塊本身沒有跟著國家切換隱藏，導致切到泰國仍看到「探索日本」——原規劃的「文字動態化」方向本來就沒涵蓋「整塊隱藏」，是設計遺漏。使用者決定調整方向：探索功能維持日本專屬，不做多國適配，改為讓整個探索區塊只在目前切換中的國家 `is_default`（日本）時顯示，切到其他國家整塊隱藏（判斷依據用 `is_default` 而非國家名稱字串，避免改名後失效）；「加入收藏」的成功訊息因為是全國家通用功能，從寫死「日本」改為中性文字「已成功加入收藏」
- **順手修正的兩個既有缺陷**：`japan_items` 的 UPDATE/DELETE 原本沒有 `.select()` 檢查受影響筆數，RLS 擋下時會誤報成功——MC-5b 起非管理員的寫入才會真的被 RLS 擋，此坑必須先補；編輯品項原本從卡片 dataset 重組資料，遺漏 `created_by`，改用 `itemsCache` 完整物件（一併修正了「編輯時歸屬行程未帶入」的既有缺陷，MC-2 已修正過一次類似問題，這次是同一手法補上新欄位）
- **明確排除本階段**：不動 RLS（MC-5a 已完成）、不改命名、不做探索功能的多國適配、不動 `trip_collaborators` UI

#### 自我驗收對照表

| 驗收項目 | 對應設計 | 結果 |
|---|---|---|
| a. 管理員對某國新增/移除/再加授權朋友，清單正確 | 使用者實測確認 | ✅ |
| b. 被授權朋友：授權國家顯示新增入口並可新增（created_by 為自己）；非授權國家無入口 | 使用者實測確認 | ✅ |
| c. 被授權朋友：只能編輯/刪除自己建立的品項；可標願望與填數量 | 使用者實測確認 | ✅ |
| d. 未授權朋友：任何國家都無新增入口，行為與之前一致 | 使用者實測確認 | ✅ |
| e（初版）. 文字動態化無殘留「日本」 | 使用者實測發現探索區未隨國家隱藏，追加調整（見上方備註） | ✅（追加調整後） |
| f. 管理員全功能正常；手機桌機、Modal 正常 | 使用者實測確認 | ✅ |
| 追加 a. 目前國家=日本：探索區正常顯示與運作 | 使用者實測確認 | ✅ |
| 追加 b. 切到韓國/泰國：探索區完全不見，無殘留「日本」 | 使用者實測確認 | ✅ |
| 追加 c. 各國新增收藏成功提示不顯示錯誤國名 | 使用者實測確認 | ✅ |
| 追加 d. 切回日本：探索區重新出現 | 使用者實測確認 | ✅ |
| 追加 e. 手機與桌機正常 | 使用者實測確認 | ✅ |
| commit + push 並貼出終端機輸出 | `00200a5`（協作前端）、`b746ce8`（探索區調整） | ✅ |

#### 事後修正：協作者新增品項時「主分類」下拉為空（2026-09-17，`f4a5e31`，已驗收）

MC-5b 驗收後使用者發現：被授權協作者打開「新增品項」Modal，主分類下拉只剩「請選擇主分類」，選不到任何分類。MC-5b 驗收表當時沒有把「協作者能否選分類」列為獨立驗收項，是驗收覆蓋的缺口，不是先前測過又壞掉。

- **根因**（先驗證再修）：不在權限，也不在 `categoriesCache`。`init()` 一開始就無條件抓取 `japan_categories`（該表 SELECT 對所有人開放），管理員與協作者拿到同一份資料。真正的問題是 `populateMainCategoryDropdown()`（把 `categoriesCache` 寫進 `#form-main-cat` 的函式）只在 `init()` 的 `isAdminUser` 分支被呼叫一次——MC-5b 之前只有管理員能開這個 Modal，這樣寫沒問題；MC-5b 讓協作者也能開同一個 Modal 後，沒有人補上讓協作者觸發這次填充，下拉因此永遠停在靜態的預設選項
- **修法**：`openModal()` 開頭統一呼叫 `populateMainCategoryDropdown()`，新增與編輯皆適用、不分身分、每次開啟重新填充，不再依賴「管理員登入時填一次、之後靠 DOM 殘留選項」。該函式是純函式，只讀 `categoriesCache`，不含權限判斷
- **權限邊界不變**：不動 RLS、不放寬 `japan_categories` 任何權限；分類的新增/編輯/刪除（管理面板、新增主分類鈕）仍維持 admin-only，協作者只能「選用」既有分類
- **教訓**：某個功能從「僅管理員」開放給其他角色時，要逐一檢查它依賴的初始化步驟是否只掛在管理員分支上（下拉填充、快取、事件綁定），這類步驟在原本只有管理員使用時不會出問題，開放後才會暴露

| 驗收項目 | 結果 |
|---|---|
| a. 協作者開新增品項 Modal：主分類下拉顯示所有分類、可選；子分類正常連動 | ✅ 使用者實測確認 |
| b. 協作者選好分類儲存：品項帶正確分類、`created_by` 為自己 | ✅ 使用者實測確認 |
| c. 協作者仍看不到新增主分類/管理分類入口（只能選、不能管理分類） | ✅ 使用者實測確認 |
| d. 管理員本人分類下拉與分類管理一切如常 | ✅ 使用者實測確認 |
| e. 手機與桌機、Modal 正常 | ✅ 使用者實測確認 |

---

### ✅ MC-3：行程頁依國家分組 + 新增行程選國家（2026-09-17，已結案）

在 `TripPlanner.astro` 實作行程清單依國家分組顯示，設計依據 `PROJECT_NOTES_MULTICOUNTRY.md` 3.2 節。無新 SQL，`trips.country_id` 已於 MC-1 建立並回填。

- **行程清單依國家分組**：新增 `groupTripsByCountry()`（build time）與對應的 `renderTripsTabList()`（client-side），分組順序依 `countries.sort_order`；只有一組（通常只有日本）時不顯示分組標題，外觀與 MC-3 之前完全一致，多組時才出現「emoji+國名」標題列
- **開工時發現的既有落差**：`initAuthAndData()` 原本完全不會重繪初始的行程標籤列表（只挑第一筆行程當預選），畫面顯示的其實是 build time 產出的靜態 SSR 版本；這次補上載入 `countries` 快取後立即重繪，分組邏輯在初次載入時就生效，不必等到登入或 CRUD 之後
- **新增/編輯行程 Modal** 加「國家」下拉（必填）：新增時預設帶入目前檢視中行程的國家，沒有目前行程則退回 `is_default` 國家（日本）；編輯時帶入該行程現有國家，可調整
- **重繪邏輯統一**：新增/更新/刪除行程後的重繪，統一改呼叫 `renderTripsTabList()`，取代原本兩處重複的 flat `tabsHtml` 拼接邏輯
- **明確排除本階段**：不做行程→收藏連動（MC-4）、不動 `trips` 既有 RLS 與 `trip_collaborators` 協作者權限、不改命名

#### 自我驗收對照表

| 驗收項目 | 對應設計 | 結果 |
|---|---|---|
| a. 現況（行程皆日本）：正常顯示於「日本」分組下，與 MC-3 前一致 | 使用者實測確認 | ✅ |
| b. 新增韓國行程：出現在「韓國」分組下，與日本分開 | 使用者實測確認 | ✅ |
| c. 行程切換器正常切換，地圖與每日行程正常載入 | 使用者實測確認 | ✅ |
| d. 編輯行程改國家：該行程移到對應分組 | 使用者實測確認 | ✅ |
| e. 協作者權限不受影響 | 使用者實測確認 | ✅ |
| f. 手機桌機、Modal 正常 | 使用者實測確認 | ✅ |
| commit + push 並貼出終端機輸出 | `0c8fee8` | ✅ |

---

### ✅ MC-4：行程→收藏的單向國家連動（2026-09-17，已結案，多國家擴充 MC-1～MC-5 全部完成）

依 `PROJECT_NOTES_MULTICOUNTRY.md` 3.3 節，實作切換行程時收藏頁自動切到該行程所屬國家。至此多國家擴充系列全部結案。

- **`TripPlanner.astro`**：`selectTrip()` 發送的 `trip-changed` 事件 payload 擴充帶上該行程的 `country_id`，直接從 `tripsCache` 取得，不需額外查詢
- **`JapanCollection.astro`**：新增 `applyTripCountryLink(tripId, countryId)`，監聽 `trip-changed` 後自動切換國家切換器並套用該行程的收藏篩選（沿用既有 V2 階段 3 的行程篩選邏輯，比對 id）；監聽器提前綁定（在任何 `await` 之前），比照本專案既有的 Race Condition 防護慣例
- **邊界處理**：`countryId` 為空、或在收藏頁的 `countriesCache` 內找不到對應國家時，維持目前國家不動，不報錯不清空
- **單向連動天然成立**：收藏頁的國家切換器點擊處理常式完全沒有改動，手動切換國家不會發送任何事件給行程頁，不需要額外的鎖或旗標防止反向連動；連動後使用者若再手動切換國家，直接覆蓋 `selectedCountryId`，manual 天然覆蓋 auto
- **驗證方式**：先用構造的 CustomEvent 模擬各種情境（切到已知的泰國 id、不存在的 id）確認核心邏輯無誤且不報錯；接著用使用者測試 MC-3 時留下的真實泰國行程「2026泰國之旅」做端到端實測——非僅模擬，是真實資料走完整流程
- **明確排除**：不做收藏→行程反向連動、不動 RLS、不改命名

#### 自我驗收對照表

| 驗收項目 | 對應設計 | 結果 |
|---|---|---|
| a. 切到日本行程，收藏頁國家停在日本、套用該行程篩選 | 使用者實測確認 | ✅ |
| b. 切到韓國/泰國行程，收藏頁自動切到對應國家、套用篩選 | 使用者實測確認（真實泰國行程「2026泰國之旅」端到端測試） | ✅ |
| c. 連動後手動切到別的國家：以手動為準 | 使用者實測確認 | ✅ |
| d. 收藏頁手動切國家，行程頁不受影響 | 使用者實測確認 | ✅ |
| e. 只有日本時連動正常無異常 | 使用者實測確認 | ✅ |
| f. 手機桌機正常 | 使用者實測確認 | ✅ |
| commit + push 並貼出終端機輸出 | `9148980` | ✅ |

---

### ✅ 收藏頁品項備註展開/收合（2026-09-19，已結案）

`JapanCollection.astro` + `japan.css`：備註過長時預設折疊，避免長備註撐長版面。純前端呈現調整，不動資料、RLS、命名。

- **折疊判斷獨立成 `noteNeedsCollapse()`**：依實際顯示行數（內容高度 ÷ 行高）判斷，不看字數（中英文與換行的字數差異大，行數才準）；門檻常數 `NOTE_COLLAPSE_LINES = 7`，同步寫入 CSS 變數 `--note-max-lines`，判斷與樣式共用同一個值。使用者日後可能改為「點擊彈出 Modal 顯示全文」，屆時只需替換 `handleNoteToggle()`，判斷不必動
- **行為**：超過 7 行才折疊（`line-clamp` 7 行 + 「⋯展開」）；7 行以內整段顯示、不出現任何按鈕；展開後變「收合」
- **原地切換、不跳位**：只切換 class，不重繪清單。展開時捲動位置與卡片頂端不動；收合時內容變短會讓按鈕上移，故補償捲動量，讓按鈕停在視窗中同一位置（本機驗證按鈕位移 0，卡片仍在視線內，不跳回頂端）
- **展開狀態記在 `expandedNoteIds`**（以品項 id）：整批重繪（`init()`／篩選）後不會被折回
- **重判時機**：收藏分頁初始是隱藏的（量不到行數）、視窗寬度會變（手機轉向），故掛在 `ResizeObserver`／`resize`／`document.fonts.ready`，以 `requestAnimationFrame` 合併觸發；量不到時回傳 `null`，維持原狀不誤判
- **不影響其他卡片操作**：展開鈕的點擊在既有卡片點擊委派最前面處理後直接 `return`，編輯/刪除/願望清單等路徑未動
- **明確排除**：不做 Modal 彈窗（保留為日後選項）、不動資料與 RLS、不改其他卡片元素

#### 自我驗收對照表

| 驗收項目 | 對應設計 | 結果 |
|---|---|---|
| a. 超過 7 行：預設 7 行 + 展開鈕；展開/收合視線停在該卡片，不跳位 | 使用者實測確認；本機另以真實資料驗證（桌機 96 則備註中 6 則超過，皆截為 7 行有鈕） | ✅ |
| b. 7 行以內：整段顯示、無展開鈕 | 使用者實測確認 | ✅ |
| c. 展開收合不影響編輯/刪除/標記 | 使用者實測確認 | ✅ |
| d. 手機與桌機皆正常 | 使用者實測確認；本機手機寬度 16 則超過，判斷零誤差，切回桌機自動重判為 6 則 | ✅ |
| e. 大量品項清單中段的卡片展開再收合，不跳回頂端 | 使用者實測確認；本機量測捲動位置未歸零 | ✅ |
| commit + push 並貼出終端機輸出 | `cee5f64` | ✅ |

---

### ✅ 行程景點（TripPlanner.astro）備註換行/收合 + 全站欄位 XSS 轉義修復（2026-09-24，已結案）

延續收藏頁的備註收合模式，比照同一套設計搬到 /trip；過程中稽核發現備註顯示未經轉義就插入 `innerHTML`，順勢擴大稽核範圍，補齊其他同樣未轉義的欄位。三個 commit 為同一批工作：

- **`10a067e`**：備註換行/收合本體
  - `.spot-note` 加 `white-space: pre-wrap` 保留換行；比照 `JapanCollection.astro` 的折疊判斷/展開狀態記錄/`ResizeObserver` 重判時機，獨立實作 `spotNoteNeedsCollapse()`/`refreshSpotNoteToggles()`/`handleSpotNoteToggle()`，門檻同為 7 行（`NOTE_COLLAPSE_LINES`），展開/收合不跳位
  - **開工前安全稽核發現**：`linkifyText(spot.note)` 只做網址轉連結的正規表達式替換，完全沒有 HTML 轉義，而 3 個呼叫點（地圖標記彈出視窗、景點卡片清單、詳情 Modal）都是用 `innerHTML`/`.setContent` 插入——行程協作者（`can_edit_itinerary=true`）可編輯景點備註，屬於當下可利用的真實 XSS 風險。修法：新增 `escapeHtml()`（`div.textContent → innerHTML` 轉義），`linkifyText()` 先轉義再對轉義後文字做網址替換
- **`edff1c0`**：欄位轉義稽核擴大範圍
  - 同一支檔案稽核發現 `spot.name`/`spot.address`/`spot.open_hours`/`spot.price`（同樣是協作者可編輯欄位）在另外 6 處渲染點也是未轉義插入 `innerHTML`/屬性值：地圖標記彈出視窗、已儲存景點卡片清單（含 `img alt` 屬性）、行程模式每日景點項目、想去清單 Modal（含 `data-search-text` 屬性）、景點詳情 Modal，一併套用 `escapeHtml()`
  - **`escapeHtml()` 擴充轉義引號**：原本的寫法在「元素內容」脈絡下轉義已經足夠安全，但同一個函式也要用在屬性值（`alt="..."`、`data-search-text="..."`），屬性脈絡下引號才是特殊字元——欄位值裡一個雙引號沒轉義就能跳出屬性、接上新屬性（例如注入 `onmouseover=...`）。補上 `"` → `&quot;`、`'` → `&#39;`，讓函式兩種脈絡都安全；想去清單原本用來擋雙引號的 `.replace(/"/g,'&quot;')` 土法一併換成統一的 `escapeHtml()`
- **`d58368e`**：行程標題（`trip.name`/`trip.description`）比照補上
  - 稽核時發現的同類問題，但 `trips` 表寫入是 `is_admin()` 專屬、協作者無法修改，風險層級本來就比景點欄位低；順手套用已經升級好的 `escapeHtml()`，收乾淨同批修正，不留尾巴

**明確排除**：未動資料、RLS、命名；未改其他景點欄位或收藏頁（`JapanCollection.astro`，已於 `cee5f64` 獨立完成）。

**驗證方式**：獨立重現 `escapeHtml()`/`linkifyText()` 邏輯，餵入同時含雙引號、HTML 標籤、`<script>` 的惡意字串，分別測試「元素內容」與「屬性值」兩種插入方式——確認沒有任何額外屬性被注入（`getAttributeNames()` 與預期相符）、沒有真的產生 `<script>` 子元素；確認 `data-search-text` 轉義後透過 `.dataset` 讀回來的值與原始文字完全相同（HTML 實體讀取時自動還原），證明既有的搜尋過濾功能不受影響；`astro check` 前後錯誤數比對一致（3 個 commit 皆為 1493 則，無新增）；本機 dev server 實測真實資料，含 `&` 字元的景點名稱（如「A&W 美浜店」）顯示正確、無雙重轉義，console 無新增錯誤。

#### 自我驗收對照表

| 驗收項目 | 對應設計 | 結果 |
|---|---|---|
| a. 換行正確保留（`white-space: pre-wrap`） | 使用者實測確認 | ✅ |
| b. 折疊/展開不跳位，與收藏頁體驗一致 | 使用者實測確認 | ✅ |
| c. 7 行以內無按鈕，超過才折疊 | 使用者實測確認 | ✅ |
| d. XSS 注入（`<script>`/屬性跳脫）顯示為純文字、不執行 | 本機標準化測試（合成惡意字串）驗證；正式站已由協作者帳號對 name/address/open_hours/price/note 五欄位實測 payload，全數顯示為純文字、無彈窗、搜尋功能正常 | ✅ |
| e. 網址仍可正確轉連結 | 沿用既有 `linkifyText()` 邏輯，僅調整轉義順序 | ✅ |
| f. 手機/桌機、協作者/管理員皆正常 | 使用者實測確認 | ✅ |
| commit + push 並貼出終端機輸出 | `10a067e`、`edff1c0`、`d58368e` | ✅ |
| 文件同步（本節） | 本次一併完成 | ✅ |

---

### ✅ 行程頁（/trip）國家導覽重構：國家選擇器提升為最上層主導覽（2026-09-24，已結案）

MC-3（2026-09-17）的「行程清單依國家分組、全部攤開」在國家一多時畫面會變得很長，改為「先選國家 → 再選子行程」兩層結構，commit `5f5776a`：

- **國家選擇器移到頁面最上層**：新增 `#trip-countries-tab-list`（`.trip-country-tab`，class 名獨立於 `JapanCollection.astro` 既有的 `.country-tab`，避免兩元件同頁共存時 CSS 互相污染），位置在 `<section class="trip-subtab-bar">`（行程/交通查詢/資源）之前，跨三個子分頁常駐顯示，不隨子分頁切換而消失
- **`#trips-tab-list` 簡化為扁平列表**：拿掉 MC-3 的 `groupTripsByCountry()`/`.trip-group`/`.trip-group-header` 分組結構，只顯示目前選定國家（`selectedCountryId`）的行程，不留兩套並存的分組邏輯
- **`switchCountry(countryId)`**：切換國家後重繪國家選擇器與行程清單，並自動選中該國第一個行程（透過既有 `selectTrip()`，與手動點行程標籤走完全相同的路徑，不新增額外的地圖 `fitBounds`）；該國沒有任何行程時顯示空狀態（新抽出的 `showEmptyTripState()`，與既有「刪除最後一筆行程」的空狀態共用），並手動 `dispatch` 一次 `trip-changed`（`countryId` 有值、`tripId` 為 `null`），讓收藏頁在還沒選到具體行程前就能立即連動切換國家——不需修改 `JapanCollection.astro`，它既有的 `applyTripCountryLink()` 本來就只檢查 `countryId` 是否存在
- **新增/編輯/刪除行程配合調整**：存檔後若行程所屬國家與目前選定國家不同，先切換國家選擇器再重繪，確保存檔後看得到剛存的行程；刪除行程後優先選「目前選定國家內」剩下的行程，不再像重構前直接跳去全域第一筆（可能是別國的行程）；新增行程 Modal 的國家預設值改為目前選定的國家

**明確排除**：未動任何 RLS 與協作權限；未改命名；未動收藏頁內部邏輯（只靠既有 `trip-changed` 事件互動）；未改變選到行程「之後」的任何既有功能（地圖、每日行程、交通查詢、資源子分頁行為不變）。

**驗收標準更正（重要）**：原始任務指令的 f 項驗收標準誤寫「協作者身份：只看得到自己有權的行程」，經使用者於驗收後指出並確認——這不符合本專案設計。`trips` 表的 SELECT 政策本來就公開，管理員、協作者、訪客皆能瀏覽所有國家的所有行程；`trip_collaborators`（`can_edit_itinerary`/`can_edit_wishlist`）只影響「能不能編輯」，從未影響「看不看得到」。複查本次重構程式碼（`renderTripsTabList()`/`renderCountrySelector()`/`switchCountry()`）確認皆只依 `country_id` 篩選，未引用任何身份或編輯權限判斷，沒有依身份隱藏任何行程。已同步更正 `PROJECT_NOTES_MULTICOUNTRY.md` 3.2 節的對應描述。

**驗證方式**：`astro check` 修改後 1491 則錯誤（基準 1493，反而更少——新函式補上型別標註，舊的分組函式一併移除，非新增缺陷）；本機 dev server 實測日本/泰國切換、地圖 `fitBounds` 行為、收藏頁即時連動、交通查詢子分頁下國家選擇器持續可見、手機版（375px）版面無重疊。

#### 自我驗收對照表

| 驗收項目 | 對應設計 | 結果 |
|---|---|---|
| a. 最上層有國家選擇器，選某國後顯示該國子行程並預設展開第一個，不再一次攤開所有國家 | 使用者實測確認 | ✅ |
| b. 切換國家：子行程清單隨之更換；收藏頁立刻連動到該國 | 使用者實測確認；本機 dev server 亦驗證 | ✅ |
| c. 選子行程：地圖、每日行程正常載入，與重構前一致；收藏套用該行程篩選 | 使用者實測確認 | ✅ |
| d. 交通查詢、資源子分頁在選定行程後正常 | 使用者實測確認 | ✅ |
| e. 只有日本一國時，結構正常不突兀 | 使用者實測確認（本機測試環境為日本+泰國兩國，無法本機驗證單一國家情境） | ✅ |
| f. 協作者身份：與管理員、訪客一樣能瀏覽所有國家與所有行程，協作者權限只影響能否編輯，不影響能否瀏覽；國家導覽正常 | 使用者實測確認；程式碼複查確認未依身份過濾行程（見上方「驗收標準更正」） | ✅ |
| g. 手機與桌機、Modal、地圖視野（切換不重置）皆正常 | 使用者實測確認；本機 375px 視窗亦驗證版面無重疊 | ✅ |
| commit + push 並貼出終端機輸出 | `5f5776a` | ✅ |
| 文件同步（本節 + PROJECT_NOTES_MULTICOUNTRY.md 3.2/3.3 節） | 本次一併完成 | ✅ |

---

### ✅ 行程頁任務二：行程注意事項摺疊欄 + 景點時間記錄（2026-09-25，已結案）

國家導覽重構的後續任務，commit `a35dd2e`。前置 SQL 由使用者於 Dashboard 執行並確認成功後才開始實作（三個皆為可空新增欄位，不改 RLS）：`trips.note text`、`day_spots.arrival_time time`、`day_spots.stay_minutes int`。

- **行程注意事項**：`#trip-note-section` 放在行程切換列與模式切換列之間（不放進 `.spots-list-section`，該區塊行程模式會整個隱藏），兩種模式皆顯示；預設收合；無內容時任何身份（含管理員）都不顯示——原任務指令「無內容且非編輯者不顯示」與驗收標準 a「無內容時區塊不顯示」字面不一致，已與使用者確認採驗收標準版本，編輯入口因此沿用標題旁既有 admin-only 的編輯行程 Modal（新增注意事項欄位），不在區塊本身另做新增入口。內容 `escapeHtml` + `pre-wrap`；展開收合比照景點備註的捲動補償，不跳位。函式 `renderTripNoteSection()`/`handleTripNoteToggle()`，`selectTrip()`/`showEmptyTripState()` 內呼叫
- **景點時間記錄**：行程模式景點項目顯示「🕐 14:00 · 停留 90 分」（有填才輸出，未填不佔空間；地圖模式不顯示）；新增 `#travel-day-spot-time-modal`，入口為 `.spot-actions` 新增的時鐘按鈕（`canEditItinerary` 才有）；寫入 `day_spots` 沿用既有 `can_edit_trip()` RLS，`.select()` 檢查受影響筆數；按鈕/背景/ESC/取消四種關閉路徑皆清 `body.modal-open`。純記錄，不推算、不與交通時間連動
- **權限決策（待使用者日後決定）**：注意事項編輯僅管理員（`trips` UPDATE 本來就只有 `is_admin()`），協作者看得到但無編輯入口；若要開放協作者編輯，需另外放寬 `trips` UPDATE RLS，屬獨立的權限決策，本任務未動
- **明確排除**：不做時間自動推算、不與交通時間連動、不動地圖模式、不放寬 `trips` 寫入權限、不改命名
- **驗證**：`astro check` 1511（基準 1491，新增 20 則皆為檔案內既有大量寫法相同的 `getElementById().value` null 檢查噪音，非執行期問題）；本機 dev server 驗證隱藏/展開收合/`<script>` 純文字/Modal 四種關閉路徑

#### 自我驗收對照表

| 驗收項目 | 結果 |
|---|---|
| a. 管理員填注意事項，換行保留、預設收合可展開、不跳位；無內容時區塊不顯示 | ✅ 使用者實測 |
| b. 注意事項含 `<` `>`/`<script>` 顯示為純文字不執行 | ✅ 使用者實測 |
| c. 管理員填景點抵達時間與停留時長，行程模式顯示正確，地圖模式不顯示 | ✅ 使用者實測 |
| d. 協作者能填景點時間；注意事項僅管理員可編輯 | ✅ 使用者實測 |
| e. 未填的景點與行程版面無多餘空位 | ✅ 使用者實測 |
| f. 手機與桌機、收合展開、Modal 正常 | ✅ 使用者實測 |
| commit + push | ✅ `a35dd2e` |
| 文件同步（PROJECT_PROGRESS.md、PROJECT_ARCHITECTURE_V2.md 3.1/7.2 節、SECURITY_AUDIT.md） | ✅ 本次完成 |

---

### ✅ 記帳外幣擴充：新增泰銖(THB)、越南盾(VND)，含匯率欄調整與多幣別月統計（2026-09-25，已結案）

三個 commit：`a8285ad`（THB/VND 換算）、`adfec8a`（上方匯率欄固定日幣）、`ad44138`（本月外幣合計多幣別）。

- **資料庫（使用者於 Dashboard 執行，先查後改，確認完成後才動程式碼）**：查詢確認 `transactions` 已有 `currency`、`amount_jpy`、`exchange_rate`，與任務指令要新增的 `original_currency`/`original_amount`/`exchange_rate` 重疊（`exchange_rate` 同名 `ADD COLUMN` 會失敗）。與使用者確認後**只新增 `original_amount numeric`**，沿用 `currency`（原始幣別）與 `exchange_rate`（當時匯率）。另發現 `exchange_rate` 原為 `numeric(10,4)`，VND 約 0.00125 會被截成 0.0013（約 4% 誤差），放寬為不限精度 `numeric`（只放寬不改值）。不動 RLS
- **後端**：`/api/exchange-rate?from=JPY|THB|VND`（白名單，其他 400，預設 JPY 相容），三個來源參數化，匯率不四捨五入
- **前端（`ledger.astro`）**：`FOREIGN_CURRENCIES` 單一設定表；切換外幣才抓該幣別匯率；外幣帳目寫 `currency`/`original_amount`/`exchange_rate`/`amount`，日幣另照舊寫 `amount_jpy`（既有日幣統計與顯示不變、不重算既有帳目）；明細與分類明細顯示泛化為任何外幣
- **編輯既有外幣帳目沿用該筆已存匯率**（原日幣行為是存檔時用最新匯率重算，舊帳台幣值會漂移，與「避免歷史失真」衝突；此為日幣唯一行為變動）
- **手動匯率輸入框搬進記帳視窗**：原在頁面頂部，會被視窗全螢幕遮罩蓋住，抓取失敗時點不到
- **驗收 d 修正（`adfec8a`）**：使用者要求上方匯率欄回歸多幣別前的行為——永遠固定顯示日幣即時匯率、🔄 只刷新日幣；泰銖/越南盾/日幣的換算匯率只在記帳視窗內的換算提示顯示，不寫入上方欄。日幣記帳仍在視窗內自行抓匯率（與上方欄同一 API、同值），未改為共用上方欄，以免動到已驗收的換算邏輯
- **本月外幣支出合計（`ad44138`）**：依每筆交易 `currency` 分組（任務指令寫 `original_currency`，實際欄位為 `currency`），各組原幣金額 + 台幣合計；台幣合計是各筆帳目當時換算後儲存的 `amount` 加總，不用今天匯率重算；只顯示本月有支出的幣別，無外幣支出時整個區塊隱藏，台幣不納入；只有日幣時外觀與原本一致
- **明確排除**：不動 RLS、不重算既有帳目、不改命名
- **驗證**：API 實測 JPY 0.20036、THB 0.951264、VND 0.001225，USD 回 400；150000 VND ≈ 184 TWD，`toFixed(4)` 會顯示 0.0012，故 VND 顯示 6 位

#### 自我驗收對照表

| 驗收項目 | 結果 |
|---|---|
| THB/VND 自動抓匯率、換算儲存、VND 大數值與精度、手動備援、原幣別/原金額/當時匯率記錄、台幣帳目三欄為空 | ✅ 使用者實測（a-g，其中 d 依上方修正調整後重測通過） |
| 上方匯率欄固定日幣、🔄 刷新日幣、各幣別換算不受影響 | ✅ 使用者實測（a-f） |
| 本月外幣合計：純日幣一致、三幣別各一組、用當時匯率、無外幣時隱藏、VND 大數值、台幣不納入 | ✅ 使用者實測（a-g） |
| commit + push | ✅ `a8285ad`、`adfec8a`、`ad44138` |
| 文件同步（PROJECT_PROGRESS.md、PROJECT_ARCHITECTURE.md、SECURITY_AUDIT.md） | ✅ 本次完成 |

---

### ✅ 首頁標題編輯、站名全站連動、靜態頁重讀與管理頁編輯入口（2026-09-25，已結案）

同一條需求線的一批 commit：`dfd6012`（首頁標題編輯）、`a4b5a05`（/admin 標題接資料庫）、`91748e6`（站名連動與分頁標題）、`ee10294`（卡片載入後重讀）、`14d4537`（/admin 編輯入口與共用邏輯）。

- **首頁標題/副標題管理員線上編輯（`dfd6012`）**：沿用「編輯狀態」機制，資料存 `status` 表 id=1，新增可空欄位 `site_title`/`site_subtitle`（站名唯一資料來源，空值回退預設，不空白）。前置 SQL 由使用者執行並單獨確認完成
- **盤點發現並修復的安全缺口**：`status` 原 UPDATE 政策是「任何登入帳號可改」（`SECURITY_AUDIT.md` 早已列為 LOW 未修復），若標題存進去，朋友帳號能從 Console 改站名；同時首頁編輯入口只判斷有無 session，朋友登入也看得到「編輯狀態」按鈕。修復：`status` UPDATE 政策改 `is_admin()`（SELECT 公開不動）、前端入口改比對 `PUBLIC_ADMIN_EMAIL`（同時修正既有「編輯狀態」按鈕的問題，屬既有行為收緊）。使用者實測非管理員 Console 寫入被拒
- **`/admin` 標題不同步（`a4b5a05`）**：管理員驗收 a 回報「訪客看到新標題、管理員仍是舊的」。根因：管理員登入後預設導向 `/admin`，該頁標題與副標題是寫死的，並非首頁存檔失敗
- **站名全站連動（`91748e6`）**：全站盤點站名出現位置後決定：首頁/管理頁頁尾版權連動；`Layout.astro` 原本**從未接收 `title` 參數**（`<title>` 永遠寫死「The Corner Table」，各頁傳入的「記帳系統 | The Corner Table」等從未生效，所有分頁標題一模一樣），修為「頁面名 | 站名」，五個子頁（trip/ledger/quotes/posts/notes）改為只傳頁面名；新增 `src/lib/site-title.ts`（`getSiteTitle()`，60 秒記憶）。**維持寫死**（同意判斷）：網頁描述、iOS 主畫面名、PWA manifest、AI 系統提示。Polaroid 頁原傳「Polaroid | 一天一句」，現顯示為兩個分隔線，不在指定範圍未動
- **靜態頁改完不即時生效（`ee10294`）**：首頁與 `/admin` 為 prerender，cards 烤進 HTML。新增 `src/lib/live-cards.ts`，載入後重讀 `cards` 表**原地更新**既有卡片（不整區重繪，保留 scoped CSS 與旅行地圖卡互動）；讀取失敗/空結果/分區卡片數不一致一律保留靜態版。順帶發現 `/admin` 卡片來源原為本機 `links.ts`（重新整理永遠舊內容，Modal 以標題比對更新，舊標題會匹配 0 列卻不報錯），改為與首頁一致（`cards` 表，失敗回退 `links.ts`）；卡片編輯 Modal 未動
- **`/admin` 編輯入口（`14d4537`）**：把首頁標題編輯邏輯抽成 `src/lib/title-editor.ts`，首頁與管理頁共用同一份，讀寫同一份 `status`；「 (管理模式)」是顯示層後綴，編輯框與寫入的永遠是純副標題值
- **已知限制**：頁面為靜態，標題編輯與分頁標題（`<title>`）要等重新部署才進靜態版；標題/頁尾/卡片以載入時重讀補償，分頁標題無補償
- **相關缺口已於 2026-09-26 補上**：`cards` 表寫入權限同樣為「任何登入帳號可改」，本批只收緊 `status`；`cards` 於 2026-09-26 比照修復（UPDATE 改 `is_admin()`，全專案唯一寫入點為管理頁卡片編輯 Modal，INSERT/DELETE 本無政策），並補上 Modal 的寫入筆數檢查（`86900aa`，被 RLS 擋下時不再誤報「已儲存」）。使用者實測管理員編輯正常、朋友帳號 Console 寫入被拒、訪客首頁正常，詳見 `SECURITY_AUDIT.md`「cards」小節
- **`/admin` 進入權限收緊（2026-09-26，`4e4c2b0`）**：原本只檢查有無 session，朋友/家人帳號登入後可打開 `/admin` 看到卡片編輯等管理介面（資料庫寫入已擋，但不該讓非管理員看到後台），與先前修過的 `ledger.astro` 同類。比照 `ledger.astro` 做法：已登入但 email 不等於 `PUBLIC_ADMIN_EMAIL`（不分大小寫；未設定一律拒絕）→ alert「僅管理員可使用管理頁面」並導回首頁（非導去登入頁）；未登入維持導向 `/login`；頁面內容預設 `display:none`，通過檢查才顯示。使用者實測管理員正常進入、朋友帳號被導回首頁並提示、未登入導向不變、手機/桌機正常（a-d 全數通過）
- **驗證**：每個 commit 皆 `astro check`（錯誤數不增；共用模組化後由 1562 降至 1537）與 `astro build` 通過，本機以模擬資料驗證核心邏輯

#### 自我驗收對照表

| 驗收項目 | 結果 |
|---|---|
| 首頁標題編輯：管理員存檔生效、重整保持、訪客無入口且 Console 寫入被拒、無資料回退預設、頁尾/分頁標題不受影響 | ✅ 使用者實測（a-e；a 因 `/admin` 硬編碼問題另修） |
| `/admin` 標題同步 | ✅ 使用者確認 |
| `/admin` 編輯入口：兩頁互相同步、副標題後綴不被存入、讀取失敗回退預設、非管理員進不了 /admin、手機/桌機 | ✅ 使用者實測（a-f） |
| 站名連動（頁尾、五個子頁分頁標題） | ✅ 使用者確認正常（2026-09-26） |
| 卡片載入後重讀 | ✅ 使用者確認正常（2026-09-26） |
| commit + push | ✅ `dfd6012`、`a4b5a05`、`91748e6`、`ee10294`、`14d4537` |
| 文件同步（PROJECT_PROGRESS.md、PROJECT_ARCHITECTURE.md、SECURITY_AUDIT.md） | ✅ 本次完成 |

### ✅ Google 地圖收藏整批匯入（管理員專用 `/import`，2026-12-19，已結案）

commit：`e9cb78a`（分頁讀取、「未分類」支援、`.gitignore` 加 `*.csv`）、`2323ffc`（匯入頁）。

- **功能**：上傳 Google Takeout 的「想去的地點.csv」（只在瀏覽器讀取與解析）→ 網址轉 `place_id` → 查座標/地址/類型 → 只留日本、依都道府縣分組 → 整組或個別指定行程 → 寫入 `spots`（`status='want'`，CSV 備註寫入 `note`）。可重複匯入：`place_id` 相同者自動略過
- **判斷規則**：「可能重複」= 30 公尺內，或 100 公尺內且名稱相近；「可能對錯」= 搜尋型網址或名稱搜尋備援取得。兩者「全選」不勾，需逐筆決定
- **類型對應**：依 Google `types` 由具體到籠統對應既有類型名稱，對不到留空；藥妝/服飾/生活用品只填主類型「購物」（避免被當連鎖店而在地圖隱藏）
- **查詢方式與費用**：網址轉換用 Resolution API（`mapstools.googleapis.com/v1:resolveMapsUrls`，沿用既有金鑰，使用者已在 Cloud Console 加入「Maps Experience agent tools API」限制清單）；詳情只取 Essentials 欄位（名稱沿用 CSV 標題，不查 `displayName`）。查詢結果快取於管理員瀏覽器 localStorage 30 天
- **⚠️ 同批修掉的地雷**：Supabase 單次查詢上限 1000 筆，`TripPlanner.astro` 原本一次讀全部 `spots`，超過後最舊的景點會從網站消失。新增 `src/lib/fetch-all.ts` 分批讀取（SSR 與瀏覽器端兩處）。目前總數 430，尚未觸發分批
- **「未分類」**：類型為空的景點，編輯視窗不再自動預選第一個類型；景點篩選列新增「未分類」
- **匯入實績**：CSV 共 2251 筆；匯入前 `spots` 190 筆，試匯入 3 筆、正式匯入 237 筆（失敗 0），匯入後 430 筆。其餘組別暫未匯入，日後重新上傳同一份 CSV 即可補匯
- **查詢失敗紀錄**：第一次完整查詢有 203 筆失敗，第二次全部成功；推測為暫時性限速（未查證），未改程式碼
- **已知限制**：匯入後不能把景點搬到別的行程（不在本任務範圍）；「開始查詢」會重置各組的行程選擇；新建行程後需重新查詢才會出現在選單；單一行程景點很多時，AI 助手每次提問帶入的內容與費用會增加

#### 自我驗收對照表

| 驗收項目 | 結果 |
|---|---|
| a. 非日本景點略過、日本景點依都道府縣分組 | ✅ 使用者實測 |
| b. 網站已有的景點標「已存在」、不重複寫入 | ✅ 使用者實測 |
| c. 可整組指定行程、個別改行程或取消勾選 | ✅ 本機測試 + 使用者實際匯入操作 |
| d. 匯入景點在行程地圖與清單正確顯示 | ✅ 使用者確認（試匯入與正式匯入，頁面速度正常） |
| e. 同一份檔案再匯入，已匯入的被略過 | ✅ 使用者實測（已存在 95 → 98，即試匯入的 3 筆） |
| f. 朋友帳號打不開匯入頁 | ✅ 使用者實測 |
| g. repo 中搜尋不到 CSV 或收藏資料 | ✅ 目前追蹤檔與全部 git 歷史皆無 `*.csv`，歷史內容無收藏網址 |
| 總筆數核對 | ✅ 430 = 190 + 3 + 237 |
| 文件同步（PROGRESS、ARCHITECTURE、ARCHITECTURE_V2、SECURITY_AUDIT） | ✅ 本次完成 |

### ✅ Google 地圖金鑰拆分（2026-12-21，已結案）

commit：`0a40a40`。

- **原因**：原本只有一把金鑰，寫在網頁原始碼裡且「應用程式限制」為「無」（Cloud Console 截圖確認），任何來源都能使用
- **做法**：新增伺服器專用金鑰（只限 Geocoding API）放在 Vercel `GOOGLE_MAPS_SERVER_KEY`，`ai-assistant.ts` 改讀它；原本的網頁金鑰加上網站限制。各金鑰的設定見 PROJECT_ARCHITECTURE.md「Google Maps Platform」
- **過程中的問題**：第一次設定把網站限制加到伺服器金鑰上（兩把設反），網頁功能全部正常、只有 AI 助手失敗；反向測試發現網頁金鑰仍無限制，調換後解決
- **未做**：舊的網頁金鑰沿用、沒有換新；公開期間是否被他人使用過，尚未到 Cloud Console 查用量

#### 自我驗收對照表

| 驗收項目 | 結果 |
|---|---|
| 行程頁地圖、地點搜尋、點地圖帶出地址、地址自動定位 | ✅ 使用者回報完成（限制生效後重測） |
| `/import` 查詢（先清除暫存再查） | ✅ 使用者回報完成 |
| AI 助手新增景點 | ✅ 使用者回報完成 |
| 別的網站來源 / 不帶來源無法使用網頁金鑰 | ✅ 實際呼叫：Places API (New)、Resolution API、Geocoding 皆被拒絕；帶本站來源的 Places、Resolution 正常 |
| repo 中沒有金鑰 | ✅ 搜尋全部 git 歷史無 Google 金鑰格式字串 |
| 文件同步（PROGRESS、ARCHITECTURE、ARCHITECTURE_V2、SECURITY_AUDIT） | ✅ 本次完成 |

### ✅ 貼連結新增景點 + 新增時選擇所屬行程（2026-12-21，已結案）

commit：`0936f52`。

- **功能**：新增景點視窗第一欄可貼 Google 地圖連結（手機分享短網址、電腦完整網址、含店名的分享文字皆可），帶入名稱、地址、座標、類型/子類型；狀態仍為「想去」
- **與整批匯入並用**：平常定期重新從 Takeout 匯入，需要即時加入時貼連結。兩邊的 `place_id` 一律存**網址轉換回傳值**（不用地點詳情的 `place.id`），重新匯入時才認得出已加過的景點
- **重複提醒**：相同 `place_id` 顯示「已在哪一趟」，位置很近且名稱相近顯示「可能重複」，皆仍可儲存
- **所屬行程**：僅新增時顯示，只列出可編輯的行程（`canEditItinerary`，與 RLS 的 `can_edit_trip()` 一致），預設目前行程；編輯景點時不顯示、`trip_id` 維持原值（景點搬行程仍不做）。沒有任何可編輯行程時停用儲存
- **順帶修正**：地址欄原本只要失去焦點就重新定位，會用地址推算的座標蓋掉精確座標；改為地址有改才重新定位
- **共用程式**：網址轉換函式從匯入頁搬到 `src/lib/maps-link.ts`
- **已知情況**：帶入的地址為 Google 回傳格式，可能中英混合；在網站上刪掉、但仍在 Google 收藏清單裡的景點，下次整批匯入會再列為新景點
- **驗證**：`astro check` 錯誤 1535 → 1411（補型別標註）、`astro build` 通過、網址擷取 15 組自製字串測試通過；本機用實際短網址跑通（寫入以攔截方式模擬）

#### 自我驗收對照表

| 驗收項目 | 結果 |
|---|---|
| a. 手機分享短網址帶入並儲存，地圖位置正確 | ✅ 使用者實測 |
| b. 電腦網址列完整網址可用 | ✅ 使用者實測 |
| c. 連同店名文字貼上可用 | ✅ 使用者實測 |
| d. 已存在地點出現提醒、仍可儲存 | ✅ 使用者實測 |
| e. 非地圖連結顯示訊息、欄位不變 | ✅ 使用者實測 |
| f. 編輯視窗無貼連結欄位；搜尋新增、手動新增照舊 | ✅ 使用者實測 |
| g. `/import` 查詢正常 | ✅ 使用者實測 |
| h. 貼連結新增的景點，整批匯入時標為「已存在」 | ✅ 使用者實測 |
| i. 存到非目前行程：出現提示、只在該行程看得到 | ✅ 使用者實測 |
| j. 協作者的行程選單只有可編輯的行程 | ✅ 使用者實測（臨時協作者**已移除**，使用者確認） |
| k. 編輯景點時無行程選單 | ✅ 使用者實測 |
| 文件同步（PROGRESS、ARCHITECTURE、ARCHITECTURE_V2、SECURITY_AUDIT） | ✅ 本次完成 |

---

### ✅ 行程與國家排序 + 預設行程（2026-12-23，已結案）

commit：`7e6b939`（讀取端）、`df15c6f`（行程排序與預設）、`3e9aefc`（國家排序）。

- **行程順序**：依國家順序 → `trips.sort_order` → `created_at`。行程列旁「排序」按鈕（僅管理員），視窗內 ↑↓ 調整、★ 設定/取消預設
- **預設行程**：`trips.is_default`，全站最多一筆（部分唯一索引）。進頁面先打開它；切到它的國家也打開它；沒有預設則開依順序第一個有行程的國家的第一趟。星號只有管理員看得到
- **國家排序**：沿用收藏頁「管理國家」的 ↑↓，改為整批重新編號並檢查受影響筆數，行程頁國家列即時更新
- **初始畫面**：國家列與行程按鈕不再於建置時預先渲染，改為「載入中」後由瀏覽器畫出
- **共用規則**：`src/lib/trip-order.ts`（行程頁、收藏頁、`/import` 共用）
- **驗收**：任務書 a–j 使用者實測全部通過

---

### ✅ 改版第 0 階段：住宿不公開 + 現有問題修正（2026-12-23，已結案）

規格：`TRIP_REDESIGN_SPEC.md` 第 10 節。commit：`4c36692`（不依賴資料庫）、`647d132`（勾選框）。

- **住宿不公開**：只有站長與該行程協作者讀得到（RLS）；景點表單新增「只給我和協作者看」，類型選住宿自動打勾。新增或改成住宿時資料庫一律設為不公開，要公開需儲存後再編輯取消
- **安全修正**：資料庫文字轉義、外部連結只放行 http/https
- **協作者登入**：只有協作權限的帳號不再被收藏頁登出，行程頁顯示「登出」
- **行程模式**：換行程不再疊上整趟景點標記
- **舊版畫面**：訪客看到的是「少一站」，不顯示「這一站不公開」（新版才補）
- **驗收（2026-12-23，使用者委託代測）**：
  - 第 1、4、5、7 項：正式站實測通過（訪客與站長畫面、新增住宿訪客讀不到、攻擊字串顯示原文、行程模式只有當天標記）；測試資料三筆已刪除
  - 第 2、3、6 項：以 SQL 模擬身份驗證資料庫權限通過（在會還原的交易內）。**未用真實朋友／協作者帳號登入實測畫面**；純協作者登入放行僅在本機以假登入測過
  - 發現：住宿附的照片可被訪客列出，**同日已修復**（收緊 `travel_images`/`post_images` 的 SELECT 政策）

---

### ✅ 改版第 1 階段：`/trip-new` 骨架與景點頁（2026-12-23，已結案）

規格：`TRIP_REDESIGN_SPEC.md` 第 10 節。commit：`406f9bc`、`c61b589`、`2e135c6`、`fe5b4a3`、`a0b292f`。不加資料表、不需執行 SQL、不裝套件。現有 `/trip` 未改。

- **範圍**：外框四分頁（行程／收藏／更多先顯示「製作中」）、行程切換（站長可設預設、移動、新增）、登入、地圖與群聚、清單／搜尋／篩選、景點詳情與表單、貼連結、到 Google 地圖找、長按新增、排進某天、選取多個、復原
- **和規格不同**：沒指定分頁時開「景點」；沒有天數的行程在面板裡先開 3／4／5／7 天；新增行程暫無「出發日」；「搬到別趟」「改所屬行程」等第 2 階段；AI 按鈕等第 5 階段；登入面板多一行內建瀏覽器提示；照片只傳 `travel_images`
- **其他頁面受影響處**（`Layout.astro`）：Tabler Icons 固定 `2.47.0`、下拉刷新略過 `[data-no-ptr]`、新增 `viewportFit`／`noindex` 參數
- **已驗**：`node --test` 15 項通過、`astro check` 錯誤數不增（1370）、建置通過；開發伺服器上訪客視角（真實資料，唯讀）375／360／1440 寬；站長、行程協作者、陌生帳號、離線與所有寫入流程用**假資料庫**測過（含注入字串顯示原文、寫入被擋時資料不動）
- **正式站實測（2026-12-23，站長帳號，只用自建的【測試】行程與景點，驗完已刪除）**：新增行程與景點、重新整理後仍在、編輯、評價與復原、開天數、排天與復原、批次改住宿（自動不公開）與復原、批次標去過與復原、批次刪除
- **手機實機驗收（使用者，全部通過）**：清單下拉不重新整理、返回鍵只關面板、地圖縮放與長按新增、貼 Google 地圖分享連結、上傳景點照片（第 0 階段收緊儲存權限後首次實際上傳）、登出後以 Google 登入回到原畫面、登出狀態看不到住宿

---

### ✅ 改版第 2 階段：資料庫與「搬到別趟」（2026-12-23，已結案）

規格：`TRIP_REDESIGN_SPEC.md` 6.3、第 10 節。commit：`5e33968`（規格 SQL 修訂）、`480c821`（功能）。現有 `/trip` 未改。

- **資料庫（使用者已執行）**：`trip_schedule` 表、`day_spots.is_done`、`japan_items.purchased_at`、`move_spots` 函式
- **功能**：多選後「搬到別趟」（6 秒可復原）、編輯景點可改「所屬行程」、新增行程可填「出發日」（選填）。沒有別趟可編輯時，搬移按鈕與欄位不顯示
- **和規格不同**：新增行程的出發日欄位本階段先加（第 3 階段才看得到效果）
- **復原不是一次完成**：搬移本身全部成功或全部不動；復原是「搬回、放回安排、放回走法」分次寫入，中途斷線可能只還原一部分
- **已驗**：`node --test` 15 項通過、`astro check` 1370（未增加）、建置通過；假資料庫測搬移／復原／失敗不動／表單改行程／協作者清單／出發日失敗；權限模擬 7 項全符合
- **正式站實測（站長帳號，只用自建的【測試】行程與景點，驗完已刪除，真實資料筆數前後一致）**：搬 3 個景點後復原，天數、順序、抵達時間、停留時長、兩筆走法都回來；再搬一次不復原，安排移除、同批走法保留、跨行程走法移除；編輯景點改所屬行程成功；帶出發日新增行程成功；舊 `/trip` 行程模式、交通方式新增、時間記錄、刪除行程正常
- **手機實機驗收（使用者，全部通過）**：新增測試行程並填出發日、搬到別趟後復原、編輯景點改所屬行程
- **第 3 階段計畫要處理**：**既有行程**還沒有地方填出發日（「行程設定」排在第 5 階段）

### ✅ 改版第 3 階段：行程頁（2026-12-23 開工，2026-12-24 結案）

規格：`TRIP_REDESIGN_SPEC.md` 4.2～4.4。**不需執行 SQL**、未裝套件、現有 `/trip` 未改。全部做完才由使用者一次驗收。

- **使用者核准的決定**：既有行程的出發日先在總覽加小面板填（只有站長看得到，第 5 階段併進行程設定）；預設分頁改回規格 3.2
- **A 批（已推送）**：行程頁的總覽與單日時間軸、地圖編號與虛線、每站的時間／前後移／移到別天／移出、天的標題／新增／對調／刪除
- **A 批已驗**：`node --test` 21 項通過、`astro check` 1370（未增加）、建置通過；假資料庫測上述寫入與復原、寫入被擋時資料不動、訪客看到「這一站不公開」且沒有日期與編輯按鈕、協作者可編輯、切換分頁時地圖標記不殘留。正式站尚未實測（排在三批做完後）
- **B 批（已推送）**：拖曳把手與鍵盤上下鍵排序、「加入景點」清單（依離最後一站距離排序、可連續勾選、可直接新增景點）、「順路還可以去」。順手修掉面板重畫時滑入動畫重播的閃爍（`sheet.ts`）
- **B 批已驗**（假資料庫）：實際拖曳往下／往上、寫入被擋時畫面退回原順序、鍵盤排序與復原、加入／移出／搜尋／復原、順路排進指定位置與復原。**手機實機拖曳尚未驗**
- **C 批（已推送）**：兩站之間的地圖連結與走法新增／修改／刪除、整天路線分段、出發日小面板（站長）、下一站卡片與「到了」（含「改回還沒到」）、今天紅點、預設分頁改回規格 3.2（第 1 階段的「沒指定分頁開景點」到此結束）
- **C 批已驗**（假資料庫）：下一站與到了／復原／景點寫入失敗時撤回、走法增刪改與網址檢查、1／5／6／10 站分段、出發日設定／修改／清除／復原／寫入被擋、站長／協作者／訪客的預設分頁
- **和規格／原型不同**：地鐵圖按鈕等第 5 階段（修改走法時原分類保留）；注意事項先只顯示
- **正式站實測（2026-12-24，站長帳號，只用自建的【測試】行程與 6 個景點，驗完已刪除；真實行程的景點數、天數、58 筆安排、6 筆走法前後一致）**：開 5 天、排站、順路排進、實機滑鼠拖曳後重新整理順序仍在、時間、移到別天、移出、天的標題／對調／新增／刪除(空的與有安排的)、走法增刪改、整天路線、出發日設成昨天打開即第 2 天、到了、同一間住宿兩天互不影響；訪客金鑰讀不到住宿與出發日
- **實測中修正**：空白的一天加完景點後地圖只停在第一站，改為關閉面板時顯示整天（`21268cd`）
- **手機實機驗收（使用者，2026-12-24，全部通過）**：含手指拖曳。驗收是做在「2026東京行」上，驗完依使用者選擇清掉該次新增的 6 天、5 筆安排與出發日，兩個景點狀態改回「想去」；景點與走法未刪，清完總安排 58、走法 6

### ✅ 改版第 4 階段：收藏頁（2026-12-24 開工並結案，分 A／B／C 三批）

規格：`TRIP_REDESIGN_SPEC.md` 4.9、4.10。**不需執行改資料庫的 SQL**、未裝套件、現有 `/trip` 未改。全部做完才由使用者一次驗收。

- **使用者核准的決定**：手機多存一份收藏品項與自己的想買清單(唯讀)。限制：網站沒有 Service Worker，完全沒網路時無法重新打開網頁，只有「讀不到資料庫」或分頁本來就開著時看得到
- **A 批(已推送)**：收藏分頁圖鑑(手機兩欄)、範圍(這趟＋一般／這國全部／只看一般／其他國家)、搜尋、分類與子分類、品項詳情與照片放大；收藏權限判斷(`permissions.ts`)
- **A 批已驗**(假資料庫)：換行程收藏跟著換、單獨換收藏國家時行程不動、搜尋與分類、詳情；`node --test` 26 項通過、`astro check` 1370(未增加)
- **B 批(已推送)**：圖鑑與詳情的愛心、數量加減、朋友託買清單；新增／編輯／刪除品項，照片在按儲存時才上傳(`japan_images`)。站長重新加回想買時清掉舊的 `purchased_at`
- **B 批已驗**(假資料庫)：愛心／數量／減到 0 與復原、寫入被擋時數字不變、必填檢查、未儲存關閉會詢問、選照片時不先上傳、新增／編輯／刪除、注入字串顯示原文
- **C 批(已推送)**：想買清單(依分類分組、數量、打勾、隱藏買到的、清空勾選、站長切換看誰的)、探索日本(圖鑑搜尋結果下方)、收藏的離線備存(只存自己的想買紀錄)
- **C 批已驗**(假資料庫)：打勾／復原／清空／寫入被擋、切換朋友時數量唯讀、朋友／行程協作者／國家協作者／訪客各自看到的愛心與按鈕、讀不到資料庫時清單仍在且不能改；`node --test` 26 項通過、`astro check` 1370、建置通過
- **正式站實測(2026-12-24,站長帳號,只用測試品項)**：新增、編輯、愛心、數量、打勾、復原、清空勾選、拿掉、刪除、探索日本搜尋皆通過；真實收藏前後一致(288 樣、想買 73、買到 0)。沒有在正式站上傳照片
- **手機驗收(2026-12-24)**：使用者回報皆通過，指示結案。兩個「【測試】」品項已永久刪除，真實收藏前後一致(288 樣、想買 73、買到 0)。國家協作者的限制只在假資料庫驗過
- **結案前小修**(`697b814`)：使用者查得 `wishlist_items` 兩個外鍵皆為 CASCADE，刪品項確認框改為講明朋友的想買紀錄會一起刪掉
- **和規格／現在不同**：站長重新按愛心會清掉舊的「買到了」；「網友推薦」篩選鈕只在有這類品項時出現；探索日本公開開關等第 5 階段

### ✅ 改版第 5 階段：更多與 AI（2026-12-24 開工並結案，分 A／B／C／D 四批）

- **A 批(已推送)**：「更多」清單、注意事項(站長可修改)、行程設定(圖示、名稱、描述、出發日、國家、注意事項)、協作者
- **A 批已驗**(假資料庫)：儲存與寫入被擋、協作者新增／改權限／移除、訪客與協作者只看到帳號、注入字串顯示原文。正式站尚未實測
- **刪除行程、國家、景點類型、收藏分類已開放**(2026-12-24)：使用者貼 `pg_constraint` 查詢結果(18 條外鍵)與預期一致後打開。收藏分類在用也能刪，收藏變成沒有分類
- **B 批(已推送)**：交通方式(存過的走法、查兩個景點怎麼走)、優惠券、地鐵圖(點圖放大拖著看、每趟指定分類)、走法可指定地鐵圖分類並直接開圖
- **B 批已驗**(假資料庫)：新增／修改／刪除、寫入被擋、站長／協作者／訪客。圖片上傳只驗到請求有送出，正式站未實測(正式站目前沒有優惠券與地鐵圖)
- **C 批(已推送)**：國家(新增／修改／排序)與收藏協作者、景點類型與子類型、收藏分類、探索公開開關、沒有歸屬的景點、匯入連結
- **C 批已驗**(假資料庫，含四種刪除；國家、類型「有在用就不給刪」，分類刪除後收藏保留)。正式站尚未實測
- **D 批(已推送)**：AI 助手面板(頂列按鈕與「更多」，只有站長)；`/api/ai-assistant` 回應多 `changed`，有跑工具就重讀資料。工具、權限、模型設定不變
- **D 批已驗**(假的 AI 回應)：成功、失敗、半途逾時都正確重讀。真的 AI 尚未在正式站測
- **順手修正**(2026-12-24 正式站測試時發現)：新增行程帶出發日後，要重新整理才看得到日期
- **正式站只讀檢查通過**(2026-12-24，站長帳號)：「更多」各面板讀得到真資料、刪除按鈕未出現、AI 面板打得開、console 無錯誤
- **正式站寫入測試通過**(2026-12-24，只用「【測試】」資料)：建立國家／類型／子類型／分類／行程／品項、行程設定與注意事項、真的 AI 加景點(畫面自動更新)、類型與國家有在用被擋、分類刪除後品項保留、刪行程(搬走／一起刪)。測試資料已刪除，公開可讀的 14 張表前後指紋相同(不公開景點、協作者、出發日不在比對範圍)
- **使用者驗收通過**(2026-12-24)：刪行程搬到別趟、AI 加景點畫面馬上更新、上傳圖片、朋友帳號協作者加入與移除，四項皆通過
- **測試資料已清除**：「【測試】」國家與行程、景點全部刪除，公開可讀的 14 張表與測試前指紋相同。使用者確認結案

### ✅ 改版第 6 階段：對調（2026-12-24 開工並結案）

- **頁面已對調並上線**(`55de1f3`)：`/trip` 是新版；舊版在 `/trip-old`(noindex，無入口連結)；`/trip-new` 以 302 轉到 `/trip`(清理時再改 301)；首頁「旅行地圖」三個子連結各開對應分頁
- **正式站檢查通過**(2026-12-24)：轉址保留參數、`/japan`、`/travel`、首頁卡片、`/admin` 匯入連結、舊版登入狀態正常
- **想買紀錄讀取已收緊**(2026-12-24，使用者執行 SQL)：朋友只讀得到自己的，站長看得到全部。確認：全部 46 筆，模擬陌生帳號 0 筆；站長畫面仍列出朋友
- **使用者驗收**(2026-12-24)：訪客、行程協作者、收藏協作者、站長(含 Google 登入導回)通過。朋友標不了東京行的想買：查得東京行沒有任何協作者(沖繩行有一位)，行程收藏要該趟的「可調整想買清單」權限，屬既有設計；待使用者加上權限後複測
- **測試資料已清除**：「【測試】行程」已刪，公開可讀的 14 張表與建立前指紋相同
- **之後另開任務**(2027-01-07 後且使用上沒問題)：刪除 `/trip-old`、舊元件與舊樣式，`/trip-new` 轉址改 301
- **退回方式**：`git revert 55de1f3` 後 push
- **想買權限調整**(2026-12-24)：朋友名單上的人都能標限定某趟行程的品項。使用者已執行 SQL(`can_wishlist_item`，確認 29／29)，`permissions.ts` 已同步並推上線。朋友複測通過，使用者確認第 6 階段結案(2026-12-24)

### 景點地圖：點地標直接新增（2026-12-24）

- 景點分頁點地圖上的地標 → 資訊卡(名稱、地址、類型、Google 地圖) → 「加入這趟」按一下就存。已存過顯示「看這個景點」；別趟存過或附近有相似景點只提醒
- 只有能編輯該行程的人可點；行程分頁、訪客點地標沒有反應；長按與貼連結照舊
- **本機已驗**(假資料庫 + 真的 Google 地圖)：加入、寫入被擋、已存過、換卡片、行程分頁與訪客無反應、右鍵仍開表單
- **使用者手機實測通過**(2026-12-24)

### 交通方式：走法可以附圖片（2026-12-24）

- 「記下／修改走法」多一欄「圖片」(多張、可移除)，「怎麼去下一站」顯示縮圖、點一下放大。欄位 `spot_transport_routes.images` 已由使用者執行 SQL 新增
- 要還原：先 revert 程式，再 `alter table public.spot_transport_routes drop column images`(會一併刪掉已存的圖片網址)
- 順帶修正：「怎麼去下一站」的「大眾運輸」按鈕是白字白底看不見，原因是兩段 `.ta-quick` 樣式互相覆蓋
- **本機已驗**(假資料庫)：新增、修改、移除、上傳失敗、寫入被擋、刪除後復原、放大、訪客唯讀、手機與電腦寬度；景點表單照片重測
- **使用者手機實測通過**(2026-12-24)

### 自動更新與重新整理按鈕（2026-12-24）

- **背景**：使用者把網站加到手機主畫面，沒有瀏覽器的重新整理鈕；`/trip` 的下拉刷新在改版時關閉(清單在區塊內捲動，會誤觸)
- 離開超過 5 分鐘再回來自動重讀資料，分頁、天數、搜尋、捲動位置與地圖不變；「更多」最上面有「重新整理」與上次更新時間；網站有新版時整頁重新載入。下拉手勢討論後先不做
- 不涉及 SQL、權限或新的寫入，`SECURITY_AUDIT.md` 無須更新
- **本機已驗**(假資料庫)：2 分鐘不更新、6 分鐘更新、開著面板延後到關閉後、手動更新、讀取失敗維持原畫面、搜尋與捲動保留、更新途中標想買不被蓋掉、新版整頁載入
- **使用者手機實測**(2026-12-24)：手動按鈕通過；自動更新第一次**未通過**。推定原因是手機把 App 凍結，「離開」事件等回來才送達，算成離開 0 分鐘(本機模擬此情況可重現，未在實機確認)。已改看資料距上次更新多久，並加上重試與 15 秒時限；**修正後複測通過**(2026-12-24)

### 拖照片上傳、收藏／優惠券／地鐵圖可放多張（2026-12-24）

- 所有照片欄位(景點、走法、收藏、優惠券、地鐵圖、`/posts`、`/notes`)都能把照片拖進表單新增，放在表單任何位置都算；手機維持原本的按鈕
- 收藏、優惠券、地鐵圖原本只能一張，使用者要求改成多張：三張表各新增 `images` 欄位，`image_url` 保留為封面
- HEIC、TIFF 拖進來會擋下並提示轉成 JPG(多數瀏覽器打不開)；非圖片也擋下
- 順手修正：表單左上角「←」原本會直接丟掉沒存的內容，現在和 ✕ 一樣先問
- 三個欄位的 SQL 已由使用者執行(2026-12-24，回傳 3 列 ARRAY)，之後才推送上線
- **本機已驗**(假資料庫，拖放以程式模擬)：五種表單拖入多張、移除、儲存；上傳失敗後重試不重傳；舊的單張照片可再加；拖文字、拖頁面上的縮圖、放在表單外都不誤加；手機寬度；`/posts`、`/notes` 預覽。真正從桌面拖檔案見下一條
- **使用者電腦實測通過**(2026-12-24)

### 行程注意事項：分成多則，可放文字、圖片、文件（2026-12-24）

- 使用者決定：每則自己選要不要公開(預設不公開)；站長和可編輯這趟的協作者都能新增、修改、刪除
- 一則一張卡片，可排序；圖片、PDF、Word、Excel、PowerPoint、純文字，單檔 20MB。原本 `trips.note` 三趟都是空的，沒有資料要搬，欄位保留給 `/trip-old`
- 新表 `trip_notes` 與私人空間 `trip_files`：SQL 已由使用者執行(2026-12-24，回傳 4／7／false／20971520)，之後才推送上線
- **本機已驗**(假資料庫)：文字／圖片／文件／混放、修改、移除附件、排序、刪除連帶刪檔、寫入失敗重試不重傳、放棄後清掉已上傳的檔案、附件網址讀取失敗與恢復；站長、協作者、朋友、訪客看到的內容；手機與電腦寬度；其他照片欄位重測。
- **正式資料庫已驗**(訪客身分)：新增注意事項被拒(42501)、上傳檔案被拒(RLS)。「不公開的內容朋友讀不到」要等有資料後由使用者實測
- **使用者實測全部通過**(2026-12-24)，含不公開的那則別人看不到、手機開附件

### 手機看圖改成全螢幕、可縮放（2026-12-24）

- 使用者回報：手機打開圖片時貼在畫面最下面，不置中也不能放大
- 原因：照片是放在從底部滑出的面板裡，面板高度跟著圖片走，所以矮的圖會貼底；收藏的照片沒有做放大，其他照片只有「點一下變三倍寬」，不支援兩指縮放
- 改成全螢幕深色看圖畫面，景點、收藏、優惠券、地鐵圖、交通方式、注意事項共用：置中、兩指縮放(最多 8 倍)、點一下放大到點的位置、再點縮回、拖曳不會拖出畫面；電腦可用滾輪
- **本機已驗**：手機與電腦寬度置中、模擬兩指縮放與拖曳、返回與 ESC、讀不到圖片的提示、透明背景的圖；單元測試 44/44。**使用者手機實測通過**(2026-12-24)

### 地鐵圖可以修改、可以放文件（2026-12-24）

- 使用者要求：地鐵圖要能上傳檔案，已上傳的要能編輯。原因：「修改」從來沒做過(舊版也沒有)，不是壞掉
- 新增鉛筆按鈕，名稱、分類、網址、圖片、文件都能改；圖片與文件同一個框，至少放一個。文件格式與大小同注意事項附件
- 改分類後舊分類沒有圖時，行程關聯與走法引用一起改到新分類；舊分類還有別的圖就只移這一張
- 移除文件、刪除地鐵圖會真的刪文件；圖片沿用原本做法不刪檔。`/trip-old` 看不到文件，只放文件的地鐵圖在舊版是破圖(舊版凍結不改)
- 欄位 `files` 與公開空間 `subway_files`：SQL 已由使用者執行(2026-12-24，回傳 jsonb／3／true／20971520)，之後才推送上線
- **本機已驗**(假資料庫)：只放文件／混放、修改、換文件、改分類兩種情況與走法引用、寫入失敗重試不重傳、放棄後清檔、刪除、訪客看得到文件但沒有按鈕、手機寬度；注意事項附件與優惠券照片重測；單元測試 45/45
- **正式資料庫已驗**(訪客身分)：上傳到 `subway_files` 被拒(RLS)、列不出檔案、原有地鐵圖正常
- **使用者實測全部通過**(2026-12-24)，含手機開 PDF、改分類、刪除

### 收藏圖片被裁切（2026-12-25）

- 使用者回報：收藏頁和收藏資訊頁的圖片太大、只看得到一部分，打開圖片才正常
- 原因：圖片框 `.ta-pic`、`.ta-bigpic` 的格子高度沒有固定，圖片的 `height: 100%` 失效，`object-fit: contain` 等於沒作用，直的圖超出框框被裁掉。正式站量測：載入的 190 張有 132 張被裁
- 修法：樣式加一行固定格子大小，不用重新上傳圖片。部署後在正式站手機寬度重量：190 張被裁 0 張
- **使用者實測通過**(2026-12-25)

### 行程頁：從地圖上挑存過的景點（2026-12-25）

- 使用者要求：排行程時，地圖上要看得到存過的景點，點了直接加進去。原本只能從文字清單挑，地圖只畫當天已排的站
- 使用者選定：按按鈕才顯示、點了先出小卡再按加入
- 選某一天後按地圖左上角「挑景點」或清單下方「從地圖挑」；手機地圖放大成整頁。小卡寫類型、地區、離最後一站多遠、排在別的哪幾天，按「加入第 N 天」加到當天最後，可復原，地圖不移動，可以連續加
- 不顯示：去過的、沒有座標的；連鎖店規則同景點頁。只有能編輯這趟的人看得到按鈕，總覽與離線時沒有。沒有資料庫變更
- **本機已驗**(假資料庫，手機與電腦寬度)：加入、寫入失敗、復原、連續加、空的一天、切換天數、疊在同一處、地圖收起時進入、換分頁與換行程、離線、訪客與協作者權限；重測景點頁地圖與「加入景點」清單；單元測試 46/46
- 過程中修正：手機的「復原」提示會蓋住「完成」，改成往上移
- **正式站已驗**(未登入)：行程正常顯示、看不到挑景點按鈕
- **使用者實測全部通過**(2026-12-25)，手機與電腦

### 商圈與個人必去，第 1 階段：資料庫與個人必去（2026-12-25，已結案）

- 規格 `ZONE_SPEC.md`；原型 `zone-prototype/` 不入版控。這階段畫面上沒有商圈
- **SQL 已由使用者執行**：新表 `zones`(14 區)、`spot_marks`，`day_spots` 加 `zone_id`。站長與陌生帳號試寫五項皆正常；訪客實查讀得到 14 區、讀不到 `spot_marks`、不能新增商圈，原有 73 筆安排不變
- **規格漏掉的一段**：`day_spots` 的寫入規則要求景點和那一天同一趟，商圈那一列會被擋下。已補改規則並寫回規格 4.1～4.3
- 景點詳情有「標成必去」(可復原)，清單有自己的星星、同一組排前面，類型列有「我的必去」；站長在詳情看得到誰也想去。訪客按了出現登入，未受邀帳號沒有按鈕
- 現有程式遇到商圈的列不顯示也不出錯，排序時商圈留在原位；AI 助手同樣處理
- `fetch-all.ts` 加可選參數 `tieBreak`，給沒有 `id` 欄位的資料表用
- **本機已驗**(假資料庫，手機與電腦寬度)：標、拿掉、復原、寫入失敗、離線、讀取失敗、六種身份、名稱夾帶程式碼；放入假的商圈列後拖曳、加入、順路加入、移到別天、整天路線、從地圖挑；單元測試 51 項、`astro check` 1370(與先前相同)、`astro build`
- **正式站已驗**(未登入)：景點與行程正常；按「標成必去」出現登入，網址停在同一個景點；沒有送出 `spot_marks` 查詢
- **使用者實測全部通過**(2026-12-25)，`ZONE_SPEC.md` 第 8 章 A 組
- **未驗**：AI 助手實際重排有商圈的那一天(只測了排序規則)，第 2 階段一併驗 → 2026-12-25 已通過

### 商圈與個人必去，第 2 階段：商圈（2026-12-25，已結案）

- 不用執行 SQL。使用者核准的六項規格補充寫在 `ZONE_SPEC.md` 2.4
- 單日：商圈與固定的點混排，可拖曳、記時間、移到別天、移出、復原；「加商圈」「加固定的點」「從地圖挑」。旅行當天的卡片是簡單版(「看這一區」「逛完了」)
- 商圈頁：必去在最上面、四種分類、直接按星星、去過的在最下面；地圖畫出範圍，必去用星星
- 景點頁預設依商圈分組；更多 → 商圈(站長)可新增、改名、點地圖選中心、拉範圍、刪除
- 返回鍵改成記錄層數(`taDepth`)，影響所有面板
- **本機已驗**(假資料庫，手機與電腦寬度)：混排、拖曳、時間、移動、重複加、移出、復原、寫入失敗、離線；返回鍵(詳情、商圈頁、選單、沒存就離開)、重新整理、無效的 `zone`；商圈新增、同名、改名、中心、範圍、刪除；六種身份；商圈頁不出現住宿；名稱夾帶程式碼；沖繩、泰國維持原樣；單元測試 60 項、`astro check` 1370(與先前相同)、`astro build`
- **正式站已驗**(未登入，`e5e93af`)：東京行依商圈分組、淺草商圈頁 22 個、直接打開帶 `zone` 的網址、按星星出現登入；沒有加入、拖曳、調整的按鈕；沖繩、泰國依地區分組，畫面沒有商圈
- **使用者實測全部通過**(2026-12-25)，`ZONE_SPEC.md` 第 8 章 B 組九項，含請 AI 助手重排有商圈的那一天(第 1 階段留下的未驗項目一併完成)
- 已排商圈的那一天，不要在 `/trip-old` 調整順序

### 商圈與個人必去，第 3 階段：我在這裡（2026-12-25，已結案）

- 不用執行 SQL。使用者核准的七項規格補充寫在 `ZONE_SPEC.md` 2.5
- 商圈頁「我在這裡」：必去在最上面，兩組各自近到遠，其他先給 6 個；開著時每家店是「帶我去」「到了」。拒絕、抓不到、離太遠、位置不夠準都維持原順序並說明
- 旅行當天的卡片改成「看下一家去哪」；商圈頁最下面有「這區逛完了」，會回到那一天
- 去過分成兩份：站長與行程協作者共用，朋友各記各的，並看得到「站長去過，推薦」。**上線後朋友的去過從零開始**
- 過程中修正：權限被收回的人清掉標記後，不再出現按了會失敗的「復原」；藍點改疊在最上面，不擋點擊
- **本機已驗**(假資料庫＋假定位，手機與電腦寬度)：在淺草、在台灣、拒絕後改允許、抓不到、沒回應、不夠準；四個重抓時機、捲動中不重排、離開就清掉；必去與去過交錯、復原(含評價)、寫入失敗、離線；六種身份、權限被收回、標記讀取失敗；逛完了回到下一站；網址、快取、請求沒有座標；單元測試 65 項、`astro check` 1370(與先前相同)、`astro build`
- **正式站已驗**(未登入，`cd697c8`，用假定位)：在淺草近到遠、先給 6 個；在台灣顯示距離不重排；抓不到時沿用上一次；只有「帶我去」、沒有「到了」；沖繩、泰國沒有這個按鈕
- **未驗**：手機真實的定位授權、鎖定再打開後的更新，要用使用者的手機確認
- **實測後調整（2026-12-25）**：使用者反映找不到「到了」，朋友又看不到出發日，所以沒有當天的卡片。使用者決定不公開出發日，改成商圈頁不開定位也能按、按鈕加上文字，朋友在單日時間軸每個固定的點都能按，打勾看朋友自己的。沒有 SQL、權限異動；規格補在 `ZONE_SPEC.md` 2.5 第 8、9 點
  - 本機已驗(手機與電腦寬度)：六種身份的商圈頁與單日、按下與改回、復原、寫入失敗、離線、重新整理後還在、站長資料不變、標記讀取失敗、不公開的站沒有按鈕、長店名；單元測試 65 項、`astro check` 1370、`astro build`
  - 正式站已驗(未登入，`b3605cb`)：商圈頁按鈕有文字，訪客只有「必去」「帶我去」，商圈頁與單日都沒有「到了」
- **使用者實測（2026-12-25）**：回報「到了」測試都通過，並指示第 3 階段結案。定位相關項目（近到遠、拒絕定位、鎖定再打開會更新）沒有逐項回報，旅行時若發現不對再另開修復

### 朋友自己的行程，第 1 階段（2026-12-25 開工，2026-12-25 結案）

規格 `FRIEND_TRIP_SPEC.md`（和原文不同的決定在 2.6）。

- ✅ 程式先看行程主人（欄位還沒建，畫面不變）：新檔 `src/lib/trip/own-trip.ts`；`permissions.ts` 的 `canEditTrip` 改收行程、新增 `canOwnTrip`；預設行程、順序、搬移、重複提醒、批次匯入都只看同一位主人的行程
- ✅ 規格 4.1 的查詢已核對，一項不符（附件規則直接放行站長）與一個舊漏洞（朋友名單模糊比對），站長同意在 4.2 一起修正，見 `SECURITY_AUDIT.md`
- ✅ 規格 4.2 的 SQL：站長 2026-12-25 執行，21 項權限測試全部正常，執行後行程 3 趟（朋友的 0 趟）、景點 491 個
- ✅ 畫面
  - 朋友名單上的人：行程清單多「我的行程」與「開一趟我的行程」，頂端標「我的／站長的」；自己的行程可改天數、商圈、景點、住宿、出發日、注意事項、搬到自己別趟、刪除（含最後一趟）
  - 先開哪一趟：網址指定的 → 上次開的 → 自己最新的 → 站長的預設。登入前自動打開的不算指定
  - 行程設定的「讓站長也看得到」：站長清單最下面多「朋友分享給你看的」，只能看，看不到住宿、日期、注意事項
  - 自己的行程沒有協作者、AI、照片上傳；注意事項一律不公開
  - 商圈清單列出這個國家的全部商圈（剛開的行程沒有景點，照原本的規則會一區都沒有）；站長的行程不變
  - 朋友刪行程先清附件再刪行程，每一步失敗都說明做到哪裡
  - 離線快取改 `trip-cache-v3`，記下帳號
- 本機已驗（手機為主，電腦寬度看過清單）：站長、協作者、訪客、未受邀的按鈕與清單和改版前相同；朋友開行程、排兩天商圈、住宿、當天卡片、注意事項、搬移、刪除與三種失敗；分享開關；別人貼網址打不開；登出再登入；被移出名單只能看；離線與換帳號不外洩；單元測試 72 項、`astro check` 1370、`astro build`
- 正式站已驗（未登入，`0398380`）：三趟行程與景點數和之前相同，沒有開行程的按鈕，沒有錯誤訊息
- **使用者實測（2026-12-25）**：回報「朋友自己的行程測試都通過了」，並指示第 1 階段結案。批次匯入頁（只改了行程過濾）沒有單獨回報結果，下次匯入時若行程選單不對再另開修復

### 複製給朋友，第 2 階段（2026-12-25 開工，2026-12-25 結案）

規格 `FRIEND_TRIP_SPEC.md`（和原文不同的決定在 2.7）。

- ✅ 核對規格 4.3 並修正：收回看行程建立時間、朋友自己複製的站長不會知道、「站長給的」用 `copy_batch` 分辨、`trips.note` 不複製；補自動撤回的測試
- ✅ 規格 4.3 的 SQL：站長 2026-12-25 執行，28 項測試全部正常並全部撤回；給兩位朋友、每份 303 個景點共花 523 毫秒，因此畫面一次最多選 10 位
- ✅ 畫面（新檔 `give.ts`、`give-rules.ts`）
  - 站長：自己行程的總覽與「更多」有「複製給朋友」；選朋友（超過 6 位有搜尋）、全部或只給必去、天數、交通方式、公開注意事項、標出必去；給過的人可以補上或另給一份；完成後有可複製的訊息，10 分鐘內可收回
  - 景點頁「選取多個」多「給朋友」，只在站長自己的行程
  - 朋友：第一次打開直接看到站長給的那一份；清單標「站長給的」，站長的必去標「站長推薦」；站長的行程可以「複製成我的行程」，按錯可以復原
- 本機已驗：
  - 站長：給三位、只給必去、選兩個景點、補上、另給一份、收回、過期、送出前與送出後斷線、資料庫錯誤、朋友被移出名單、名單讀取失敗、很長的名字、剪貼簿不能用、連按兩下只送一次
  - 朋友：第一次與第二次打開、指定網址優先、複製與復原、離線擋下
  - 協作者（不在朋友名單）、未受邀、訪客沒有新按鈕；站長看朋友分享的行程沒有新按鈕；手機與電腦寬度
  - 單元測試 76 項、`astro check` 1370、`astro build`
- 正式站已驗（未登入，`9ca7115`）：三趟行程都在，沒有新按鈕，沒有錯誤訊息
- **使用者實測（2026-12-25）**：回報「複製給朋友測試都通過了」，並指示第 2 階段結案

---

## 二、規劃中功能（尚未開始）

### /trip 整合頁面後續開發（詳見 PROJECT_ARCHITECTURE_V2.md）

1. ~~**旅行資源子分頁**：優惠券（`travel_coupons`）+ 地鐵圖分類化（`travel_subway_maps` 改全域庫 + `trip_subway_categories` 關聯表）~~ **✅ 2026-07-13 全部已上線**，詳見上方「V2 階段 5 任務一」「V2 階段 5 任務二」
2. ~~**交通查詢子分頁**：`spot_transport_routes` 表 + 行程內嵌交通方式 UI（M2）~~ **✅ 2026-07-13 全部已上線**，詳見上方「V2 階段 6 任務一」「V2 階段 6 任務二」；剩餘：AI 輔助搜尋（遞延階段 7-8）
~~3. **協作者權限系統**：`trip_collaborators` 表 + 雙開關權限（can_edit_wishlist / can_edit_itinerary）+ Sandbox 模式~~ **✅ 2026-07-13 全部已上線**，詳見上方「V2 階段 4」相關章節
3. ~~**AI 助手分頁**：`/api/ai-assistant` Serverless API，讀取行程/收藏資料回答問題 + tool use 寫入功能（add_spot / assign_spot_to_day / update_spot / delete_spot / reorder_day_spots / add_transport_route / toggle_wishlist / update_wishlist_quantity / add_japan_item）~~ **✅ 2026-07-13 全部已上線**，詳見上方「V2 階段 7」「V2 階段 8 第一批」「V2 階段 8 第二批」
4. ~~**舊頁面下線評估**：待 /trip 完全穩定後，評估是否移除 /travel 與 /japan~~ **✅ 2026-07-13 已執行退役,a-c 驗收項目全數通過**(V2 階段 9 第一個任務):原網址 301 轉址 /trip、檔案封存 src/_archived/ 不刪除,詳見上方「V2 階段 9」
5. **程式碼清理階段**（獨立規劃，待全部功能穩定後執行）：統一 Modal 開關/CSS class 命名規則、移除殘留冗餘邏輯

### ~~多國家擴充~~ ✅ 2026-09-17 全部完成（MC-1～MC-5，詳見 PROJECT_NOTES_MULTICOUNTRY.md）
1. ~~**MC-1：countries 表 + japan_items/trips 加 country_id，既有資料回填日本**~~ **✅ 2026-09-16 已完成**，詳見上方「MC-1」章節
2. ~~**MC-2：收藏頁國家切換器 + 新增收藏品的國家選擇 + 國家管理 CRUD**~~ **✅ 2026-09-17 已完成**，詳見上方「MC-2」章節
3. ~~**MC-3：行程頁依國家分組 + 新增行程選國家**~~ **✅ 2026-09-17 已完成**，詳見上方「MC-3」章節
4. ~~**MC-4：行程→收藏的國家連動（trip-changed 事件帶 country_id）**~~ **✅ 2026-09-17 已完成**，詳見上方「MC-4」章節
5. ~~**MC-5a：country_collaborators 表 + japan_items 加 created_by + RLS 調整 + can_wishlist_item 擴充**~~ **✅ 2026-09-17 已完成**，詳見上方「MC-5a」章節
6. ~~**MC-5b：收藏頁協作管理 UI + 被授權朋友的新增/自管 UI + 探索功能改為日本專屬**~~ **✅ 2026-09-17 已完成**，詳見上方「MC-5b」章節

### 其他規劃中功能
- 讀書筆記、食記、年度回顧、作品集、書籤收藏、習慣打卡
- 旅行地圖每日行程：升級為 Google Maps Directions API 真實路線

---

## 三、重要注意事項

1. 單篇頁為 SSR，即時可訪問
2. `<script define:vars>` 不支援頂層 await，包在 `(async () => { ... })()` 內
3. **Supabase CDN 載入**：Layout.astro 用 `<script is:inline>` 動態注入，**已鎖定確切版號 `@supabase/supabase-js@2.110.2/+esm`**（2026-07-11 凍結，禁止浮動版號；升版視同依賴變更須先問），各頁面用 `window.addEventListener('supabase-ready', ...)` 等待
4. **astro.config.mjs** 有 Vite plugin 移除所有 modulepreload 標籤（已強化為 `transformIndexHtml: { order: 'post', handler }`），並新增 `optimizeDeps: { exclude: ['@supabase/supabase-js'] }`
5. **PWA**：已移除 Service Worker，Layout.astro 有主動 unregister 舊 SW 的程式碼
6. **Google Maps**：必須在 JS IIFE 裡動態建立 script 標籤載入
7. **AdvancedMarkerElement**：需要 mapId，點擊事件用 'gmp-click'，需要 gmpClickable: true
8. **Places API New**：AutocompleteSuggestion（即時聯想）+ Place.searchByText（按鈕搜尋）
9. **日本收藏多角色登入**：
   - 白名單 email 比對用 ilike（大小寫不敏感）
   - Google OAuth 同意畫面需設為「實際運作中」
   - 朋友需用 Safari 或 Chrome，不能用 App 內建瀏覽器
   - OAuth `redirectTo` 統一使用 `window.location.href`（不寫死特定路徑）
10. **記帳匯率**：後端 API /api/exchange-rate，多重備援
11. **trip_days/day_spots**：id 都是 uuid
12. **wishlist_items RLS**：需要 SELECT、INSERT、UPDATE、DELETE 四個 policy
    - UPDATE policy：`auth.uid() = user_id`（朋友才能更新自己的數量）
    - 2026-07-13 更新（V2 階段 4 任務三）：INSERT/UPDATE 額外加上 `can_wishlist_item(japan_item_id)` 檢查（一般收藏看白名單、行程收藏看協作者 `can_edit_wishlist`）；DELETE/SELECT 政策未變動
13. **日本收藏卡片更新**：點擊愛心/數量按鈕用局部 DOM 更新（updateCardFooter），避免全版重渲染造成跳動
14. **Modal 滾動鎖定**：開啟 Modal 時加 `document.body.classList.add('modal-open')`，關閉時移除，CSS 需有 `body.modal-open { overflow: hidden; }`
15. **`is:inline` 與 `define:vars` 的 `<script>` 禁用 TypeScript 語法**（2026-07-11 修正，原描述過寬）：這類 script 不經 Vite 打包器，型別標註（`:Type`）、`as Type` 斷言會直接送進瀏覽器造成執行期語法錯誤。一般 `<script>`（非 `is:inline`、非 `define:vars`）會經 Vite/esbuild 打包，**可以**使用 TS 語法，專案內既有大量此類寫法且建置與執行皆正常
16. **多元件共存於同一頁面時的 CSS/ID 隔離**：務必為各自的 Modal/Toast 等 UI 元素加上獨立前綴（如 `japan-`、`travel-`），避免 `getElementById` 或 CSS class 選擇器互相干擾（曾發生 `.modal-overlay` 衝突案例，display 屬性互相覆蓋）
17. **/trip 頁面 Supabase 單一入口架構**（重要，詳見 PROJECT_ARCHITECTURE.md「/trip 頁面 Supabase 架構」章節）：
    - trip.astro 是唯一執行 createClient + getSession + onAuthStateChange 的地方
    - Client 存於 `window.sharedSupabase`，最新狀態快照存於 `window.__latestAuthState`
    - 子元件透過 `auth-state-changed` CustomEvent 接收狀態，搭配快照機制避免 Race Condition
    - 子元件絕不能自行呼叫 `createClient()` 或 `getSession()`
18. **診斷 Modal/UI 顯示問題的標準流程**：先查 `getBoundingClientRect()` 是否為 0、`getComputedStyle().display`，再往上遍歷 parentElement 確認是否有祖先層 `display: none` 或造成 stacking context 的屬性（transform / filter / isolation 等）
19. **不可只信任 Antigravity 的「測試通過」回報**：多次發現自動化腳本回報通過但實際操作仍有問題，需使用者本人在瀏覽器實際操作確認，必要時要求 Antigravity 不要修改程式碼、只回報診斷資訊，由使用者親自驗證後再決定下一步
20. **Vercel build log 顯示 Ready/Success 不代表前端執行無誤**：須實際在瀏覽器（建議無痕視窗）驗證，注意 CDN Edge Cache 可能延遲，必要時在 Vercel 後台手動 redeploy 並清除 build cache
21. **修改程式碼後必須完成 git commit + git push，才算部署**（重要教訓，2026-06-22）：Antigravity 曾執行多輪程式碼修改但未 commit/push，導致 Vercel 持續跑舊版本，所有瀏覽器測試都在測試舊程式碼，造成多輪誤判。**規則：Antigravity 完成任何程式碼修改後，必須在同一輪明確執行 `git add` / `git commit` / `git push` 並貼出終端機輸出確認推送成功。驗證測試必須在 Vercel 出現新的 Ready 部署後才進行。**

---

## 四、Supabase 資料表清單

| 資料表 | 說明 | 狀態 |
|--------|------|------|
| posts | 短文（日噹） | ✅ |
| post_images | 短文照片，舊表（已停用，無程式碼引用） | ⚠️ 已停用 |
| post_media_items | 短文媒體（YouTube / 短片 / 錄音），2026-07-11 新增 | ✅ |
| quotes | 語錄收藏 | ✅ |
| status | 現在狀態（id=1 固定；含 site_title、site_subtitle 站名來源） | ✅（2026-09-25 新增站名欄位、UPDATE 收緊為僅管理員） |
| cards | 首頁卡片資料，**首頁的實際資料源**（`links.ts` 僅為查詢失敗/空表時的編譯期備援，2026-07-18 確認並補上「日文學習」卡片時發現，欄位結構與 RLS 現況見 PROJECT_ARCHITECTURE.md「cards 資料表欄位」章節） | ✅ |
| daily | Polaroid 底片日記 | ✅ |
| transactions | 記帳明細（含 currency、amount_jpy、exchange_rate、original_amount） | ✅（2026-09-25 新增 original_amount、exchange_rate 放寬為 numeric，記帳外幣擴充） |
| income_categories | 收入來源（動態管理） | ✅ |
| expense_categories | 支出分類（動態管理） | ✅ |
| japan_categories | 日本收藏分類（兩層） | ✅ |
| japan_items | 日本收藏品項（含 owner_wishlist、owner_quantity、trip_id、country_id、created_by） | ✅（2026-09-16 新增 country_id，MC-1；2026-09-17 新增 created_by，MC-5a） |
| allowed_users | 日本收藏白名單 | ✅ |
| wishlist_items | 朋友/家人願望清單（含 quantity） | ✅ |
| trips | 旅行行程（含 country_id、note、sort_order、is_default） | ✅（2026-09-16 新增 country_id，MC-1；2026-09-25 新增 note 行程注意事項；2026-12-23 新增 sort_order、is_default） |
| spots | 旅行景點（含 spot_type_id、spot_subtype_id、place_id、is_private） | ✅（2026-12-23 新增 is_private） |
| spot_types | 景點主類型（含 is_chain_store、is_lodging） | ✅（2026-12-23 新增 is_lodging，寫入改為僅管理員） |
| spot_subtypes | 景點子類型（含 is_chain_store） | ✅ |
| trip_days | 每日行程（關聯 trips） | ✅ |
| day_spots | 每天景點安排（關聯 trip_days + spots；含 arrival_time、stay_minutes） | ✅（2026-09-25 新增抵達時間/預計停留；2026-12-25 新增 zone_id，和 spot_id 二選一） |
| trip_notes | 行程注意事項，一則一列（含 files、is_private、sort_order） | 2026-12-24 新增 |
| zones | 商圈（country_id、name、lat、lng、radius_m），已建 14 區 | 2026-12-25 新增 |
| spot_marks | 個人標記（user_id + spot_id、is_must、visited_at），只有本人與站長讀得到 | 2026-12-25 新增 |
| travel_coupons | 優惠券，全站共用 | ✅ 已建立，UI 已上線（2026-07-13） |
| travel_subway_maps | 地鐵圖（`files`＝文件，2026-12-24），全域分類庫（新增 category 欄位；trip_id 已於 2026-07-16 確認無引用後刪除） | ✅ 已建立，UI 已上線（2026-07-13） |
| trip_subway_categories | trip_id + category，行程關聯的地鐵圖分類 | ✅ 已建立，UI 已上線（2026-07-13） |
| spot_transport_routes | 景點間交通方式（origin/destination/mode/duration/cost/note/timetable_url/subway_map_category） | ✅ 已建立，UI 已上線（2026-07-13） |
| trip_collaborators | trip_id + user_email + can_edit_wishlist + can_edit_itinerary | ✅ 已建立（2026-07-12），權限已全數落實（2026-07-13） |
| topics | 讀書筆記主題分類，含不可刪除的「未分類」預設項（is_default） | ✅ 已建立（2026-08-06，V3-1） |
| sources | 讀書筆記出處（書/課程/文章/其他） | ✅ 已建立（2026-08-06，V3-1） |
| notes | 讀書筆記本體（quote/thought 分離、topic_id/source_id 皆可回溯） | ✅ 已建立（2026-08-06，V3-1） |
| tags | 讀書筆記自由標籤 | ✅ 已建立（2026-08-06，V3-1） |
| note_tags | notes 與 tags 的多對多關聯表 | ✅ 已建立（2026-08-06，V3-1） |
| note_media | 讀書筆記圖片（獨立表，支援多圖排序），路徑對應 note_media 私有 bucket | ✅ 已建立（2026-08-06，V3-1） |
| countries | 多國家擴充：國家清單（id/name/emoji/sort_order/is_default），seed 一筆「日本」 | ✅ 已建立（2026-09-16，MC-1） |
| country_collaborators | 多國家擴充：國家級協作授權（country_id + user_email），供 can_add_country_item()/can_wishlist_item() 判斷 | ✅ 已建立（2026-09-17，MC-5a） |

### Storage Buckets

| Bucket | 狀態 |
|--------|------|
| post_media | ✅ PRIVATE，2026-07-11 新增，短文照片/短片/錄音專用 |
| post_images | ⚠️ 短文功能已停用，PUBLIC，舊檔案保留；景點照片上傳失敗時仍會退到這裡。不可列出（2026-12-23） |
| japan_images | ✅ PUBLIC |
| travel_images | ✅ PUBLIC |
| trip_files | PRIVATE，注意事項附件（2026-12-24） |
| travel_coupons | ✅ PUBLIC，使用中（優惠券圖片，2026-07-13） |
| travel_subway_maps | ✅ PUBLIC，使用中（地鐵圖圖片，2026-07-13） |
| subway_files | PUBLIC，地鐵圖的文件，只有站長能寫入（2026-12-24） |
| note_media | ✅ PRIVATE，2026-08-06 新增（V3-1），讀書筆記圖片專用，RLS 僅 is_admin() |

---

## 五、Vercel 環境變數清單

| 變數名稱 | 用途 | 備註 |
|---------|------|------|
| PUBLIC_SUPABASE_URL | Supabase 連線 | 前端可見 |
| PUBLIC_SUPABASE_ANON_KEY | Supabase 驗證 | 前端可見 |
| VERCEL_DEPLOY_HOOK | 觸發重新部署（新 hook，2026-07-11 汰換） | 後端專用 |
| ADMIN_EMAIL | /api/trigger-deploy 管理員比對 | 後端專用 |
| SERPAPI_KEY | 探索日本搜尋 | 後端專用 |
| PUBLIC_GOOGLE_MAPS_KEY | 旅行地圖 Google Maps、`/import` 匯入頁查詢 | 前端可見，限制網站來源 |
| GOOGLE_MAPS_SERVER_KEY | /api/ai-assistant 地址轉座標（2026-12-19 新增） | 後端專用 |
| PUBLIC_ADMIN_EMAIL | 管理者 email 判斷 | 前端可見 |
| ANTHROPIC_API_KEY | /api/ai-assistant 呼叫 Anthropic API（2026-07-13 新增） | 後端專用 |

---

## 六、待辦事項總覽（當前最優先）

> 2026-09-24 全面重新盤點：舊清單自 2026-07-16（V2 階段 9 結案）後未再更新，其間完成的 V3-1/V3-2、多國家擴充 MC-1～MC-5、行程頁國家導覽重構等皆未反映於此。這次以「目前真正尚未完成」為準重寫；歷史沿革與已結案項目請查閱上方「一、已完成功能」對應章節，不在此重複列出。

1. **ESC 鍵/Modal 背景點擊關閉的手動驗證**（commit `2317d2d`，2026-06-22 遺留至今）：`TripPlanner.astro` 的 `wishlist-modal`/`spot-detail-modal` 補上 ESC 關閉呼叫後，程式碼經肉眼核對邏輯正確、已部署，但從未取得使用者手動測試 ESC 鍵、背景點擊是否都能正確關閉並清除 `body.modal-open` 的明確結果（原定驗證因發現其他問題而中斷）
2. **`body.trip-page` class 缺漏評估**（V2 階段 7 發現，2026-07-16 標記「維持待評估」，詳見 PROJECT_ARCHITECTURE_V2.md 5.3 節）：`Layout.astro` 從未把 `body.trip-page` 加到 `<body>`，導致 `.trip-main-content` 缺少 `height:100vh`+`overflow:hidden` 版面鎖定，AI 對話框呈現「隨內容增高、捲動整個分頁」而非「固定視窗高度」；功能不受影響，是否修正待評估（影響全站 /trip，非僅 AI 分頁）
3. **程式碼清理階段**（獨立規劃，待全部功能穩定後執行）：統一 Modal 開關/CSS class 命名規則、移除殘留冗餘邏輯
4. **V3-3：讀書筆記本體 CRUD**（筆記新增/編輯/刪除、標籤、圖片上傳）：V3-1（資料地基，2026-08-06）、V3-2（出處/主題管理，2026-08-06）已完成，V3-3 尚未開始，模組目前暫停中
5. ~~**`cards` 表寫入權限收緊**~~ **✅ 2026-09-26 已完成**：UPDATE 政策由「任何登入帳號」改為 `is_admin()`（INSERT/DELETE 本無政策），管理頁 Modal 補寫入筆數檢查（`86900aa`），詳見 `SECURITY_AUDIT.md`「cards」小節
6. ~~**Google 地圖金鑰拆分**~~ **✅ 2026-12-21 已完成**：網頁用金鑰鎖定網站網址，伺服器端改用 `GOOGLE_MAPS_SERVER_KEY`（`0a40a40`），詳見「一、已完成功能」對應小節
7. ~~**改版第 0 階段**~~ **✅ 2026-12-23 已結案**（使用者確認）。第 1 階段 `/trip-new` 亦於同日結案（使用者手機實測通過）。第 2 階段亦於同日結案（使用者手機實測通過）。第 3 階段（行程頁）於 2026-12-24 結案（使用者手機實測通過）。第 4 階段（收藏頁）於 2026-12-24 結案（使用者手機實測通過）。第 5 階段（更多與 AI）於 2026-12-24 結案（使用者手機與朋友帳號驗收通過）。第 6 階段（`/trip-new` 與 `/trip` 對調）於 2026-12-24 結案（朋友複測通過），改版第 0–6 階段全部完成。剩一項清理任務(刪除 `/trip-old` 與舊元件)排在 2027-01-07 之後，見第一節第 6 階段小節
8. ~~**照片儲存空間的寫入權限過寬**~~ **✅ 2026-12-23 已完成**：`travel_images`/`post_images`/`japan_images` 原本任何登入帳號（含陌生人註冊）可上傳、覆蓋、刪除，已加三條限制政策，詳見 `SECURITY_AUDIT.md`「住宿不公開」小節
9. **商圈與個人必去**（`ZONE_SPEC.md`）：第 1 階段 2026-12-25 已結案；第 2 階段（商圈畫面）2026-12-25 已結案；第 3 階段（我在這裡）2026-12-25 已結案，三階段全部完成。接著是 `FRIEND_TRIP_SPEC.md`：第 1 階段（朋友自己的行程）2026-12-25 已結案；第 2 階段（複製給朋友）2026-12-25 已結案，兩階段全部完成

未來構想（食記、年度回顧、作品集、書籤收藏、習慣打卡、旅行地圖每日行程升級為 Google Maps Directions API 真實路線）記錄於下方「二、規劃中功能」的「其他規劃中功能」，尚未排入優先順序，不列入此清單。

---

## 七、開始新任務的指令

給 Antigravity：
「請先閱讀專案根目錄的 PROJECT_ARCHITECTURE.md、PROJECT_ARCHITECTURE_V2.md 和 PROJECT_PROGRESS.md，了解目前的架構、規則和進度後，再開始執行任務。在動手前請先說明你的實作計畫，等我確認後再開始。」

給新的 Claude 對話：
「請閱讀我的 PROJECT_ARCHITECTURE.md、PROJECT_ARCHITECTURE_V2.md 和 PROJECT_PROGRESS.md，這三個文件在我的 Antigravity 專案資料夾 /Users/wangyusheng/Desktop/my-home/ 裡，了解目前進度後告訴我你看到了什麼。」
