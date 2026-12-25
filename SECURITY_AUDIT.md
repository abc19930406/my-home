# SECURITY_AUDIT.md — 資料庫安全現況盤點

> 本文件為唯讀盤點,不含任何修改動作。目的是產出 RLS(Row Level Security)現況矩陣,
> 作為後續安全修復任務的依據。矩陣完成前需要你在 Supabase Dashboard 執行一段唯讀查詢並貼回結果。

盤點日期:2026-07-11

---

## 一、全專案資料表清單與程式碼中的讀寫位置

前端一律使用 `PUBLIC_SUPABASE_ANON_KEY`(見 `src/lib/supabase-client.ts`),
也就是說**未登入訪客能查到什麼、能寫入什麼,完全由 RLS 政策決定**,
前端的登入檢查、按鈕隱藏都只是 UI 層,不是安全邊界。

### ⚠️ 重要架構事實:兩種查詢時機,風險程度不同

| 查詢時機 | 說明 | 風險 |
|---|---|---|
| **Frontmatter(build-time / server-side)** | 頁面加了 `export const prerender = true` 的,frontmatter 的 `.from()` 查詢在**編譯當下**於 Vercel 伺服器執行一次,結果直接烘進靜態 HTML,**每一位訪客拿到的都是同一份**,無論有沒有登入。`posts/[id].astro` 沒有 prerender(SSR),則是**每次請求**都在伺服器端用 anon key 重新查一次,一樣不看訪客身分 | 若 RLS 對 anon 開放 SELECT,資料等於**直接公開在網頁原始碼**,無法被前端邏輯攔截 |
| **Script 內(client-side)** | `<script>` 標籤內的 `.from()` 查詢在**訪客瀏覽器**執行,若訪客未登入則用 anon key | 若 RLS 對 anon 開放 SELECT/INSERT/UPDATE/DELETE,任何人打開瀏覽器 Console 都能直接呼叫 Supabase API 存取,不需要通過任何頁面 UI |

以下每張表都會標注屬於哪一種。

### 資料表總表

| 資料表 | Build-time / SSR 讀取(烘進 HTML 或每次請求皆讀) | Client-side 讀寫(瀏覽器內執行) |
|---|---|---|
| **posts** | ✅ 2026-07-11 已修復:[posts/index.astro:13](src/pages/posts/index.astro:13) `SELECT *`,`.eq('visibility','public')` 過濾,prerender=true(僅烘公開文章)<br>[posts/\[id\].astro](src/pages/posts/[id].astro) SSR 改為查不到即渲染無內容外殼,不再無過濾渲染全文,詳見 PROJECT_PROGRESS.md「隱私修復任務 B」 | UPDATE/INSERT/DELETE 皆在 [posts/index.astro](src/pages/posts/index.astro:313)(313/316/412 行);RLS 已收緊為僅管理員可寫入 |
| **quotes** | ✅ 2026-07-11 已修復:[quotes/index.astro:11](src/pages/quotes/index.astro:11) `SELECT *`,有 `.eq('visibility','public')` 過濾,prerender=true | UPDATE/INSERT/DELETE 在 [quotes/index.astro](src/pages/quotes/index.astro)(update/insert/delete 呼叫點);RLS 已收緊為僅 `is_admin()`;前端 `fetchPrivateQuotes` 的 `isAdmin` 判斷已改為真正比對 email,朋友帳號不再誤顯示編輯/刪除按鈕 |
| **japan_items** | [JapanCollection.astro:24](src/components/JapanCollection.astro:24)、[japan.astro:25](src/pages/japan.astro:25) `SELECT *`,無過濾,prerender=true(嵌入 /trip 與 /japan)——**SELECT 為刻意保留的公開展示設計,不動** | ✅ 2026-07-11 已修復:SELECT/UPDATE/INSERT/DELETE 遍布 JapanCollection.astro、japan.astro(願望清單、數量、收藏品 CRUD),寫入(INSERT/UPDATE/DELETE)RLS 已收緊為僅 `is_admin()`。2026-09-16(MC-1)新增 `country_id`(uuid,FK→countries,`ON DELETE RESTRICT`,回填全數為日本並設 `NOT NULL`,`DEFAULT` 為日本 id),既有 RLS 未異動,詳見下方「countries」小節。2026-09-17(MC-5a)新增 `created_by`(uuid 可空,FK→auth.users,既有 167 筆回填為管理員 uid);寫入政策(INSERT/UPDATE/DELETE)改用 `ALTER POLICY` 取代原本單純的 `is_admin()`,詳見下方「country_collaborators」小節 |
| **japan_categories** | [JapanCollection.astro:14](src/components/JapanCollection.astro:14)、[japan.astro:15](src/pages/japan.astro:15) `SELECT *`,prerender=true——**SELECT 為刻意保留的公開展示設計,不動** | ✅ 2026-07-11 已修復:DELETE/INSERT 在 JapanCollection.astro、japan.astro(分類管理),寫入 RLS 已收緊為僅 `is_admin()` |
| **trips** | [TripPlanner.astro:13](src/components/TripPlanner.astro:13)、[travel.astro:14](src/pages/travel.astro:14) `SELECT *`,prerender=true | INSERT/UPDATE 在 TripPlanner.astro、travel.astro(行程管理)。2026-09-16(MC-1)新增 `country_id`(uuid,FK→countries,`ON DELETE RESTRICT`,回填全數為日本並設 `NOT NULL`,`DEFAULT` 為日本 id),既有 RLS 未異動,詳見下方「countries」小節 |
| **spots** | [TripPlanner.astro:23](src/components/TripPlanner.astro:23)、[travel.astro:24](src/pages/travel.astro:24) `SELECT *`,prerender=true | INSERT/UPDATE/DELETE 遍布(景點 CRUD) |
| **spot_types / spot_subtypes** | 無 frontmatter 查詢 | SELECT/DELETE/UPSERT 在 TripPlanner.astro、travel.astro(類型管理) |
| **day_spots / trip_days** | 無 frontmatter 查詢 | SELECT/INSERT/UPDATE/DELETE 在 TripPlanner.astro、travel.astro(每日行程) |
| **status** | [index.astro:33](src/pages/index.astro:33)(首頁便條紙,設計上本就公開)、[admin.astro:26](src/pages/admin.astro:26)、[JapanCollection.astro:34](src/components/JapanCollection.astro:34)、[japan.astro:35](src/pages/japan.astro:35),皆 prerender=true | SELECT/UPDATE 在 Welcome.astro、JapanCollection.astro、japan.astro、admin.astro |
| **cards** | [index.astro:12](src/pages/index.astro:12) `SELECT *`,prerender=true(首頁卡片,設計上本就公開) | UPDATE 在 [admin.astro:250](src/pages/admin.astro:250) |
| **allowed_users** | ✅ 2026-07-11 已修復:無 frontmatter 查詢 | SELECT(白名單比對)在 JapanCollection.astro、TripPlanner.astro、japan.astro;RLS 已收緊為管理員全讀、非管理員僅讀自己那一列,寫入僅管理員 |
| **wishlist_items**(✅ 2026-07-13 INSERT/UPDATE 已收斂) | 無 frontmatter 查詢 | SELECT/INSERT/UPDATE 在 JapanCollection.astro、japan.astro(朋友願望清單);INSERT/UPDATE 新增 `can_wishlist_item()` 檢查,DELETE/SELECT 未動 |
| **transactions** | ✅ 2026-07-11 已修復:無 frontmatter 查詢(ledger.astro 無 build-time `.from()`) | SELECT/INSERT/UPDATE/DELETE 全在 [ledger.astro](src/pages/ledger.astro:334)(記帳明細,私人財務資料);RLS 已收緊為僅管理員,`ledger.astro` 頁面本身也新增管理員身分檢查;2026-09-25 新增 `original_amount` 欄位並放寬 `exchange_rate` 精度,皆未改 RLS,沿用既有僅管理員政策 |
| **income_categories / expense_categories** | 無 | SELECT 在 ledger.astro |
| **daily** | 無 frontmatter 查詢(polaroid.astro 無 build-time `.from()`) | SELECT/INSERT/UPDATE/DELETE 在 [polaroid.astro](src/pages/polaroid.astro:187) |
| **japan_images** | 無 | INSERT 在 JapanCollection.astro、japan.astro(上傳圖片記錄) |
| **post_images** | ✅ 2026-07-11 已停用:無資料表查詢,僅 Storage bucket 操作 | 舊 bucket,已無任何程式碼引用(改用下方 `post_media`);原 11 個檔案中僅 1 個被實際使用,已搬遷,其餘孤兒檔案原樣保留未刪 |
| **post_media**(新增,2026-07-11) | 短文照片/短片/錄音私有 bucket,RLS 詳見 PROJECT_ARCHITECTURE.md「短文照片私有化」「短文媒體支援」 | `storage.from('post_media')` upload/move/createSignedUrl 在 posts/index.astro、posts/[id].astro |
| **post_media_items**(新增,2026-07-11) | ✅ 建表當下即依 posts 表 SELECT 邏輯設計 RLS(is_admin/is_friend),非事後補修 | 短文的 YouTube 影片、上傳短片、錄音,寫入僅 `is_admin()`,詳見 PROJECT_ARCHITECTURE.md「短文媒體支援」 |
| **trip_collaborators**(新增,2026-07-12) | 無 frontmatter 查詢 | ✅ 建表當下即設計 RLS(is_admin() OR 讀自己那一列,寫入僅 is_admin()),非事後補修;SELECT/INSERT/UPDATE/DELETE 在 TripPlanner.astro(協作者管理 Modal)。`can_edit_itinerary` 已於 2026-07-13 被 `trips`/`trip_days`/`spots`/`day_spots` 的 RLS 透過 `can_edit_trip()` 函式讀取並生效;`can_edit_wishlist` 已於同日被 `wishlist_items` 的 RLS 透過 `can_wishlist_item()` 函式讀取並生效,詳見 PROJECT_ARCHITECTURE_V2.md「6.2 協作者」

### status(2026-09-25,首頁標題編輯,寫入權限收緊)

- 新增可空欄位 `site_title`/`site_subtitle`(站名唯一資料來源,首頁與管理頁的標題/副標題、頁尾版權、各頁分頁標題皆讀它)
- **盤點發現**:`status` 原 UPDATE 政策為 `auth.role() = 'authenticated'`(任何登入帳號可改整張表);且首頁 `Welcome.astro` 的編輯入口只判斷有沒有 session,朋友/家人登入也會看到「編輯狀態」按鈕。若標題直接存進去,任何登入帳號都能從 Console 改掉全站站名
- **修復**:刪除舊政策 `Authenticated users can update status`,新建 `Only admin can update status`(`USING`/`WITH CHECK (public.is_admin())`);SELECT 政策「Public status viewable by everyone」不動。已盤點 `status` 寫入方(首頁編輯狀態、`admin.astro`、收藏頁探索開關)皆為管理員操作,無需非管理員寫入
- 前端入口改為比對 `PUBLIC_ADMIN_EMAIL`(首頁編輯狀態與標題編輯皆是);使用者已以非管理員帳號於 Console 驗證寫入被拒
- `cards` 表已於 2026-09-26 比照修復,見下方「cards」小節

### cards(2026-09-26,寫入權限收緊,補 2026-09-25 待辦)

- **盤點**:全專案 `cards` 寫入點只有一處——[admin.astro](src/pages/admin.astro) 卡片編輯 Modal 的 `.update()`;沒有任何 `.insert()`/`.delete()`,也沒有後端 API 寫入。現有 RLS 只有 SELECT(`true`,公開)與 UPDATE(`auth.role() = 'authenticated'`,任何登入帳號可改);INSERT/DELETE 無政策(預設全部拒絕)
- **修復**:刪除 `Authenticated users can update cards`,新建 `Only admin can update cards`(`USING`/`WITH CHECK (public.is_admin())`,重用既有函式);SELECT 不動。刻意**不新增** INSERT/DELETE 的管理員政策:現況無人能新增/刪除已比「僅管理員」更嚴,新增反而是開放原本沒有的能力,日後要做新增/刪除卡片再加
- **副作用處理**:Modal 的 `.update()` 原本不檢查受影響筆數,被 RLS 擋下(或標題比對不到)只會寫入 0 筆且不報錯、畫面誤報「已儲存」;已補上 `.select()` 並檢查筆數,0 筆時走既有錯誤提示(`86900aa`)
- 使用者已實測:管理員編輯卡片正常;朋友帳號 Console 寫入被拒且首頁卡片正常;未登入訪客首頁卡片正常顯示
- **`/admin` 頁面層同步收緊(2026-09-26,`4e4c2b0`)**:該頁原本只檢查有無 session,朋友/家人帳號登入後可打開並看到卡片編輯 Modal 等管理介面(寫入被資料庫擋下,但入口不該暴露)。已改為比對 `PUBLIC_ADMIN_EMAIL`(不分大小寫),非管理員導回首頁並提示,未登入維持導向 `/login`;使用者已實測

### travel_coupons / travel_subway_maps / trip_subway_categories(✅ 2026-07-13 UI 已上線,V2 階段 5)

- `travel_coupons`:SELECT/INSERT/UPDATE/DELETE 在 TripPlanner.astro(優惠券牆 + 管理員 Modal),RLS 稽核已確認正確(見下方矩陣),本次未異動
- `travel_subway_maps`:新增 `category`(text, NOT NULL)欄位,全域資源庫依此分組;原 `trip_id` 欄位**停用不刪**(新程式碼不再讀寫,保留至階段 9 評估);SELECT/INSERT 在 TripPlanner.astro(地鐵圖區塊 + 管理員上傳 Modal),RLS 未異動(寫入仍鎖定管理員 email)
- `trip_subway_categories`(新增,2026-07-13):建表當下即設計 RLS,非事後補修;SELECT 開放(任何人可查詢行程關聯了哪些分類),INSERT/DELETE 重用 `public.can_edit_trip()`(管理員或該行程 `can_edit_itinerary` 協作者),UPDATE 不開放(要改就刪了重加)。⚠️ 前端「瀏覽全部分類」開放給所有人使用,但只有管理員/`can_edit_itinerary` 協作者的勾選會真的寫入此表;其餘身分(朋友、無編輯權協作者、匿名訪客)的勾選僅更新前端本地變數,不觸發任何寫入請求,不受此表 RLS 影響

### spot_transport_routes(新增,2026-07-13,V2 階段 6 任務一,建表當下即設計 RLS)

- SELECT 開放(任何人可查詢已儲存的交通方式);INSERT/UPDATE/DELETE 重用 `public.can_edit_trip((SELECT trip_id FROM spots WHERE id = origin_spot_id))`(管理員或起點所屬行程的 `can_edit_itinerary` 協作者)
- INSERT/UPDATE 的 `WITH CHECK` 另加跨行程完整性:起點與終點的 `spots.trip_id` 必須相等,防止把 A 行程的景點與 B 行程的景點湊成一筆路線;`trip_id` 為 NULL 的遺留景點因 NULL 比較特性(`NULL = NULL` 恆為 false)自然無法建立路線,是預期行為非漏洞
- `CHECK(origin_spot_id <> destination_spot_id)` 約束擋下自己到自己的路線;SELECT/INSERT/UPDATE/DELETE 在 TripPlanner.astro(交通查詢子分頁)
- 使用者已實測驗證:管理員/協作者權限分流正確、跨行程完整性檢查正確擋下、朋友與訪客僅能查詢無編輯入口

### countries(新增,2026-09-16,MC-1,建表當下即設計 RLS)

- 多國家擴充第一階段,詳見 `PROJECT_NOTES_MULTICOUNTRY.md`。SELECT 開放所有人;INSERT/UPDATE/DELETE 重用既有 `public.is_admin()`,未新建函式
- Seed 一筆「日本」,`is_default=true`;`japan_items`/`trips` 新增 `country_id`(uuid,FK→`countries.id`,`ON DELETE RESTRICT`)並回填為日本,回填後設 `NOT NULL`——選擇 `RESTRICT` 而非 `CASCADE`/`SET NULL`,是刻意讓「刪除仍有收藏品/行程掛著的國家」這個操作直接被資料庫擋下,避免誤刪
- ⚠️ **回填當下發現的坑(已修正)**:`country_id` 設為 `NOT NULL` 後,若沒有預設值,既有前端「新增行程」(`TripPlanner.astro`)、「新增收藏品」(`JapanCollection.astro` 兩處、`/api/ai-assistant.ts` 的 `add_japan_item` 工具)這四個寫入點因為都還沒有國家欄位(國家選擇 UI 要到 MC-2 才做),INSERT 會直接被 `NOT NULL` 約束擋下、新增功能整個壞掉。修法:比照 V3 讀書筆記模組 `topics` 表「未分類」的既有慣例,把 `country_id` 的 `DEFAULT` 設為日本那一列的固定 uuid 字面值,任何沒有明確指定 `country_id` 的寫入自動歸類日本,行為與遷移前一致
- 使用者已實測驗證:管理員可正常新增行程/收藏品(驗證 DEFAULT 生效);朋友帳號於 Console 對 `countries` 執行 INSERT 收到 `403`/`42501`(`new row violates row-level security policy`),`data` 為 `null`,寫入正確被拒

### country_collaborators(新增,2026-09-17,MC-5a,建表當下即設計 RLS)

- 國家級協作授權,詳見 `PROJECT_NOTES_MULTICOUNTRY.md` 附錄 MC-5。開工當下發現此表、其 RLS、`can_add_country_item()` 函式已存在於資料庫,逐項核對(欄位結構、政策文字、`pg_get_functiondef` 函式定義)與設計完全相符,判斷為先前已建置,直接沿用,未重複建置
- SELECT:`is_admin() OR lower(user_email)=lower(auth.jwt()->>'email')`(本人查得到自己的授權列,供前端判斷是否顯示新增入口;非管理員讀不到別人的授權列);INSERT/UPDATE/DELETE 一律僅 `is_admin()`
- 新函式 `public.can_add_country_item(p_country_id uuid)`:`is_admin() OR EXISTS(該國 country_collaborators 中比對 email 的那一列)`,供下方 `japan_items` 新寫入政策與擴充後的 `can_wishlist_item()` 共用
- **`japan_items` 寫入政策調整(取代任務 G 版本,SELECT 公開政策不動)**:新增 `created_by`(uuid 可空,FK→`auth.users`,既有 167 筆回填為管理員 uid,回填用 `(SELECT id FROM auth.users WHERE email=...)` 子查詢即時取得,未要求人工貼 UUID、未寫死來歷不明的值)。用 `ALTER POLICY` 原地修改既有三條政策(不改名稱、不動 SELECT):
  - INSERT `WITH CHECK`:`can_add_country_item(country_id) AND (is_admin() OR created_by = auth.uid())`
  - UPDATE `USING`/`WITH CHECK`:`is_admin() OR (can_add_country_item(country_id) AND created_by = auth.uid())`
  - DELETE `USING`:`is_admin() OR (can_add_country_item(country_id) AND created_by = auth.uid())`
  - ⚠️ **超出設計文件字面規定的收斂**:附錄只明訂 UPDATE 的 `USING`,未提及 `WITH CHECK`;若留空,Postgres 會預設沿用 `USING`,效果雖然相同,但為求明確,已直接把 `WITH CHECK` 寫死為與 `USING` 相同條件,避免被授權朋友透過 UPDATE 把自己建立的品項的 `country_id`/`created_by` 改到規則檢查不到的地方(例如轉移到自己未被授權的國家、或轉嫁給別人),此為收斂而非放寬,不影響 `is_admin()` 分支
- **`can_wishlist_item()` 擴充(V2 階段 4 K3 之上)**:純 `OR` 新增第四個分支(該品項所屬國家的 `country_collaborators` 授權朋友亦可標願望),前三個既有分支(`is_admin()`、一般收藏白名單 `is_friend()`、行程協作 `can_edit_wishlist`)逐字元未變,已用實際部署後的函式定義文字比對確認未被改動
- **現況(尚無授權朋友)**:`country_collaborators` 為空表,`can_add_country_item()` 對任何非管理員恆為 `false`,三條新政策實際效果退化為等價於原本的 `is_admin()`,系統行為與 MC-5a 之前完全一致
- 使用者已實測驗證:管理員新增/編輯/刪除收藏品、標願望清單皆與調整前一致;朋友帳號於 Console 對 `japan_items` 執行 INSERT 收到 `403`/`42501`,`data` 為 `null`;白名單朋友對一般收藏(`trip_id` 為空)標願望清單正常。行程協作分支(`trip_collaborators.can_edit_wishlist`)因使用者目前未設定任何行程協作者,無實測對象,改以函式定義文字比對確認該分支未被改動

### trips.note / day_spots.arrival_time / day_spots.stay_minutes(新增欄位,2026-09-25,行程頁任務二)

- 三個皆為可空新增欄位,不新增資料表、**不修改任何 RLS**:RLS 為 row-level,`trips` 既有 UPDATE 政策(僅 `is_admin()`)與 `day_spots` 既有寫入政策(`can_edit_trip()`)自動涵蓋新欄位
- `trips.note` 為自由文字,僅管理員可寫(協作者無法寫入,刻意不放寬 `trips` 的 UPDATE 政策);前端顯示一律經 `escapeHtml()` 轉義後以 `innerHTML` 插入並搭配 `white-space: pre-wrap`,比照 `spots` 欄位的 XSS 防護標準(見 PROJECT_PROGRESS.md「欄位 XSS 轉義修復」),使用者已於正式站以 `<script>` 等 payload 實測顯示為純文字
- `day_spots.arrival_time`(`time`)/`stay_minutes`(`int`)為結構化型別,非自由文字,無 XSS 面向,不需轉義;協作者(`can_edit_itinerary`)可寫,行為與 `day_spots` 其他欄位一致,前端寫入 `.select()` 檢查受影響筆數

### 地圖收藏匯入頁 `/import`(2026-12-19,新增 `spots` 寫入點)

- **未修改任何 RLS**。匯入頁的管理員檢查(比對 `PUBLIC_ADMIN_EMAIL`)是 UI 層;實際寫入邊界仍是 `spots` 既有的 `can_edit_trip()`,沒有新增任何帳號原本沒有的能力
- **CSV 不上傳、不進 repo**:只在瀏覽器解析;`.gitignore` 已加 `*.csv`。送出瀏覽器的資料:地圖網址(Google Resolution API)、`place_id`(Places API)、轉換失敗時的地點名稱(名稱搜尋),以及勾選匯入的欄位(Supabase)
- ⚠️ **匯入的景點是公開資料**:`spots` SELECT 開放所有人(既有刻意設計),匯入的地點與備註任何人打開 `/trip` 都看得到。例外(2026-12-23 起):住宿類型與標為不公開的景點,見下方「住宿不公開」
- 查詢結果暫存於管理員瀏覽器 localStorage(30 天,頁面有清除鈕,登出不會自動清)
- 外部字串顯示一律經 `escapeHtml()`(已抽到 `src/lib/escape-html.ts`,與行程頁共用)
- 前端金鑰 `PUBLIC_GOOGLE_MAPS_KEY` 的 API 限制清單新增了 Maps Experience agent tools API;網站來源限制已於 2026-12-21 補上,見下方「Google 地圖金鑰拆分」
- 使用者已實測:朋友帳號打不開匯入頁

### ✅ 已修復(2026-12-21)Google 地圖金鑰未限制來源

- **原狀**:單一金鑰寫在網頁原始碼,應用程式限制為「無」,任何人複製後可呼叫清單內 4 個 API、消耗本專案額度
- **現狀**:網頁金鑰限制網站來源(正式站與 `localhost:4321`);伺服器端另用 `GOOGLE_MAPS_SERVER_KEY`(只限 Geocoding API,不含 `PUBLIC_` 前綴)。實際以別的網站來源與不帶來源呼叫 Places API (New)、Resolution API、Geocoding,皆被拒絕
- ⚠️ **剩餘風險**:網站限制靠瀏覽器送出的來源判斷,能被腳本偽造,只能擋掉別的網站直接盜用;`localhost:4321` 在允許清單內。伺服器金鑰沒有 IP 限制(Vercel IP 不固定),外洩時靠「只限 Geocoding API」控制範圍。`GOOGLE_MAPS_SERVER_KEY` 在 Vercel 未開啟 Sensitive(有 Vercel 專案存取權者可在後台看到值)
- **未查**:金鑰未限制期間的用量是否異常;網頁金鑰未更換

### 貼連結新增景點 / 所屬行程選單(2026-12-21)

- **未修改任何 RLS**。「所屬行程」下拉只列可編輯行程是 UI 層;`spots` 的寫入邊界仍是 `can_edit_trip(trip_id)`,協作者即使改選單內容也寫不進沒有權限的行程
- 貼上的內容只在符合 Google 地圖網域時才送出(送往 Google Resolution API),其他網址不發出請求
- 提醒與提示中的行程名稱、景點名稱以 `textContent` 呈現,選項以 `new Option()` 建立
- 使用者已實測:臨時協作者的選單只有可編輯的行程;測完已移除該協作者

---

### 行程排序與預設行程(2026-12-23,`trips.sort_order`/`is_default`)

- **未修改任何 RLS**。`trips`、`countries` 寫入原本就僅 `is_admin()`,排序與預設按鈕僅管理員顯示(UI 層)
- 寫入一律檢查受影響筆數(RLS 擋下時不回錯誤、只更新 0 筆);原本國家排序沒有檢查,已補上

### 住宿不公開與前端安全修正(2026-12-23,改版規格第 0 階段)

**RLS 與 schema 異動**(SQL 全文見 `TRIP_REDESIGN_SPEC.md` 6.2,使用者已執行,住宿 8 = 不公開 8):

- `spot_types.is_lodging`、`spots.is_private`;觸發器 `spots_lodging_private` 讓新增或改成住宿的景點一律不公開(不會自動改回公開)
- `spots` 加 restrictive SELECT:訪客只讀得到 `not is_private`;登入者另可讀自己 `can_edit_trip(trip_id)` 的不公開景點
- `spot_transport_routes` 加 restrictive SELECT:起點或終點讀不到的路線一起讀不到
- `spot_types`/`spot_subtypes` 的寫入加 restrictive `is_admin()`。原本任何登入帳號都能增刪改(第四節矩陣所列的 LOW 風險),已關閉

**前端修正**(`4c36692`、`647d132`):

- `TripPlanner.astro`/`JapanCollection.astro` 插入 HTML 的資料庫與外部文字一律經 `escapeHtml()`,外部連結經 `safeHttpUrl()` 只放行 http/https。朋友可寫入的想買清單名稱原本未轉義
- 建置時不再讀取 `spots`;登入身份改變時重讀景點
- 收藏頁登入改為白名單、行程協作者、國家協作者任一即放行(UI 層,寫入邊界仍是 RLS)

**驗證(訪客身份)**:用 id 與 `is_private` 查住宿皆 0 筆;程式用到的所有資料表、正式站網頁與腳本、建置產物、git 歷史都找不到住宿名稱與地址;舊 Vercel 部署網址需登入 Vercel 或已 404。朋友、行程協作者、只有願望清單權限、訪客五種身份以 SQL 模擬驗證通過(未用真實帳號登入)

**剩餘風險(未處理)**:

- ✅ 已修復(2026-12-23):`travel_images`、`post_images` 原本允許訪客列出所有檔案,有一張不公開住宿的照片因此看得到。移除兩條公開 SELECT 政策,改為 `travel_images_select_owner_admin`、`post_images_select_owner_admin`(登入者只讀得到自己上傳的,站長全部;使用者已執行)。驗證:訪客列出兩者皆 0 個,公開資料引用的 7 張照片照常打得開。儲存空間仍是 PUBLIC,**已知道完整網址的人仍打得開**
- ✅ 已修復(2026-12-23):`travel_images`、`post_images`、`japan_images` 的寫入政策原本只要求「已登入」,而註冊是開放的(Google 與 Email,`disable_signup=false`),陌生人也能上傳、覆蓋、刪除。使用者已執行三條 restrictive 政策 `images_restrict_insert`/`_update`/`_delete`,舊政策保留:上傳到 `travel_images` 限站長與可編輯任一行程的協作者、`japan_images` 限站長與國家協作者、`post_images` 限站長;覆蓋與刪除限站長。以 SQL 模擬訪客、陌生人、行程協作者、國家協作者、站長驗證上傳與覆蓋皆符合(刪除未實測,條件與覆蓋相同)。復原方式為刪除這三條政策。限制:檔名不含行程資訊,任一行程的協作者都能上傳
- `day_spots` 仍公開,訪客看得到「某天有一站、幾點到」,看不到是哪裡
- 行程注意事項(2026-12-24 起可逐則設為不公開)、公開景點的備註、收藏備註若寫到飯店名稱,仍然公開

### `/trip-new` 景點頁(2026-12-23,改版規格第 1 階段)

- **未修改任何 RLS、資料表或 Storage 政策,未新增金鑰或 API 路由**。地圖、Places、地址定位沿用網頁用金鑰(限網站網址)
- 寫入集中在 `src/lib/trip/data.ts`:`spots`(新增/改/刪)、`day_spots`、`trip_days`、`trips`(新增、`sort_order`、`is_default`)、`travel_images` 上傳。每個寫入核對受影響筆數;能不能寫仍由 RLS 決定,畫面上的按鈕顯示只是 UI
- 插入 HTML 的資料庫與外部文字一律 `escapeHtml()`,連結與圖片網址經 `safeHttpUrl()`
- 離線快取 `trip-cache-v1`(2026-12-25 起為 `trip-cache-v3`)不存不公開景點,登出清掉
- 網頁以 `noindex` 上線、沒有入口連結,但**知道網址就打得開**;它沒有比 `/trip` 多出任何讀寫能力
- 驗證:注入字串用假資料庫確認顯示原文、不執行;訪客身份對正式資料讀到的快取裡沒有不公開景點。站長帳號在正式站的寫入已用自建測試資料實測(驗完刪除);使用者手機實測照片上傳、Google 登入導回、登出後看不到住宿皆通過

### 出發日、到了、買到了、搬到別趟(2026-12-23,改版規格第 2 階段)

**資料庫異動**(SQL 全文見 `TRIP_REDESIGN_SPEC.md` 6.3,使用者已執行並以唯讀查詢確認):

- 新表 `trip_schedule`(出發日):RLS 啟用,SELECT 限 `can_edit_trip(trip_id)`,INSERT/UPDATE/DELETE 限 `is_admin()`。明確授權:`anon` 只有 SELECT(沒有對應政策,讀到 0 筆)
- `day_spots.is_done`、`japan_items.purchased_at` 只加欄位,沿用原表政策。`japan_items` 是公開可讀,所以 `purchased_at` 目前也公開(收緊規劃在規格 6.4,尚未做)
- 新函式 `move_spots(uuid[], uuid)`:`security invoker`(照呼叫者的 RLS),`anon` 無執行權限;目標行程沒有編輯權就拒絕(用 `is not true`,身份缺 Email 時不會放行);任一景點搬不動就整批回復
- 舊行程的 `day_spots` 全部移除;`spot_transport_routes` 只移除「一端搬走、一端留下」的,避免跨行程的走法
- **住宿(不公開景點)搬到別趟後,可見對象變成目標行程的協作者**

**權限模擬(使用者在 SQL Editor 執行,假資料用例外整段回復)**:訪客、一般朋友讀 `trip_schedule` 皆 0 筆;朋友呼叫搬移被擋;只有 A 行程權限的協作者讀到 1 筆、搬到 B 被擋且 3 個景點與安排原封不動;兩趟都有權限時搬 2 個成功。另以訪客金鑰實打 API:讀 `trip_schedule` 回 `[]`、呼叫 `move_spots` 回 401

### `/trip-new` 行程頁 A 批(2026-12-23,改版規格第 3 階段)

- **沒有資料庫、RLS、金鑰或 API 路由異動**
- 新增讀取:`spot_transport_routes`(牽涉不公開景點的由 `routes_hide_private` 擋掉)、`trip_schedule`(只有站長與協作者讀得到,訪客 0 筆)
- 新增寫入:`day_spots`(時間、順序、換天)、`trip_days`(標題、編號、新增、刪除),都經 `data.ts` 核對筆數,由既有 RLS 把關
- 離線快取不存出發日,走法只存兩端都是公開景點的
- **天的標題是公開的**,輸入框有提示不要寫住宿名稱或地址
- B 批(排序、加入景點、順路建議)只新增 `day_spots` 的新增／刪除／整天順序寫入,沒有其他異動
- C 批新增寫入:`spot_transport_routes`(新增／修改／刪除)、`trip_schedule`(新增／修改／刪除,資料庫限站長)、`day_spots.is_done`、`spots.status`。都經 `data.ts` 核對筆數,沒有 RLS 異動
- 走法的備註經 `linkify`(先逐段轉義)、時刻表網址經 `safeHttpUrl()`;地圖連結只在使用者點下時把景點名稱與地址帶給 Google

### `/trip-new` 收藏頁(2026-12-24,改版規格第 4 階段)

- **沒有資料庫、RLS、金鑰或 API 路由異動**
- A 批只新增讀取:`japan_categories`、`japan_items`、`wishlist_items`(登入者讀得到全部,訪客 0 筆)、`status.japan_explore_public`、`allowed_users`(只有站長讀,取朋友顯示名稱)。圖片網址經 `safeHttpUrl()`
- B 批新增寫入:`japan_items`(新增／修改／刪除、`owner_wishlist`／`owner_quantity`)、`wishlist_items`(自己的新增／數量／刪除)、`japan_images` 上傳(檔名改用隨機 UUID)。都經 `data.ts` 核對筆數,由既有 RLS 與 `images_restrict_*` 把關;畫面上的按鈕判斷(`canWish`／`canEditItem`)只決定顯示
- C 批新增寫入:`japan_items.purchased_at`(畫面只給站長;資料庫沒有另外擋國家協作者改自己品項的這個欄位)。`/api/explore` 沿用既有路由,沒有改動(本來就不需登入即可呼叫)
- 離線備存不存朋友的想買紀錄與顯示名稱。朋友在畫面上看不到別人的想買,但資料庫仍允許任何登入帳號讀取 `wishlist_items`,要到第 6 階段的 SQL 才收緊(2026-12-24 已收緊,見下方「第 6 階段對調」)
- `wishlist_items` 對 `japan_items`、`auth.users` 的外鍵皆為 `ON DELETE CASCADE`(2026-12-24 使用者以 `pg_constraint` 查得):刪品項會連帶刪掉所有人的想買紀錄,確認框已寫明。照片檔在 `japan_images` 是公開網址,刪品項後仍存在

### `/trip-new` 更多與 AI(2026-12-24,改版規格第 5 階段)

- A 批沒有資料庫、RLS、金鑰或 API 路由異動。新增寫入:`trips`(名稱、圖示、描述、注意事項、國家)、`trip_schedule`、`trip_collaborators`,皆沿用只限站長的既有政策,並核對受影響筆數。協作者名單只在站長打開面板時讀取,不進離線快取
- B 批寫入 `travel_coupons`、`travel_subway_maps`(只限站長)、`trip_subway_categories`(能編輯該行程的人),沿用既有政策與 Storage bucket,圖片按儲存才上傳。使用者輸入的網址只有 http／https 才會變成連結
- C 批寫入 `countries`、`country_collaborators`、`spot_types`、`spot_subtypes`、`japan_categories`、`status.japan_explore_public`,搬景點用 `move_spots`;皆沿用既有政策,只有站長看得到入口
- D 批:`/api/ai-assistant` 的驗證(Bearer token 比對站長 Email)、工具與權限不變,回應只多一個布林值 `changed`。AI 回覆在畫面上一律轉義後顯示
- 外鍵刪除規則(2026-12-24 使用者查詢 `pg_constraint` 確認)：`spots`／`japan_items` → `trips` 清空；天數、協作者、出發日、地鐵圖分類 → `trips` 連動刪除；`spots` → 類型／子類型為 NO ACTION(在用即擋)；`japan_items.category_id` 清空、子分類連動刪除；`trips`／`japan_items` → `countries` RESTRICT；`country_collaborators` 連動刪除

### 第 6 階段對調(2026-12-24)

- `/trip` 換成新版，舊版移到 `/trip-old`(noindex，無入口連結，但知道網址就打得開)。兩頁用同一套 RLS，沒有新增寫入路徑、金鑰或 API 路由異動
- **已收緊**(2026-12-24，使用者執行 SQL)：`wishlist_items` 的 SELECT 政策由 `Authenticated users can read wishlist`(`auth.role() = 'authenticated'`)換成 `wishlist_items_select_own_or_admin`(`to authenticated`，`user_id = auth.uid() or public.is_admin()`)。INSERT／UPDATE／DELETE 政策不變。確認結果：全部 46 筆，模擬陌生帳號讀到 0 筆；訪客 0 筆；站長畫面仍看得到朋友的想買
- 要還原：刪掉新政策，用原名稱與原條件(`for select to public`)重建。舊版 `/trip-old` 的「N 人想買」在朋友身份下只算得到自己
- **放寬**(2026-12-24，使用者決定並執行 SQL)：`can_wishlist_item()` 讓白名單朋友可標限定任一趟行程的品項(原本要該趟的 `can_edit_wishlist`)。只影響 `wishlist_items` 的新增／修改，寫的仍限本人那一列；陌生帳號與訪客不變。確認：模擬無任何協作權限的朋友，限定品項 29 筆皆可標。要還原：白名單分支加回 `(select trip_id from public.japan_items where id = p_item_id) is null and`

### 走法附圖片(2026-12-24)

- `spot_transport_routes` 新增 `images`(`text[]`，使用者執行 SQL)。沒有 RLS 或儲存空間政策異動：整列的讀寫規則自動適用，牽涉不公開景點的走法由 `routes_hide_private` 整列擋掉；上傳 `travel_images` 沿用 `images_restrict_insert`(站長與行程協作者)
- 已知限制：`travel_images` 是 PUBLIC，拿到完整網址的人打得開；兩站都公開的走法，訪客看得到圖片。已告知使用者不要放車票 QR code、訂位代號

### 拖照片上傳、收藏／優惠券／地鐵圖多張照片(2026-12-24)

- `japan_items`、`travel_coupons`、`travel_subway_maps` 各新增 `images`(`text[]`)。沒有 RLS 或儲存空間政策異動：讀寫規則是整列判斷，新欄位自動適用；這三張表本來就公開可讀，照片同樣公開
- 拖放只是把檔案交給原本的檔案欄位，上傳路徑、bucket 與權限不變。前端的格式檢查只為避免破圖，不是安全防線

### 行程注意事項與附件(2026-12-24)

- 新表 `trip_notes`：讀取要「公開」或 `can_edit_trip(trip_id)`，寫入一律 `can_edit_trip(trip_id)`(站長與可編輯該行程的協作者；只有想買權限的協作者不算)。訪客只有 SELECT 授權
- 新私人 bucket `trip_files`(單檔 20MB、限定格式)。`can_edit_trip_file` 依路徑第一層的行程 id 判斷；`can_read_trip_file` 另外允許讀「同一趟、公開的那一則列出的檔案」。比對行程 id 是為了防止甲行程的協作者把乙行程的檔案路徑寫進自己的公開注意事項來讀取
- 除了三條允許政策，另加四條 restrictive 政策，舊的寬鬆政策也無法越過
- 已知限制：臨時網址在 1 小時內，拿到的人都打得開；改成不公開後，已發出的網址仍有效到過期。刪除失敗時檔案會留在私人空間(只有站長與協作者讀得到)
- 從 `/trip-old` 刪除行程不會清附件；由 `/trip` 刪除才會

### 地鐵圖的文件(2026-12-24)

- `travel_subway_maps` 新增 `files`，沿用原本整列判斷的 RLS(全開讀、站長寫)
- 新公開 bucket `subway_files`(單檔 20MB、只收文件格式)：上傳、刪除、列出檔案只限 `is_admin()`，另有兩條 restrictive 政策擋掉其他寬鬆政策。訪客那條不呼叫 `is_admin()`，避免影響其他 bucket 的讀取
- **公開空間**：拿到網址的人都打得開。表單有提醒有個資的檔案要放注意事項

### 商圈與個人標記(2026-12-25)

- 新表 `zones`：全開讀(只有公開地名與座標)，寫入只限 `is_admin()`；`anon` 只給 SELECT
- 新表 `spot_marks`：讀取限本人或 `is_admin()`；新增與修改要是本人、`user_email` 等於登入的 Email、且 `can_mark_spot(spot_id)`；刪除只要是本人，所以權限被收回後仍可清掉自己的。`anon` 沒有任何權限(實查 401)
- 新函式 `can_mark_spot(uuid)`：`security definer`，範圍同「標想買」；不公開的景點另需 `can_edit_trip`，所以不能用來探測住宿。`anon` 無執行權限
- **`day_spots` 寫入規則調整**：有 `zone_id` 的列不檢查「景點同一趟」(沒有景點)，仍要 `can_edit_trip`；`day_spots_spot_or_zone` 限制保證景點與商圈只能有一個，不能藉 `zone_id` 夾帶別趟的景點
- 權限模擬(使用者在 SQL Editor 執行，全部撤回)：站長排商圈與標必去可以；別趟景點、陌生帳號排商圈、陌生帳號標必去都擋下
- 必去不存進離線快取；朋友的按鈕下方寫明「只有你和站長看得到」
- **第 2 階段(商圈畫面)沒有修改任何 RLS、資料表或金鑰**。商圈的新增、修改、刪除只有站長看得到入口，能不能寫仍由 `is_admin()` 決定，每次核對受影響筆數；排進某一天沿用 `can_edit_trip`
- 不公開的景點與住宿不列在商圈頁，也不計入數量、不出現在調整商圈的名單，站長畫面也一樣，避免數量洩漏住宿位置
- 商圈存進離線快取(本來就是公開內容)；商圈名稱經 `escapeHtml()`，夾帶程式碼的名稱實測只顯示原文
- AI 助手讀得到商圈名稱，沒有新增、移動、刪除商圈的工具
- **第 3 階段(我在這裡、去過各記各的)沒有修改任何 RLS、資料表或金鑰**
- **位置不離開瀏覽器**：按下才要求定位，座標只放在記憶體變數，離開商圈頁就清掉；不寫入資料庫、離線快取、網址、記錄。「帶我去」的 Google 地圖連結只帶目的地。地圖畫藍點但不移動視野，不會因為定位去載入使用者附近的圖磚(使用者自己按「我的位置」除外，和原本相同)
- 朋友的去過寫 `spot_marks.visited_at`，由 `can_mark_spot` 把關，只有本人與站長讀得到；不會改到 `spots.status`

### 複製給朋友(2026-12-25,`FRIEND_TRIP_SPEC.md` 第 2 階段)

- **新增三個函式**(使用者執行 4.3)，沒有改動資料表、欄位與 RLS。三個都是 `security definer`、固定 `search_path`，收回 `public`、`anon` 的執行權限，只給 `authenticated`
  - `copy_trip`：站長可以給朋友名單上的人；朋友只能複製給自己；來源一定是站長的行程；其他登入者(含不在名單上的協作者)擋下
  - `copy_trip_receivers`：只有站長查得到，而且只列站長給過的；朋友自己複製的不會列出來
  - `undo_copy_trip`：只有站長，只刪 10 分鐘內那一次給的；行程看建立時間，補過景點的舊行程不會被收走
- **不會給出去的**：不公開的景點(含住宿)與相關交通方式、出發日、去過與評價、不公開的注意事項、所有附件、想買清單。**景點備註照原文給**，畫面有提醒
- **測試**(自動撤回)：28 項全部正常，含沒登入、不在名單、給別人、複製朋友的行程、過期收回；站長的原行程逐筆比對沒有改變
- 站長給完之後看不到朋友那一份的內容，除非朋友打開分享
- 朋友名單(信箱與顯示名稱)只有站長讀得到，選朋友時才讀取，不存進快取
- **使用者實測通過**(2026-12-25)：朋友拿到的沒有住宿；兩份各改各的；收回後朋友那邊消失；訪客看不到按鈕

### 朋友自己的行程(2026-12-25,`FRIEND_TRIP_SPEC.md` 第 1 階段)

- **執行前核對**(2026-12-25，使用者執行 4.1 查詢，3 趟行程、491 個景點)：沒有產生欄位；主鍵都是 `uuid`；`trips.name` 沒有唯一限制；`trips.country_id` 是 RESTRICT，刪國家不會連帶刪行程；`trips`、`spots` 等表的寫入只有 `is_admin()`(限 `trips`、`trip_schedule`)或 `can_edit_trip()`
- **不符一項**：`can_edit_trip_file` 直接放行 `is_admin()`，站長會讀得到、刪得掉朋友的附件。4.2 第 8 段一起修正(使用者同意)。`trip_files` 的 Storage 政策全部經由這兩個函式，不用改
- **順便修正**：`is_friend()` 用 `ilike` 比對，信箱裡的 `_`、`%` 是萬用字元，相似的信箱會被當成朋友(可讀 `friends` 短文、標想買)。4.2 第 9 段改成完全相同(使用者同意)
- **SQL 已執行**(2026-12-25，使用者在 Supabase 執行 4.2)：自動撤回的權限測試 21 項全部正常；執行後行程 3 趟、朋友的行程 0 趟、景點 491 個，和執行前相同。執行後以未登入身份讀正式站：行程 3 趟、公開景點 483 個，`trip_schedule` 0 筆，`spot_marks` 拒絕讀取
- **畫面**(2026-12-25)：按鈕顯示只是方便，能不能讀寫一律由資料庫決定。朋友新增行程帶本人的小寫信箱；注意事項固定送 `is_private = true`；`loadIdentity` 的朋友比對改成完全相同，和 `is_friend()` 一致
- **離線快取**(`trip-cache-v3`)：記下帳號編號，換帳號或已登出時不顯示朋友的行程；站長看到的分享行程不存；不公開的景點、出發日、不公開的注意事項照舊不存。登出會清掉。`trip-last:<帳號編號>` 只存行程編號，登出不清
- **使用者實測通過**(2026-12-25)：站長未獲分享時看不到、貼網址打不開；分享後只能看，看不到住宿和日期
- 執行前的原始定義(回復時用；回復會刪掉所有朋友的行程，執行前要先問使用者)：

```sql
create or replace function public.can_edit_trip(p_trip_id uuid)
returns boolean language sql security definer set search_path to 'public'
as $function$
  select
    public.is_admin()
    or exists (
      select 1 from public.trip_collaborators
      where trip_id = p_trip_id
        and lower(user_email) = lower(auth.jwt() ->> 'email')
        and can_edit_itinerary
    );
$function$;

create or replace function public.can_mark_spot(p_spot_id uuid)
returns boolean language sql stable security definer set search_path to 'public'
as $function$
  select public.is_admin() or exists (
    select 1
    from spots s
    left join trips t on t.id = s.trip_id
    where s.id = p_spot_id
      and (not s.is_private or public.can_edit_trip(s.trip_id))
      and (
        public.is_friend()
        or exists (
          select 1 from trip_collaborators c
          where c.trip_id = s.trip_id
            and lower(c.user_email) = lower(auth.jwt() ->> 'email')
        )
        or exists (
          select 1 from country_collaborators cc
          where cc.country_id = t.country_id
            and lower(cc.user_email) = lower(auth.jwt() ->> 'email')
        )
      )
  );
$function$;

create or replace function public.can_edit_trip_file(p_path text)
returns boolean language sql stable security definer set search_path to ''
as $function$
  select public.is_admin() or exists (
    select 1 from public.trips t
    where t.id::text = split_part(p_path, '/', 1) and public.can_edit_trip(t.id)
  );
$function$;

create or replace function public.is_friend()
returns boolean language sql security definer set search_path to 'public'
as $function$
  select exists (
    select 1 from public.allowed_users
    where email ilike (auth.jwt() ->> 'email')
  );
$function$;
```

---

## 二、Code-level 已確認的風險(不需等 RLS 結果即可定性的部分)

這一項是讀程式碼直接發現的**設計層級問題**,無論 RLS 政策如何設定都存在,先列出:

### ✅ 已修復(2026-07-11)~~`posts/[id].astro` 完全不做權限過濾~~
```
第 14-18 行:
const { data, error } = await supabase
  .from('posts')
  .select('*')
  .eq('id', id)
  .single();
// 註解原文:「Server-side: 只抓資料不檢查權限，交給前端處理」
```
這代表:只要有人知道或猜到某篇 `private`/`friends` 短文的 `id`,直接訪問 `/posts/<id>`,**伺服器端就會把該篇完整內容(含 private 標記的文字)查出來寫進回應的 HTML**,是否隱藏只交給前端 JS 決定要不要顯示——但資料已經在 HTTP 回應內容裡了,對任何會看網頁原始碼或攔截網路請求的人形同公開。這與 RLS 是否允許 anon SELECT `posts` **獨立存在**:即使 RLS 開放 anon SELECT,問題出在「查詢時完全沒有依 visibility 過濾」,而不只是「該不該讓 anon 查」。

其餘所有其他頁面的 frontmatter 查詢(posts 列表、quotes 列表)都有确實加上 `.eq('visibility','public')` 過濾,只有這個單篇頁例外。

**修復狀態(2026-07-11)**:已改為 SSR 查不到即渲染無內容外殼,不再無條件渲染全文;同步收緊 `posts` 表 RLS(新增 `is_admin()`/`is_friend()` 判斷)。修復細節見 PROJECT_ARCHITECTURE.md「短文（posts）visibility 權限架構」、PROJECT_PROGRESS.md「隱私修復任務 B」。以下第四節矩陣與風險排序為**修復前**的歷史紀錄,保留供對照,posts 現況已不再是 CRITICAL。

---

## 三、請你到 Supabase Dashboard 執行以下唯讀查詢

**這兩段 SQL 只有 SELECT,不會修改、新增或刪除任何資料表或資料,可放心執行。**

### 操作步驟

1. 開啟瀏覽器前往 [supabase.com](https://supabase.com) 並登入,點進你的專案(URL 開頭應為 `ltmrkdldmgysczfnidra`)
2. 左側選單找到 **SQL Editor**(圖示像 `</>`)並點擊
3. 點右上角的 **+ New query** 按鈕,會開啟一個空白查詢視窗
4. 把下面「查詢一」整段複製貼上到空白視窗
5. 按右下角(或右上角,依版面)的綠色 **Run** 按鈕(或按鍵盤 `Cmd + Enter`)
6. 查詢結果會顯示在下方表格,點表格右上角的匯出/複製圖示,或直接**全選表格內容複製**
7. 把結果完整貼回來給我
8. 再點一次 **+ New query**,貼上「查詢二」,重複步驟 5-7

### 查詢一:各資料表是否啟用 RLS

```sql
select schemaname, tablename, rowsecurity
from pg_tables
where schemaname = 'public'
order by tablename;
```

### 查詢二:每張表的 RLS 政策細節(誰能做什麼操作)

```sql
select schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
from pg_policies
where schemaname = 'public'
order by tablename, cmd;
```

---

## 四、RLS 矩陣(2026-07-11,依使用者提供的查詢結果整理)

**判讀依據**:PostgreSQL RLS 政策彼此為 OR 關係(任一政策放行即放行)。`roles: {public}` 只代表「這條政策不限定資料庫角色」,實際限制看 `qual`(USING)/`with_check` 條件。三種常見角色語意:
- `auth.role() = 'authenticated'`:**只要是登入的帳號就符合,不分管理員或朋友/家人**
- `auth.uid() = user_id`:只能動自己那筆資料
- `auth.jwt() ->> 'email' = '特定 email'`:真正鎖定管理員身分(唯一正確做法,見 travel_coupons/travel_subway_maps)

全部 20 張表**皆已啟用 RLS**(查詢一 `rowsecurity` 全為 `true`),沒有表是完全裸奔的。問題出在個別政策條件過寬。

| 資料表 | anon(未登入)SELECT | anon 寫入 | authenticated(任何登入帳號,含朋友/家人)SELECT | authenticated 寫入 | 風險等級 |
|---|---|---|---|---|---|
| **posts**(✅ 2026-07-11 已修復,見上方說明) | ~~🔴 全表無條件可讀~~(`Anyone can read post metadata`,qual=true,與 visibility 無關) | 否 | ~~全表可讀~~ | ~~🔴 任何登入帳號可 INSERT/UPDATE/DELETE 任何人的貼文~~ | ~~CRITICAL~~ → 已收斂為 public/is_admin()/is_friend() 判斷,寫入僅 is_admin() |
| **transactions**(✅ 2026-07-11 已修復) | 否 | 否 | ~~🔴 任何登入帳號可讀全部財務明細~~ | ~~🔴 任何登入帳號可 INSERT/UPDATE/DELETE~~ | ~~CRITICAL~~ → 已收斂為僅 `is_admin()` 可讀寫 |
| **japan_items**(✅ 2026-07-11 寫入已修復,SELECT 維持公開設計;2026-09-17 MC-5a 寫入政策再調整) | 🟡 全表可讀(含 owner_wishlist/owner_quantity,刻意保留) | 否 | 全表可讀(不變) | ~~🔴 任何登入帳號可 CRUD 全部品項~~ → 已收斂為僅 `is_admin()` 可寫入;2026-09-17 再放寬為 `is_admin() OR (can_add_country_item(country_id) AND created_by=auth.uid())`(國家級協作者僅能動自己建立、且被授權該國的品項),`country_collaborators` 空表時實際效果仍等價於 `is_admin()`,已實測確認 | 寫入已收斂,SELECT 維持設計原狀;新版政策非放寬給任何登入帳號,是有條件地放寬給「管理員明確授權的特定國家協作者」,且僅限其自建品項 |
| **japan_categories**(✅ 2026-07-11 寫入已修復,SELECT 維持公開設計) | 🟡 全表可讀(taxonomy,刻意保留) | 否 | 全表可讀(不變) | ~~🔴 任何登入帳號可 CRUD~~ → 已收斂為僅 `is_admin()` 可寫入 | 寫入已收斂,SELECT 維持設計原狀 |
| **quotes**(✅ 2026-07-11 已修復) | 🟢 僅 `visibility='public'` | 否 | ~~🟡 任何登入帳號可讀全部語錄~~ | ~~🔴 任何登入帳號可 INSERT/UPDATE/DELETE 任何人的語錄~~ | ~~HIGH~~ → 已收斂為 public/is_admin()/is_friend() 判斷,寫入僅 is_admin() |
| **allowed_users**(白名單,✅ 2026-07-11 已修復) | 否 | 否 | ~~🔴 任何登入帳號可讀/改/刪整份白名單~~ | ~~同左(ALL)~~ | ~~HIGH~~ → 已收斂為管理員全讀/非管理員僅讀自己那一列,寫入僅 `is_admin()` |
| **wishlist_items**(✅ 2026-07-13 已修復) | 否 | 否 | ~~🟡 任何登入帳號可讀**所有人的**願望清單~~ → 2026-12-24 收緊為本人或 `is_admin()`(見「第 6 階段對調」小節) | ~~🟡 任何登入帳號可對**任意品項**寫入願望清單,只檢查 `auth.uid()=user_id`,未檢查是否真的有權限操作該品項~~ → INSERT/UPDATE 新增 `can_wishlist_item(japan_item_id)` 檢查(一般收藏看白名單 `is_friend()`,行程收藏看 `trip_collaborators.can_edit_wishlist`);DELETE(`auth.uid()=user_id`)刻意不動,權限被撤仍可收回自己標過的,不留殘留 | ~~MEDIUM~~ → 寫入已收斂,SELECT 維持設計原狀 |
| **spots / trips / trip_days / day_spots**(✅ 2026-07-13 寫入已修復,SELECT 維持公開設計) | 🟡 全表可讀(完整行程、地點、座標,刻意保留) | 否 | 全表可讀(不變) | ~~🔴 任何登入帳號可 CRUD 任何行程/景點~~ → 已收斂:`trips` 一律僅 `is_admin()`;`trip_days`/`spots`/`day_spots` 改用新函式 `can_edit_trip(trip_id)`(管理員,或該行程 `trip_collaborators.can_edit_itinerary=true` 的協作者);`day_spots` 的 INSERT/UPDATE 新增完整性檢查,擋下「把 A 行程景點塞進 B 行程某一天」 | 寫入已收斂,SELECT 維持設計原狀 |
| **spot_types / spot_subtypes** | 🟡 全表可讀(僅分類名稱) | 否 | 全表可讀 | 🔴 任何登入帳號可 CRUD | **LOW** |
| **expense_categories / income_categories** | 🟡 全表可讀(記帳分類名稱,非金額) | 否 | 全表可讀 | 🔴 任何登入帳號可 CRUD | **LOW** |
| **cards**(✅ 2026-09-26 寫入已收緊) | 🟢 全表可讀(設計上本就公開:首頁卡片) | 否 | 全表可讀 | ✅ UPDATE 已由 `authenticated` 改為 `is_admin()`;INSERT/DELETE 本來就無政策(預設拒絕) | ~~LOW~~ → 已修復 |
| **status**(✅ 2026-09-25 寫入已收緊) | 🟢 全表可讀(首頁便條與標題,設計上本就公開) | 否 | 全表可讀 | ✅ UPDATE 已由 `authenticated` 改為 `is_admin()`(見上方「status」小節) | ~~LOW~~ → 已修復 |
| **daily**(✅ 2026-07-13 已修復) | 🟢 全表可讀(設計上本就公開:Polaroid 底片日記) | 否 | 全表可讀(不變) | ~~🔴 任何登入帳號可 CRUD,非僅管理員(政策命名為「admin」但條件只查 `auth.role() = 'authenticated'`)~~ → INSERT/UPDATE/DELETE 已改為 `public.is_admin()` | ~~LOW~~ → 寫入已收斂,SELECT 維持設計原狀 |
| **travel_coupons / travel_subway_maps**(✅ 2026-07-13 UI 已上線) | 🟢 全表可讀,UI 使用中 | 否 | 全表可讀 | 🟢 **正確示範**:寫入鎖定 `auth.jwt()->>'email' = 'abc19930406@gmail.com'`,真正限定管理員本人 | UI 已上線,結構與寫入權限正確,未異動 |
| **trip_subway_categories**(新增,2026-07-13,建表當下即設計) | 否 | 否 | 🟢 全表可讀(任何人可查詢行程關聯了哪些分類) | 🟢 INSERT/DELETE 用 `can_edit_trip()`(管理員或該行程 can_edit_itinerary 協作者),UPDATE 不開放 | 建表當下即收斂,無歷史包袱 |
| **spot_transport_routes**(新增,2026-07-13,建表當下即設計) | 否 | 否 | 🟢 全表可讀(任何人可查詢已儲存的交通方式) | 🟢 INSERT/UPDATE/DELETE 用 `can_edit_trip(起點所屬行程)`,INSERT/UPDATE 另加跨行程完整性檢查(起訖點須同屬一行程) | 建表當下即收斂,無歷史包袱;使用者已實測驗證跨行程完整性檢查生效 |
| **trip_collaborators**(新增,2026-07-12,建表當下即設計) | 否 | 否 | 🟢 僅讀得到自己那一列(`lower(user_email)=lower(auth.jwt()->>'email')`),非管理員讀不到別人的授權列 | 🟢 INSERT/UPDATE/DELETE 一律僅 `is_admin()` | 建表當下即收斂,無歷史包袱;`can_edit_itinerary`(見上方 spots/trips/trip_days/day_spots 列)與 `can_edit_wishlist`(見上方 wishlist_items 列)均已於 2026-07-13 生效,V2 階段 4 協作者權限系統結案 |
| **countries**(新增,2026-09-16,MC-1,建表當下即設計) | 🟢 全表可讀(國家清單,設計上本就公開) | 否 | 全表可讀(不變) | 🟢 INSERT/UPDATE/DELETE 一律僅 `is_admin()`,已實測朋友帳號寫入被拒(403/42501) | 建表當下即收斂,無歷史包袱 |
| **country_collaborators**(新增,2026-09-17,MC-5a,建表當下即設計) | 否 | 否 | 🟢 僅讀得到自己那一列(`lower(user_email)=lower(auth.jwt()->>'email')`),非管理員讀不到別人的授權列 | 🟢 INSERT/UPDATE/DELETE 一律僅 `is_admin()` | 建表當下即收斂,無歷史包袱;`can_add_country_item()` 已生效於 `japan_items` 寫入政策與 `can_wishlist_item()`,詳見上方「country_collaborators」小節 |

🔴 嚴重 / 🟡 中等 / 🟢 設計合理或已正確收斂

### 明確回答:未登入的陌生人現在能讀到哪些表、寫入哪些表

**能讀(不需要任何帳號,直接呼叫 API 或查看靜態頁面原始碼即可)**:
~~`posts`(含私人與朋友限定文章的完整內容)~~(✅ 2026-07-11 已修復,現況見下方)、`japan_items`、`japan_categories`、`spots`、`trips`、`trip_days`、`day_spots`、`spot_types`、`spot_subtypes`、`expense_categories`、`income_categories`、`cards`、`status`、`daily`、~~`quotes`~~(僅 public 標記的,✅ 已修復,非 public 現況見下方)、`travel_coupons`、`travel_subway_maps`、`trip_subway_categories`、`spot_transport_routes`、`countries`(皆為新增表,刻意設計為公開可讀)。

**posts 現況(2026-07-11 起)**:匿名者只能讀到 `visibility='public'` 的文章;`friends`/`private` 一律讀不到。

**讀不到**:`transactions`(財務明細)、`allowed_users`(白名單)、`wishlist_items`(願望清單)——這三張表的 SELECT 政策都要求 `authenticated`,匿名者完全無法查詢。(2026-07-11 更新:`transactions`、`allowed_users` 現在連「登入但非管理員」也讀不到/讀不全,不只是擋匿名者)

**寫入**:**沒有任何一張表允許匿名寫入**。所有 INSERT/UPDATE/DELETE 政策都至少要求 `auth.role() = 'authenticated'`、`auth.uid() = user_id`,或管理員 email 比對,匿名者無法新增/修改/刪除任何資料。

### 貫穿多張表的系統性問題:「authenticated」被當成「admin」使用

你的登入設計本來就存在非管理員的登入帳號(Google OAuth 朋友、Email/Password 家人,用於日本收藏願望清單)。~~`posts`~~(✅ 已改為僅 `is_admin()` 可寫入)、~~`allowed_users`~~(✅ 已改為僅 `is_admin()` 可寫入,非管理員 SELECT 也收斂為只讀自己)、~~`transactions`~~(✅ 已改為僅 `is_admin()` 可讀寫)、~~`japan_items`~~、~~`japan_categories`~~(✅ 寫入已改為僅 `is_admin()`,SELECT 維持公開設計不動)、~~`quotes`~~(✅ 已改為僅 `is_admin()` 可寫入,SELECT 收斂為 public/is_admin()/is_friend(),均 2026-07-11 修復)、~~`daily`~~(✅ 2026-07-13 已改為僅 `is_admin()` 可寫入)、`spots` 系列、`trip_days`、`cards`、`status`、`spot_types/subtypes`、`expense/income_categories` 的寫入政策一律只檢查 `auth.role() = 'authenticated'`,**沒有任何一條額外比對是不是管理員本人**。也就是說,任何一個朋友或家人帳號,只要成功登入(哪怕登入目的只是想勾選日本收藏願望清單),理論上就能透過直接呼叫 Supabase API:
- ~~讀取/刪除你的完整記帳明細~~(✅ 已修復)
- 新增、竄改或刪除你的語錄(posts 已修復)、~~日本收藏品項與分類~~(✅ 已修復)
- ~~修改整份 `allowed_users` 白名單~~(✅ 已修復)
- ~~刪改你的旅行行程(`spots`/`trips`/`trip_days` 等)~~(✅ 2026-07-13 已修復,見上方)
- ~~新增/修改/刪除你的 Polaroid 底片日記(`daily`)~~(✅ 2026-07-13 已修復)

`travel_coupons`、`travel_subway_maps` 這兩張表用 `auth.jwt() ->> 'email' = '特定管理員 email'` 正確做出了「登入 ≠ 管理員」的區分,是本次盤點中**唯一**正確收斂到管理員身分的範例,可作為修復時的參考模式。

### 待釐清項目

`japan_images` 資料表在程式碼中有寫入操作([JapanCollection.astro:1078](src/components/JapanCollection.astro:1078)、[japan.astro:1074](src/pages/japan.astro:1074)),但**未出現在查詢一的 `pg_tables` 結果中**,因此也沒有對應的 RLS 政策資料。可能原因待確認(例如實際表名不同、或查詢時被遺漏),本次不猜測結論,留待下次查詢時一併確認。

Storage bucket 的存取權限屬 `storage.objects` 表的政策,本次盤點當下不在查詢範圍內。**2026-07-11 更新**:`post_media`(短文照片)已在後續任務中完成 RLS 收緊,詳見 PROJECT_ARCHITECTURE.md「短文照片私有化」。`japan_images`、`travel_images` 等其餘 Storage bucket 仍未盤點,權限現況未知,列入下一輪。

---

## 五、本輪任務範圍聲明

- 本文件僅盤點現況,**未修改任何程式碼、未執行任何會變更資料庫的操作**
- 不提出修復方案,修復留待後續任務
- 完整矩陣已根據使用者提供的兩段 SQL 查詢結果(2026-07-11)填入
