# 行程與收藏改版規格

日期：2026-12-23（第 2 版：住宿只給站長和協作者看）　對照程式碼：`3e9aefc`　對應原型：`trip-prototype/index.html`

這份文件給兩種人看。站長看第 1、2 章就夠；Claude Code 執行時要讀完整份。畫面細節以原型為準，權限、資料與驗收以這份文件為準，兩者衝突時先停下來問。

---

## 1. 給站長看的重點

### 1.1 改完會變成怎樣

| 你想做的事 | 現在 | 改版後 |
|---|---|---|
| 換頁面 | 手機要先開右上角選單 | 下方固定四個分頁：行程、景點、收藏、更多 |
| 換一趟行程 | 國家一排、行程一排，收藏頁又一排國家 | 點最上方的行程名稱，一張清單選完，收藏跟著換 |
| 看某一天 | 切「行程模式」，捲過地圖和直排的天數才看到 | 打開就是，天數橫排在上面 |
| 旅行中看下一站 | 自己找 | 設了出發日，當天打開就顯示下一站和「帶我去」 |
| 把景點排進某天 | 先切到那天，再從整趟景點裡找 | 清單、地圖、詳情都能直接排；選景點時近的排前面 |
| 調整順序 | 一次移一格 | 拖曳，也保留一格一格移 |
| 找景點 | 兩個搜尋框，一個搜 Google、一個搜已存 | 一個搜尋框。先找存過的，沒有再去 Google 找；貼連結也在這裡 |
| 看 278 個景點 | 一條三萬多像素的長清單 | 依地區分組，地圖上靠太近的合成一顆數字 |
| 整理匯入的景點 | 一筆一筆改 | 一次選多個：排進某天、搬到別趟、改類型、標去過、刪除 |
| 購物 | 在圖鑑裡找愛心 | 想買清單，依店家或分類分組，買到打勾，可看朋友託買的數量 |
| 管理功能 | 散在各頁的小圖示 | 集中在「更多」 |

### 1.2 和以前決定不一樣的地方

以下五項站長已在 2026-12-23 同意，照新版做。

1. **收藏備註**：你選過超過 7 行收合。新版卡片只放品名和分類，全文放進詳情，卡片才會一樣高、好掃視。
2. **連鎖店**：清單一直顯示，只有地圖預設不標，並且寫明有幾間沒標。已經排進行程的連鎖店一定會標。
3. **收藏頁的國家切換**：從一整排按鈕改成範圍選單。單向連動不變：換行程會帶動收藏，單獨換收藏的國家不會動到行程。
4. **網友推薦**：從分類列移到篩選，因為它是用備註文字判斷，不是真的分類。
5. **朋友看到的人數**：現在朋友看得到「幾人想買」。新版只有你看得到。

### 1.3 檢查時發現、要先修的問題

這些和改版無關，現在的網站就有，所以排在第 0 階段。

1. **安全漏洞**：交通方式的名稱、備註、時刻表網址，以及收藏的品名、備註，顯示時沒有做安全處理。你授權的協作者如果填入惡意程式碼，看到那一筆的人（包括你）就會執行到。
2. **行程協作者登入會被踢出**：只加了行程協作者、沒有同時加進白名單，也不是任何國家的協作者時，一登入就會跳「僅限受邀用戶」並登出。
3. **行程模式換行程時地圖會混亂**：當天路線和整趟所有景點會疊在一起。
4. **有一筆景點「首爾塔」沒有歸屬任何行程**，網站上看不到。刪除行程時景點會留在資料庫卻沒有地方顯示，新版會先問要搬到哪裡。

### 1.4 住宿怎麼保密

- 住宿照常填真實名稱和地址。只有站長和**那一趟的行程協作者**看得到，地圖、距離、導航都正常。
- 其他人（訪客、朋友、只負責收藏的協作者）在行程裡只看到「這一站不公開」，名稱、地址、座標、備註、照片網址都拿不到。這是資料庫擋的，不是只把畫面藏起來。
- 類型選「住宿」會自動不公開。其他景點也可以自己打開「只給我和協作者看」，例如朋友家。
- 出發日同樣只有站長和協作者看得到。
- **注意事項和收藏備註仍然公開**，不要把住宿地址或訂房代號寫在那裡。

這項放在第 0 階段，現在的網站先生效，不必等改版。

### 1.5 執行方式

1. 解壓縮，把 `TRIP_REDESIGN_SPEC.md` 和 `trip-prototype` 資料夾放進 `my-home` 資料夾最外層。壓縮檔本身不要留在裡面。
2. 對 Claude Code 說：`讀 TRIP_REDESIGN_SPEC.md，執行第 0 階段，先給我計畫`。
3. 驗收完再做下一階段，把數字換掉就好。
4. 第 1 到 5 階段都做在新網址 `/trip-new`，現在的 `/trip` 照常使用。第 6 階段才對調。
5. 要你在 Supabase 執行 SQL 的是第 0、2、6 階段，內容在第 6 章，Claude Code 會在該執行的時候告訴你。

---

## 2. 現況實測

在線上網站以手機尺寸 375×812 量測，資料為 2026-12-23 公開內容。

| 項目 | 實測 |
|---|---|
| 地圖出現的位置 | 第一屏約 720 像素處，前面有八層控制列 |
| 行程模式的每日內容 | 地圖之後先直排 7 個「第 N 天」按鈕，才是當天景點 |
| 景點頁總高度（東京 278 筆） | 30,462 像素 |
| 收藏頁總高度 | 33,874 像素 |
| 景點 | 泰國 69、沖繩 114、東京 278，共 461 筆，另 1 筆無歸屬 |
| 已去過 | 0 筆，代表現在的「已去」在旅途中沒人會去按 |
| 天數標題 `trip_days.title` | 欄位存在，畫面上沒有地方可以填 |
| 優惠券、地鐵圖 | 都是 0 筆，卻佔一個主要分頁 |
| 交通方式 | 6 筆 |
| 收藏 | 288 筆，站長想買 73 筆 |
| 「行程」這個詞 | 同時指主分頁、子分頁、模式三種東西 |

---

## 3. 頁面架構

```
頂列      [首頁*] [🌊 2026沖繩行 ▾]                 [AI*] [帳號／登入]
          * 只有站長看得到
─────────────────────────────────────────────
行程      總覽 | 1 | 2 | 3 … | +
          總覽：每天一列＋全部路線　單日：下一站＋時間軸＋順路建議
景點      搜尋／貼連結、篩選、類型　→　地圖 ⇄ 清單
收藏      圖鑑 ⇄ 想買清單
更多      注意事項、交通方式、優惠券、地鐵圖、行程設定、全站管理、帳號
─────────────────────────────────────────────
底部分頁  行程｜景點｜收藏｜更多　（電腦版改為左側直欄）
```

### 3.1 版面

| 寬度 | 規則 |
|---|---|
| 小於 900px | 單欄。底部分頁高 62px 加安全區。景點頁地圖與清單擇一顯示，用浮動按鈕切換 |
| 900px 以上 | 左欄 84px、內容欄 420px、其餘為地圖。收藏與更多不顯示地圖。景點詳情蓋在內容欄上，地圖保持可見 |

以 CSS 斷點實作，不用 JS 判斷裝置。`viewport` 需要 `viewport-fit=cover`；`Layout.astro` 是全站共用，用參數只讓新頁面加上，其他頁不變。

### 3.2 網址

`/trip?trip=<id>&tab=plan|spots|items|more&day=<n>&spot=<id>`

- 換分頁、換行程、換天數用 `history.replaceState`。
- 打開詳情或任何面板用 `history.pushState`，手機返回鍵先關面板，不離開頁面。
- 參數無效（行程已刪、天數超過）時退回預設，不顯示錯誤。
- 沒有參數時：用 `trip-order.ts` 的 `initialSelection` 選行程。今天在旅行期間內就開當天；有天數開總覽；沒有天數，可編輯者留在行程頁看開天數的提示，其他人改開景點頁。
- 登入導回沿用 `window.location.href`，要能回到同一個位置。

---

## 4. 各畫面規格

每個動作的實際樣子請操作原型。這裡寫原型看不出來的規則。

### 4.1 行程切換

- 依國家分組，國家與行程各自照 `sort_order`。每列顯示天數與景點數，預設行程標「預設」。
- 站長可在每列的選單設預設、往前移、往後移，並有「新增行程」。
- 新增行程：名稱必填、圖示、國家、天數（0–60）、出發日。建立後直接開好天數。
- 換行程要重設：搜尋、篩選、選取、選中的景點、收藏範圍。

### 4.2 行程：總覽

- 每天一列：標題或「第 N 天」、站名摘要最多兩行、站數。左側圓點顏色和地圖上那天的路線相同，八色以上循環使用。
- 地圖用小圓點加虛線，不編號、不位移，才不會畫到海上。
- 底部提示還沒排進行程的想去景點數，點了帶著「還沒排」篩選去景點頁清單。
- 讀不到的景點顯示「（不公開）」，不畫在地圖上。
- 沒有天數時：可編輯者看到 3、4、5、7、10 天的按鈕，按一下就開好。

### 4.3 行程：單日

- 標題優先用 `trip_days.title`，副標放第幾天、日期、站數。
- **時間軸每一站**：編號、名稱、抵達時間、停留、子類型、地區。
- **兩站之間**：有存走法顯示第一種加「另有 N 種」；沒有就顯示直線距離。直線距離一定要寫「直線」兩個字，不可寫成車程。
- **不公開的站**：`day_spots` 有這一站、但讀不到對應的 `spots`，就顯示「這一站不公開」並保留編號。不可猜測是住宿，也不可略過，否則站數會對不起來。前後的連線不顯示距離與走法，整天路線略過這一站。
- 點連線打開「怎麼去下一站」：大眾運輸、步行、開車三個 Google 地圖連結，以及存過的走法。
- **排序**：右側把手拖曳。把手 `touch-action:none`，其他區域維持正常捲動；拖到上下邊緣 50px 內自動捲動；鍵盤上下鍵可移動。放開才寫入，一次更新整天的 `order_index`。
- **加入景點**：依離最後一站的距離排序，已加入的打勾，再點一次移出，連續加不關面板。清單先給 60 筆，其餘靠搜尋。
- **順路還可以去**：想去、還沒排進任何一天、不是連鎖店、不是住宿，且離當天任一站 1,200 公尺內，由近到遠最多 8 筆。加入後插在最近那一站後面。
- **整天路線**：手機瀏覽器的 Google 地圖連結最多 3 個中途點，所以每段最多 5 站，前一段的終點是下一段的起點。大眾運輸不支援中途點，因此這裡不帶交通方式，搭車請用兩站之間的連線。
- **刪除一天**：有安排要先確認，說明景點會保留、後面天數往前補。空的一天直接刪、可復原。

### 4.4 行程：旅行中

- 條件：讀得到 `trip_schedule.start_date`，且今天在天數範圍內。今天以使用者裝置的當地日期計算，不可用 `toISOString()`。
- 當天自動打開，天數按鈕有紅點，最上方是下一站卡片。
- 下一站是當天第一個 `is_done=false` 的安排。按「到了」寫入 `day_spots.is_done=true`，同時把還是想去的景點改成 `visited`。
- `is_done` 屬於那一天那一站，所以同一間飯店連住四晚不會互相影響。
- 全部到了顯示完成訊息。

### 4.5 景點：搜尋

單一輸入框，依內容決定：

| 輸入 | 行為 |
|---|---|
| 一般文字 | 即時比對名稱、備註、地址、地區、類型、子類型。搜尋時忽略其他篩選，連鎖店也標在地圖上 |
| Google 地圖連結 | 打開新增表單並執行現有的 `maps-link.ts` 流程 |
| 找不到，或按「到 Google 地圖找」 | 這時才呼叫 Places，列出結果，每筆有「加入這趟」；`place_id` 已存在這趟的標「已存過」 |

- 不可每打一個字就呼叫 Places，避免費用。
- 中文輸入法組字中（`isComposing`）不觸發比對。
- 手機在地圖模式開始打字時自動切到清單。

### 4.6 景點：篩選與清單

- 類型按鈕附筆數，選了類型才出現子類型列。只顯示有資料的類型。「未分類」有資料才出現。
- 篩選面板：狀態（預設想去）、是否已排進行程、地區、地圖上標出連鎖店。已套用的數量顯示在按鈕上。
- 預設依地區分組，可改依類型或子類型。組別由多到少，「其他地區」最後。組名在捲動時停在上方。
- 狀態是「想去」時，清單底部提示另有幾個去過的。
- 每列右側按鈕直接排進某天；已排的顯示「第 N 天」。
- **選取多個**：五個動作見 1.1。搬行程呼叫 `move_spots`；刪除要先確認並寫出其中有幾站排在行程裡。

### 4.7 景點：地圖

- 只有一個 Google 地圖實例，行程與景點共用，切換時換標記，不重建。
- **合併標記**：自己寫格狀合併（44px 內併成一顆），不安裝套件。點合併標記放大到那一群；放到最大仍重疊時，列出清單。
- 選中的景點與當天站點不參與合併。
- **第一次的視野**：以所有點的中位數為中心，框住「中位距離兩倍」以內的點。否則東京行會因為御殿場、熱海被拉到看不清。
- 視野只在首次進入、換行程、換天數、按「顯示全部」時調整；篩選、排序、編輯都不可移動地圖。
- 換到行程頁必須清掉景點標記，換回來也一樣（修 1.3 第 3 點）。
- 「我的位置」按鈕：按了才要求定位權限，拒絕時顯示一句說明，不再重複詢問。
- 現有的「點地圖任意處新增景點」保留，但改成長按（電腦為右鍵），避免滑動時誤觸。
- `Polyline` 的顏色要用實際色碼。現在傳入 `var(--travel-primary)`，Google 地圖不認得 CSS 變數。

### 4.8 景點詳情與表單

- 詳情：帶我去、Google 地圖、排進某天、開放時間、價格、備註、地址（點一下複製）、照片、去過與評價、附近存過的景點（1 公里內、5 筆）。
- 評價和狀態合成一組四選一：想去、去過推薦、去過有空可去、去過不推。寫入時 `status` 與 `rating` 一起更新，改回想去要清空 `rating`。
- 表單只先顯示連結、名稱、類型、子類型、地址、備註；所屬行程、開放時間、價格、照片收在「更多欄位」，有值時自動展開。
- 表單有「只給我和協作者看」開關，對應 `spots.is_private`。類型選住宿時自動打開；改成別的類型不會自動關掉，要自己關。詳情上標示「只有站長和協作者看得到」。
- 改所屬行程也要走 `move_spots`，不可直接改 `trip_id`。
- 表單有未儲存內容時，關閉要先確認。

### 4.9 收藏：圖鑑

- 正方形圖片格，手機兩欄。圖用 `object-fit:contain` 白底，商品不會被切掉。圖片 `loading="lazy"` 並固定比例，避免跳動。
- 範圍選單：這趟＋一般（預設）、這國全部、只看一般、其他國家全部。
- 篩選：分類、子分類、網友推薦。
- 愛心：站長寫 `owner_wishlist`，其他人寫 `wishlist_items`。沒有權限的品項不顯示愛心；已標過但後來失去權限的，仍可取消。訪客點愛心出現登入面板。
- 探索日本搜尋保留，放在圖鑑搜尋沒有結果時與搜尋結果底部，條件不變：日本，且公開或站長。

### 4.10 收藏：想買清單

- 依「主分類・子分類」分組，例如「零食・7-11」。數量可直接加減，減到 0 等於移除並可復原。
- 站長可切換：我要買的、含朋友託買、某位朋友。看朋友清單時數量唯讀。
- 打勾寫入 `japan_items.purchased_at`，只有站長能勾。朋友在自己的清單看得到站長買到了。
- 買到的預設隱藏，可打開。「清空勾選」只清目前範圍，要先確認。

### 4.11 更多

- 沒有內容又不能編輯的項目不顯示。例如優惠券是空的，訪客就看不到。
- 行程設定（站長）：圖示、名稱、描述、出發日、國家、注意事項、協作者、刪除。協作者區塊刪掉「尚不會產生任何實際權限效果」這句過時說明。
- 刪除行程：先選景點要搬到哪一趟或一起刪除，預設搬到同國家的另一趟。
- 國家與收藏協作者、景點類型、收藏分類、優惠券、地鐵圖：沿用現有功能與規則，只換成新的面板樣式。
- 站長多一項「沒有歸屬的景點」，有資料才出現，可以搬到某一趟。
- AI 助手（站長）：頂列按鈕，以面板開在目前畫面上。寫入成功後要重新讀資料；現在 AI 改完畫面不會更新。

---

## 5. 共用規則

### 5.1 視覺

| 用途 | 值 |
|---|---|
| 頂列、主要按鈕 | `#2C1E14` |
| 背景／卡片 | `#FDFCF8`／`#FFFFFF` |
| 主文字／次文字 | `#2B231D`／`#6A5E52` |
| 分隔線／淺底 | `#E5DCCD`／`#EFE7DA` |
| 路線、今天、危險動作 | `#B8412A` |
| 完成、買到 | `#35704F` |

- 名稱與標題用 Noto Serif TC，其餘用系統字，小字比較清楚。
- 字最小 13px，輸入框 16px（避免 iPhone 自動放大）。
- 可點範圍至少 40×40px，主要動作 44px 以上。文字對比至少 4.5:1。
- 收藏頁改用同一套顏色，不再是藍灰色。
- 圖示用現有的 Tabler Icons，並把版本固定；現在的網址沒有版本號，對方改版時圖示可能變掉。類型圖示沿用你設定的 emoji。

### 5.2 狀態

| 狀態 | 做法 |
|---|---|
| 讀取中 | 骨架畫面，不顯示空狀態，也不先閃出別趟行程 |
| 沒資料 | 說明原因加一個可以做的動作；沒有權限的人只看說明 |
| 讀取失敗 | 有上次內容就顯示內容加提示列與重試；沒有就只顯示重試 |
| 寫入中 | 按鈕停用，避免重複送出 |
| 寫入失敗 | 畫面還原，說明哪個動作沒有完成。受影響 0 筆視為失敗 |
| 離線 | 可看不可改 |

上次內容存在 `localStorage`，鍵名 `trip-cache-v1`，只存公開的行程、天數、安排、景點、類型。不存出發日、協作者、想買紀錄，也不存 `is_private` 的景點。登出時清掉。讀寫都包 `try/catch`。

### 5.3 復原與確認

- 可以還原的動作直接做，並給 6 秒「復原」：排序、移出某天、改時間、改狀態、搬行程、改類型、愛心、數量、打勾。
- 復原是送出反向寫入，也要檢查受影響筆數。
- 找不回來的要先確認：刪景點、刪品項、刪行程、刪有安排的一天。確認文字要寫出會影響什麼。
- 不使用 `alert`、`confirm`、`prompt`。

### 5.4 面板

- 手機從下方出現，電腦置中或在側邊。標題列固定，內容捲動，按鈕固定在底部。
- 打開時焦點移入，Tab 不跑出去，Esc 關閉，關閉後焦點回到原本的按鈕。
- 任何關閉方式都要移除 `body.modal-open`。面板疊兩層時，關到最後一層才移除。

### 5.5 下拉刷新

`Layout.astro` 用 `window.scrollY` 判斷是否在頂端。新版的清單在自己的區塊內捲動，`scrollY` 永遠是 0，**手指往下滑就會整頁重新整理**。第 1 階段必須先處理：觸控起點在 `[data-no-ptr]` 裡面時不啟動。新頁面整個容器加上這個屬性，其他頁行為不變。

### 5.6 地區判斷

由地址文字判斷，不呼叫 API、不加欄位。參考實作在 `trip-prototype/area.js`，搬成 `src/lib/trip/area.ts`。用現有 462 筆地址測試，453 筆（98%）判斷得出地區，其餘歸在「其他地區」。中文地名對照表之後可以再補。

### 5.7 安全

- 所有來自資料庫的文字進 `innerHTML` 前用 `escapeHtml`，包括行程、國家、分類、類型名稱，不分是誰輸入的。
- 網址只接受 `http:` 和 `https:`。外部連結加 `rel="noopener noreferrer"`。
- 前端隱藏按鈕不算權限，一律以 RLS 為準。

---

## 6. 資料異動

以下 SQL 都在測試用的 PostgreSQL 執行過，測了訪客、朋友、協作者、站長四種身份，也測過回復。正式資料庫的既有政策無法從程式碼確認，執行前先跑 6.1。

### 6.1 先查（只讀）

```sql
select tablename, policyname, cmd, qual, with_check
from pg_policies
where schemaname = 'public'
  and tablename in ('trips','trip_days','day_spots','spots','spot_types','spot_subtypes',
                    'spot_transport_routes','japan_items','wishlist_items')
order by tablename, cmd;

select id, name from public.spots where trip_id is null;

select id, name from public.spot_types;
```

### 6.2 住宿不公開（第 0 階段）

```sql
begin;

-- 1. 標出哪個類型是住宿
alter table public.spot_types
  add column if not exists is_lodging boolean not null default false;
update public.spot_types set is_lodging = true where name = '住宿';

-- 2. 每個景點可以設成不公開；現有住宿全部設好
alter table public.spots
  add column if not exists is_private boolean not null default false;
update public.spots s set is_private = true
from public.spot_types t
where t.id = s.spot_type_id and t.is_lodging;

-- 3. 之後新增或改成住宿時，自動設成不公開（不會自動改回公開）
create or replace function public.spots_lodging_private()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.spot_type_id is not null
     and (tg_op = 'INSERT' or new.spot_type_id is distinct from old.spot_type_id)
     and exists (select 1 from spot_types t where t.id = new.spot_type_id and t.is_lodging)
  then
    new.is_private := true;
  end if;
  return new;
end;
$$;
create trigger spots_lodging_private
  before insert or update of spot_type_id on public.spots
  for each row execute function public.spots_lodging_private();

-- 4. 不公開的景點，整筆只有站長和那一趟的協作者讀得到
--    restrictive 是在既有政策之外再加一道限制，不需要動到既有政策
create policy "spots_private_anon" on public.spots
  as restrictive for select to anon
  using (not is_private);
create policy "spots_private_authenticated" on public.spots
  as restrictive for select to authenticated
  using (not is_private or public.can_edit_trip(trip_id));

-- 5. 起點或終點讀不到的交通方式，一起讀不到（備註可能寫到住宿）
create policy "routes_hide_private" on public.spot_transport_routes
  as restrictive for select to anon, authenticated
  using (
    exists (select 1 from public.spots s where s.id = origin_spot_id)
    and exists (select 1 from public.spots s where s.id = destination_spot_id)
  );

-- 6. 類型只有站長能改，否則任何登入的人都能把「住宿」的標記拿掉
create policy "spot_types_admin_insert" on public.spot_types
  as restrictive for insert to authenticated with check (public.is_admin());
create policy "spot_types_admin_update" on public.spot_types
  as restrictive for update to authenticated using (public.is_admin());
create policy "spot_types_admin_delete" on public.spot_types
  as restrictive for delete to authenticated using (public.is_admin());
create policy "spot_subtypes_admin_insert" on public.spot_subtypes
  as restrictive for insert to authenticated with check (public.is_admin());
create policy "spot_subtypes_admin_update" on public.spot_subtypes
  as restrictive for update to authenticated using (public.is_admin());
create policy "spot_subtypes_admin_delete" on public.spot_subtypes
  as restrictive for delete to authenticated using (public.is_admin());

commit;
```

預設要看到 `spot_types` 有一筆叫「住宿」，現在有 8 個景點屬於它。名稱不同時先改 SQL 再執行。

執行後立刻驗證，兩個數字應該相同：

```sql
select
  (select count(*) from public.spots s join public.spot_types t on t.id = s.spot_type_id
   where t.is_lodging) as 住宿,
  (select count(*) from public.spots where is_private) as 不公開;
```

回復方式：

```sql
begin;
drop policy if exists "spots_private_anon" on public.spots;
drop policy if exists "spots_private_authenticated" on public.spots;
drop policy if exists "routes_hide_private" on public.spot_transport_routes;
drop policy if exists "spot_types_admin_insert" on public.spot_types;
drop policy if exists "spot_types_admin_update" on public.spot_types;
drop policy if exists "spot_types_admin_delete" on public.spot_types;
drop policy if exists "spot_subtypes_admin_insert" on public.spot_subtypes;
drop policy if exists "spot_subtypes_admin_update" on public.spot_subtypes;
drop policy if exists "spot_subtypes_admin_delete" on public.spot_subtypes;
drop trigger if exists spots_lodging_private on public.spots;
drop function if exists public.spots_lodging_private();
alter table public.spots drop column if exists is_private;
alter table public.spot_types drop column if exists is_lodging;
commit;
```

### 6.3 出發日、到了、買到了、搬移（第 2 階段）

2026-12-23 對照正式資料庫後修訂：加上 `trip_schedule` 的授權語句、搬移函式的權限判斷改用 `is not true`。

```sql
begin;

-- 1. 出發日：獨立小表，只有站長和這趟的協作者讀得到
create table public.trip_schedule (
  trip_id    uuid primary key references public.trips(id) on delete cascade,
  start_date date not null,
  updated_at timestamptz not null default now()
);
alter table public.trip_schedule enable row level security;
create policy "trip_schedule_select" on public.trip_schedule
  for select to authenticated using (public.can_edit_trip(trip_id));
create policy "trip_schedule_insert" on public.trip_schedule
  for insert to authenticated with check (public.is_admin());
create policy "trip_schedule_update" on public.trip_schedule
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "trip_schedule_delete" on public.trip_schedule
  for delete to authenticated using (public.is_admin());
-- Supabase 2026-10-30 起新資料表不會自動開放給網站，要明確授權。
-- 訪客只給讀取：上面沒有給訪客的政策，所以讀到 0 筆
revoke all on public.trip_schedule from public, anon, authenticated;
grant select on public.trip_schedule to anon;
grant select, insert, update, delete on public.trip_schedule to authenticated;
grant all on public.trip_schedule to service_role;

-- 2. 每一站「到了」
alter table public.day_spots
  add column if not exists is_done boolean not null default false;

-- 3. 收藏「買到了」
alter table public.japan_items
  add column if not exists purchased_at timestamptz;

-- 4. 把景點搬到別趟：全部成功或全部不動
create or replace function public.move_spots(p_spot_ids uuid[], p_target_trip uuid)
returns integer
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_ids   uuid[];
  v_moved integer;
begin
  -- 用 is not true：身份缺 Email 時函式回 null，寫成 if not 會直接略過
  if public.can_edit_trip(p_target_trip) is not true then
    raise exception '沒有目標行程的編輯權限' using errcode = '42501';
  end if;

  select coalesce(array_agg(id), '{}') into v_ids
  from spots
  where id = any(p_spot_ids) and trip_id is distinct from p_target_trip;

  if cardinality(v_ids) = 0 then
    return 0;
  end if;

  -- 舊行程裡的安排
  delete from day_spots where spot_id = any(v_ids);
  -- 只有一端被搬走的交通方式會跨行程，移除；兩端一起搬的保留
  delete from spot_transport_routes
  where (origin_spot_id = any(v_ids)) <> (destination_spot_id = any(v_ids));

  update spots set trip_id = p_target_trip where id = any(v_ids);
  get diagnostics v_moved = row_count;
  if v_moved <> cardinality(v_ids) then
    raise exception '有景點沒有編輯權限，全部沒有搬移' using errcode = '42501';
  end if;
  return v_moved;
end;
$$;
revoke all on function public.move_spots(uuid[], uuid) from public, anon;
grant execute on function public.move_spots(uuid[], uuid) to authenticated;

commit;
```

回復方式：

```sql
begin;
drop function if exists public.move_spots(uuid[], uuid);
drop table if exists public.trip_schedule;
alter table public.day_spots drop column if exists is_done;
alter table public.japan_items drop column if exists purchased_at;
commit;
```

回復會刪掉已填的出發日與打勾紀錄。

### 6.4 收緊想買紀錄的讀取（第 6 階段才執行）

`SECURITY_AUDIT.md` 記載：任何登入帳號都能讀到所有人的想買紀錄，包含 Email。當時是為了計算「N 人想買」。新版不讓朋友看人數，就不需要開放。舊頁面還在使用時執行，朋友看到的人數會不正確，所以等對調後再做。

```sql
-- <現有名稱> 換成 6.1 查到的 wishlist_items SELECT 政策名稱
begin;
drop policy "<現有名稱>" on public.wishlist_items;
create policy "wishlist_items_select_own_or_admin" on public.wishlist_items
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
commit;
```

---

## 7. 權限

| 動作 | 站長 | 行程協作者 | 國家收藏協作者 | 白名單朋友 | 訪客 |
|---|---|---|---|---|---|
| 看行程、景點、收藏 | ✓ | ✓ | ✓ | ✓ | ✓ |
| 看不公開的景點（住宿） | ✓ | 被授權的行程 | – | – | – |
| 看出發日與每天日期 | ✓ | 被授權的行程 | – | – | – |
| 改天數、安排、景點、交通方式 | ✓ | 被授權的行程 | – | – | – |
| 改行程名稱、出發日、注意事項、協作者 | ✓ | – | – | – | – |
| 新增收藏品項 | ✓ | – | 被授權的國家 | – | – |
| 改、刪收藏品項 | ✓ | – | 自己加的 | – | – |
| 標想買與自己的數量 | ✓ | 行程收藏，且有想買權限 | 該國全部 | 一般收藏 | – |
| 看所有人的想買 | ✓ | – | – | – | – |
| 勾買到了 | ✓ | – | – | – | – |
| 全站管理、AI、返回首頁 | ✓ | – | – | – | – |

- 一個人可以同時有多種身份，權限取聯集。
- 登入放行條件改為：白名單、行程協作者、國家協作者，三者符合一項。都不符合時不強制登出，顯示「這個帳號沒有被邀請，可以繼續瀏覽」。
- 搬景點到別趟時，兩趟都要有編輯權限。
- 協作者的行程選單、搬移選單只列出有權限的。

---

## 8. 程式結構

```
src/pages/trip-new.astro            prerender，noindex，第 6 階段改名
src/components/trip/TripApp.astro   只放骨架與進入點
src/styles/trip-app.css             所有 class 以 ta- 開頭
src/lib/trip/
  permissions.ts  純函式：輸入身份資料，輸出能不能做
  area.ts  geo.ts  cluster.ts  maps-url.ts      純函式
  data.ts         所有 Supabase 讀寫，檢查受影響筆數
  store.ts        狀態、網址同步、快取
  sheet.ts        面板、焦點、modal-open
  map.ts          唯一的 Google 地圖實例
  view-plan.ts  view-spots.ts  view-items.ts  view-more.ts
```

- 沿用：`trip-order.ts`、`maps-link.ts`、`spot-import.ts`、`fetch-all.ts`、`escape-html.ts`、`supabase-client.ts`、`/api/explore`、`/api/ai-assistant`。
- `trip-new.astro` 是該頁唯一呼叫 `getSession` 與 `onAuthStateChange` 的地方，規則同現有 `/trip`。
- 收藏也要用 `fetchAllRows`。現在沒有分批讀取，超過 1,000 筆會少資料。
- 不安裝任何套件。純函式的測試用 Node 內建的 `node --test`。
- 單檔不超過 600 行，超過就依畫面再拆。
- 原型程式碼是示範用，資料在記憶體、地圖是畫的。可以參考版面和文案，不要整份複製。

---

## 9. 現有功能對照

第 6 階段對調前，逐項確認都做得到。

| 現有功能 | 新位置 |
|---|---|
| 國家選擇列、行程切換列 | 頂列行程切換 |
| 新增行程、排序、預設行程 | 行程切換 |
| 編輯、刪除行程、協作者 | 更多 → 行程設定 |
| 注意事項摺疊欄 | 行程頁上方一行，點開看全文；站長在更多編輯 |
| 地圖模式／行程模式 | 景點頁／行程頁 |
| 搜 Google、搜已存景點 | 景點頁同一個搜尋框 |
| 貼 Google 地圖連結 | 搜尋框或新增表單 |
| 點地圖新增景點 | 長按地圖 |
| 類型、子類型、想去／已去、連鎖店 | 類型列與篩選面板 |
| 管理類型 | 更多 → 景點類型 |
| 景點備註收合、網址可點 | 清單一行摘要，詳情看全文 |
| 照片放大 | 詳情 |
| 天數新增、刪除、移動 | 天數列與單日選單 |
| 抵達與停留時間 | 每站選單 |
| 景點間交通方式 | 兩站之間的連線 |
| 交通查詢子分頁 | 更多 → 交通方式 |
| 交通方式對應地鐵圖 | 走法內的地鐵圖按鈕，打開地鐵圖面板 |
| 優惠券、地鐵圖、行程關聯分類、個人暫時篩選 | 更多 |
| 收藏國家切換、依行程篩選 | 收藏範圍選單 |
| 管理國家、國家協作者 | 更多 |
| 收藏搜尋、分類、網友推薦、我想買 | 圖鑑與想買清單 |
| 想買名單、朋友篩選 | 想買清單的人員切換、品項詳情 |
| 品項新增、編輯、刪除、多圖上傳規則 | 圖鑑與詳情 |
| 管理收藏分類 | 更多 → 收藏分類 |
| 探索日本與公開開關 | 圖鑑搜尋；開關在更多 → 收藏分類上方 |
| Google、Email 登入，內建瀏覽器提醒 | 登入面板 |
| `/import` 匯入 | 更多 → 匯入，連到現有頁面 |
| AI 助手 | 頂列按鈕 |

---

## 10. 分階段指令

每階段都遵守 `CLAUDE.md`：先計畫、我確認後動工、同一輪 commit 與 push、文件同步、等 Vercel Ready 再測。

### 第 0 階段：住宿保密與修現有問題

【目標】住宿只給站長和協作者看，並修掉 1.3 的第 1、2、3 點。現在的 `/trip` 立刻生效，版面不動。
【範圍】6.2 的 SQL、`src/components/TripPlanner.astro`、`src/components/JapanCollection.astro`、`.gitignore`、`SECURITY_AUDIT.md`、`PROJECT_PROGRESS.md`。
【限制】SQL 由我在 Supabase 執行，你不執行。不改樣式。使用現有的 `escape-html.ts`。
【步驟】
1. **最先做**：把 `trip-prototype/` 和 `trip-redesign*.zip` 加進 `.gitignore`，再 commit `TRIP_REDESIGN_SPEC.md`。
2. 給我 6.1，等我貼結果。確認有「住宿」這個類型、`can_edit_trip` 的用法和規格一致，再給我 6.2。
3. 先改程式再執行 SQL：登入身份改變時（訪客變登入、登入變登出）重新讀取景點，否則登入後要重新整理才看得到住宿。
4. 現有的新增與編輯景點表單加上「只給我和協作者看」勾選，類型選住宿時自動打勾。這個欄位在 SQL 執行前不存在，所以這一步等 SQL 執行後再部署。
5. `TripPlanner.astro` 開頭在建置時讀取全部景點，畫面沒有用到，整段移除，避免以後被寫進靜態網頁。
6. 列出這兩個元件所有把資料庫文字放進 HTML 的位置，標出沒有經過 `escapeHtml` 的，把清單貼給我看，再全部補上，包含屬性值。時刻表網址只接受 `http:`、`https:`。
7. `JapanCollection.astro` 的登入檢查改為白名單、行程協作者、國家協作者符合一項就放行，並且不論是不是白名單，都要讀取行程與國家兩種協作權限。都不符合才維持現在的提示與登出。
8. 行程模式換行程時不畫景點標記。
9. SQL 執行完、部署完成後，用沒有登入的身份檢查：`dist` 或線上網頁原始碼、Supabase 查詢結果都找不到任何一筆住宿的名稱。
10. 告訴我 Vercel 舊的部署網址是否仍可公開打開。若可以，說明怎麼在 Vercel 後台關閉，由我操作。
【驗收標準】
- 無痕視窗打開 `/trip`，沖繩行的景點與行程模式都找不到住宿；用站長登入看得到真實名稱與地址，導航正常。
- 朋友帳號看不到住宿；該行程的協作者看得到，換到沒有授權的行程就看不到。
- 朋友帳號在主控台修改 `spot_types` 影響 0 筆。
- 新增一個類型為住宿的景點，無痕視窗看不到，測完刪除。
- 用管理員新增一筆交通方式與一筆收藏，備註填 `<img src=x onerror=alert(1)>`，畫面顯示原文、不跳視窗，測完刪除。
- 只加了行程協作者的帳號可以登入並編輯那一趟。
- 沖繩行的行程模式切到東京再切回來，地圖只有當天的站。
【明確排除】重構、改版。舊頁面不顯示「這一站不公開」，訪客看到的是少一站，新版才補上。

### 第 1 階段：骨架與景點頁

【目標】在 `/trip-new` 做出外框、行程切換、登入，以及完整的景點頁。
【範圍】第 8 章的新檔案；`Layout.astro` 只做三件事：`[data-no-ptr]` 判斷、新頁面專用的 `viewport-fit=cover` 參數、把 Tabler Icons 固定在目前實際載入的版本。
【限制】不改 `/trip`。不加資料表。頁面加 `noindex`，不放任何入口連結。
【步驟】
1. 寫純函式與測試：`area`、`geo`、`cluster`、`maps-url`、`permissions`。
2. 寫資料層與狀態：讀取、身份、網址同步、快取。身份改變時要重讀。
3. 做外框、行程切換、登入面板、共用面板、提示與復原。
4. 做地圖模組：單一實例、合併標記、首次視野。
5. 做景點頁 4.5 到 4.8。這時還沒有 `move_spots`，「搬到別趟」與改所屬行程先不顯示。
【驗收標準】第 11 章 A、B 兩組。
【明確排除】行程、收藏、更多的內容，先顯示「製作中」。

### 第 2 階段：資料庫

【目標】加入出發日、到了、買到了、搬移函式，並打開搬移功能。
【範圍】6.3 的 SQL；`data.ts`、`view-spots.ts`。
【限制】SQL 由我在 Supabase 執行，你不執行。執行 6.1 的結果我會貼給你，先確認沒有衝突再給我 6.3。
【步驟】
1. 給我 6.1，等我貼結果。
2. 核對既有政策與欄位型別，有差異先說明並修正 SQL。
3. 給我最終 SQL，等我回覆已執行。
4. 用唯讀查詢確認欄位、政策、函式都存在。
5. 接上「搬到別趟」與改所屬行程。
6. 更新 `SECURITY_AUDIT.md`、`PROJECT_ARCHITECTURE_V2.md`。
【驗收標準】
- 搬 3 個景點到別趟，再按復原，數量都正確，原本排好的天數也回來。
- 朋友帳號與訪客讀 `trip_schedule` 得到 0 筆。
- 協作者搬到沒有權限的行程會失敗，而且一個都沒搬。
【明確排除】6.4。

### 第 3 階段：行程頁

【目標】完成 4.2、4.3、4.4。
【範圍】`view-plan.ts`、`map.ts`、`data.ts`。
【限制】直線距離要標明「直線」。不呼叫 Google 路線 API。
【步驟】
1. 總覽與開天數。
2. 單日時間軸、時間、每站選單。
3. 拖曳與鍵盤排序。
4. 加入景點與順路建議。
5. 走法與整天路線。
6. 出發日、日期、下一站。
【驗收標準】第 11 章 C 組。
【明確排除】自動排行程、實際車程計算。

### 第 4 階段：收藏頁

【目標】完成 4.9、4.10。
【範圍】`view-items.ts`、`data.ts`。
【限制】照第 7 章權限。圖片上傳沿用現有規則。
【步驟】
1. 範圍、搜尋、分類、圖鑑。
2. 詳情與表單。
3. 愛心與數量。
4. 想買清單、打勾、朋友切換。
5. 探索日本。
【驗收標準】第 11 章 D 組。
【明確排除】金額統計、記帳連動。

### 第 5 階段：更多與 AI

【目標】完成 4.11，補齊第 9 章全部功能。
【範圍】`view-more.ts`、`sheet.ts`、`AiAssistant.astro` 的呼叫端。
【限制】`/api/ai-assistant` 的工具與權限不變。
【步驟】
1. 注意事項、行程設定、協作者、刪除行程。
2. 交通方式、優惠券、地鐵圖。
3. 國家、類型、收藏分類、沒有歸屬的景點。
4. AI 面板，寫入後重新讀資料。
5. 逐項核對第 9 章，把結果做成表格貼給我。
【驗收標準】第 11 章 E 組，且第 9 章沒有缺項。
【明確排除】新的管理功能。

### 第 6 階段：對調

【目標】`/trip` 換成新版，舊版留退路。
【範圍】`src/pages/trip.astro`、`trip-new.astro`、三份專案文件。
【限制】動工前要我明確說可以。舊元件先不刪。
【步驟】
1. 舊頁改到 `/trip-old`，加 `noindex`。新頁改到 `/trip`，`/trip-new` 轉址到 `/trip`。
2. 確認首頁卡片、`/admin`、登入導回都正常。
3. 給我 6.4 的 SQL，等我執行。
4. 更新文件。
5. 我用滿兩週沒問題後，另開任務刪除 `/trip-old`、舊元件與舊樣式。
【驗收標準】五種身份各走一次主要流程。朋友帳號讀 `wishlist_items` 只有自己的。
【明確排除】刪除舊檔。

---

## 11. 驗收清單

手機 375×812 與電腦 1440×900 各做一次。

**A 外框**
- [ ] 四個分頁都能一次點到，重新整理後停在同一個位置
- [ ] 打開詳情後按手機返回鍵，只關面板
- [ ] 清單往下滑、面板內往下滑，都不會重新整理頁面
- [ ] 換行程後，上一趟的搜尋與篩選不會留下
- [ ] 訪客看不到首頁、AI、任何編輯按鈕
- [ ] 寬度 360px 沒有左右捲動

**B 景點**
- [ ] 東京行首次打開，看得出東京各區，不是縮到整個關東
- [ ] 改篩選時地圖不會移動
- [ ] 搜尋「拉麵」、搜不存在的店、貼分享連結，各得到正確結果
- [ ] 連鎖店沒標出的數量正確，搜尋時會標出來
- [ ] 同一個地點已經存過時會提示
- [ ] 訪客搜尋住宿名稱、看清單、看地圖都找不到住宿
- [ ] 一次選 3 個排進第 2 天，再復原

**C 行程**
- [ ] 沒有天數的行程，按「5 天」就開好
- [ ] 手機拖曳第 1 站到第 3 站，重新整理後順序還在
- [ ] 單日 1 站、5 站、6 站、10 站的整天路線分段正確
- [ ] 出發日設成昨天，打開就是第 2 天，並有下一站
- [ ] 同一間飯店排在多天，只在一天按「到了」，其他天不受影響
- [ ] 訪客看不到日期，住宿顯示「這一站不公開」，編號和站數正確

**D 收藏**
- [ ] 朋友只能改自己的想買，看不到別人的
- [ ] 站長打勾後，朋友看得到買到了
- [ ] 換行程後收藏跟著換；單獨換收藏國家，行程不動
- [ ] 國家協作者只能改自己加的品項

**E 更多**
- [ ] 刪除行程時選擇搬到別趟，景點數正確
- [ ] AI 新增一個景點後，畫面馬上看得到
- [ ] 協作者移除後，對方重新整理就不能編輯

**F 共通**
- [ ] 飛航模式下可以看上次內容，修改時說明沒有完成
- [ ] 只用鍵盤可以完成：換行程、加景點、調順序、關面板
- [ ] 主控台沒有錯誤

---

## 12. 設計檢查紀錄

原型做完後，我以 360、390、768、1440 四種寬度實測，並用程式跑過 20 項操作、五種身份，以及溢出、按鈕大小、文字對比檢查。過程中改掉的問題：

| 輪次 | 發現 | 修正 |
|---|---|---|
| 1 | 總覽的重疊站點被往右推到海上 | 改成不編號、不位移的小圓點 |
| 1 | 東京首次視野被遠處景點拉遠，178 個擠成一顆 | 改用中位距離決定視野 |
| 1 | 想買清單備註折成三行 | 改成一行摘要 |
| 2 | 復原提示擋住後來打開的面板 | 打開面板或換頁就收起 |
| 2 | 空行程打開是一片空白地圖 | 直接顯示新增提示 |
| 2 | 電腦版詳情蓋住地圖上選中的點 | 改蓋在清單上 |
| 3 | 拖曳落點在名稱兩行時會差一格 | 改用每列實際高度計算 |
| 3 | 鍵盤關閉面板後焦點消失 | 回到原本的按鈕 |
| 3 | 分組按鈕看不出有哪些選項 | 改成選單；篩選補上地區 |
| 4 | 原型讓協作者改行程名稱，和實際權限不符 | 改為只有站長 |
| 4 | 刪除行程會讓景點變成沒有歸屬 | 刪除前先選要搬到哪一趟 |
| 5 | 住宿名稱與地址對所有人公開 | 改由資料庫擋，並用五種身份逐頁檢查不會出現 |
| 5 | 任何登入的人都能改類型，可以藉此解除住宿保密 | 類型改為只有站長能改 |

原型沒有涵蓋、要在正式版實測的：真的 Google 地圖效能、實機觸控拖曳、相機上傳、Google 登入導回、AI 寫入後更新。
