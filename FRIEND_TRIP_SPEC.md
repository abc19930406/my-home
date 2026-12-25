# 朋友自己的行程與「複製給朋友」規格

日期：2026-12-25　對照程式碼：`ae9af03`　對應原型：`zone-prototype/index.html`（「其他情境」裡的「把東京行複製給朋友」）

**排在 `ZONE_SPEC.md` 三個階段都驗收完之後。** 複製會包含商圈，沒有商圈的資料表會執行失敗。

站長看第 1 章就夠。Claude Code 執行時要讀完整份。畫面以原型為準，權限與資料以這份文件為準，兩者衝突時先停下來問。原型的資料在記憶體，不要整份複製程式碼。

---

## 1. 給站長看的重點

### 1.1 會多出什麼

- **朋友有自己的行程**：每個朋友可以開自己的行程，自己排第幾天去哪個商圈、設出發日、加景點和住宿。
- **複製給朋友**：在你的行程按一下，選要給誰、給什麼，一次給好。之後兩份各改各的，互不影響。
- **只給幾個景點**：景點頁「選取多個」後按「給朋友」。
- **朋友自己拿**：朋友看你的行程時，可以按「複製成我的行程」。

### 1.2 會給什麼、不會給什麼

| 會給 | 不會給 |
|---|---|
| 景點（全部，或只有你的必去） | 住宿等不公開的景點，和牽涉到它們的交通方式 |
| 天數安排：商圈、時間、順序 | 出發日 |
| 存過的交通方式 | 你去過沒、評價 |
| 公開注意事項的文字 | 不公開的注意事項、所有附件 |
| 你的必去，標成「站長推薦」 | 想買清單（維持原本的做法） |

景點和安排的備註會照原文給。備註裡如果寫到住宿位置，朋友看得到。

### 1.3 誰看得到

| | 朋友本人 | 站長 | 其他朋友、訪客 |
|---|---|---|---|
| 朋友的行程 | 看、改、刪 | 看不到。他打開「讓站長也看得到」才能看，不能改 | 看不到 |
| 朋友行程裡的住宿、出發日、注意事項 | 看、改 | 一律看不到 | 看不到 |
| 站長的行程 | 和現在一樣 | 和現在一樣 | 和現在一樣 |

「站長看不到」指的是網站上。你能登入 Supabase 後台，那裡看得到所有資料，所以畫面上寫「網站上只有你看得到」，不要寫「沒有人看得到」。

### 1.4 再給一次

同一趟已經給過他，會問你：

- **補上他沒有的景點**：只加新的，不動他排好的天數。他自己刪掉的景點也會補回來。
- **另外再給一份新的**：他會有兩份。

給完 10 分鐘內可以收回。超過就不能，避免刪掉他已經改過的東西。

### 1.5 這次不做

- 朋友的行程再找別人一起編輯。
- 朋友自己建商圈。商圈由你維護，大家共用。
- 朋友上傳景點照片。現在的照片空間是公開的，也只開放給你和行程協作者。複製過去的照片看得到。
- 你改了行程後自動更新朋友那份。

### 1.6 執行方式

1. 確認 `ZONE_SPEC.md` 三個階段都做完。
2. 對 Claude Code 說：`讀 FRIEND_TRIP_SPEC.md，執行第 1 階段，先給我計畫`
3. 驗收完再做第 2 階段。
4. 第 1 階段要你在 Supabase 執行兩次 SQL（查詢、修改），第 2 階段一次。

---

## 2. 畫面

### 2.1 換一趟行程

| 身份 | 清單順序 |
|---|---|
| 朋友、協作者 | 「我的行程」（標「網站上只有你看得到」），再來是「站長的行程・國家」 |
| 站長 | 自己的行程依國家，最後是「朋友分享給你看的」，每筆寫出朋友名字 |
| 訪客、未受邀 | 只有站長的行程，和現在一樣 |

- 朋友收到的那份標「站長給的」。朋友可按「開一趟我的行程」。
- 站長以外的登入者，頂端行程名稱旁標「我的」或「站長的」，因為兩份名稱常常相同。站長看朋友分享的行程時標「朋友的」。
- 調整順序、設成預設只對站長自己的行程有效。

### 2.2 打開頁面先看到哪一趟

依序：網址指定的 → 還沒打開過的「站長給的」 → 上次開的 → 自己最新的一趟 → 站長的預設行程。站長不適用第 2 到第 4 項，維持現在的規則。

「上次開的」和「打開過的」以帳號 id 分開存在 `localStorage`，讀寫包 `try/catch`，登出時清掉。

### 2.3 自己的行程

- 能做的事和站長在自己行程裡一樣：天數、商圈、固定點、出發日、景點、搬到自己別趟、注意事項、刪除。
- 沒有：協作者、設成預設、AI 助手、上傳景點與走法照片、景點類型與商圈管理。
- 行程設定多一個開關「讓站長也看得到」，說明「他只能看，不能改；住宿、日期和注意事項仍看不到」。
- 注意事項沒有「公開」選項，一律不公開。
- 總覽最上方說明「這份是你的，可以隨意改，不會影響站長。住宿要自己加。」
- 刪除：可以刪掉最後一趟。景點可搬到自己別趟，或一起刪。
- 住宿的「只有站長和協作者看得到」改成「網站上只有你看得到」。
- 收藏分頁顯示那個國家的一般收藏。

### 2.4 複製給朋友（站長）

入口：總覽最上方按鈕、「更多」分頁。只在站長自己的行程出現。

1. 給誰：顯示已選的名字，點開是朋友清單。超過 6 位出現搜尋。可多選，搜尋不會清掉已選的。給過的標「已經給過一份」。名單來自 `allowed_users`，沒有顯示名稱就用 Email。
2. 選到給過的人時，出現 1.4 的兩個選項。
3. 想去的地方：全部 N 個，或只給我的必去 N 個。後者加註「排在固定時間的點也會一起給」。
4. 天數安排、交通方式、注意事項、標出我的必去，預設都開。
5. 明確寫出不會給的東西和不公開景點的數量。
6. 按鈕寫「複製給 N 位朋友」。沒選人時不能按。

完成後列出每位朋友拿到幾個景點、幾天；提供一段可複製的訊息（行程名稱、用 Safari 或 Chrome、Google 登入、`/trip` 網址），以及「收回這次」。無法寫入剪貼簿時請他長按文字。

「選取多個」的「給朋友」用同一個面板，不出現第 3、4 項，只留「標出我的必去」。

### 2.5 複製成我的行程（朋友）

在站長行程的總覽和「更多」分頁。按下直接複製全部公開內容並打開那一份，可復原（刪掉剛建立的那一趟）。訪客與未受邀帳號不顯示。不會標「站長推薦」。

### 2.6 第 1 階段補充（2026-12-25 站長核准）

和前面不同的地方，以這裡為準。

1. 朋友打開分享後，站長仍看不到他行程裡的必去。4.2 的 `spot_marks_follow_spot` 已照這條修正。
2. 「上次開的」只記行程編號，登出不清。登入前自動打開的那一趟不算指定的行程，登入後回到自己上次那一趟；自己點選或網址指定的仍優先。
3. 「我的行程」、頂端標示、開行程只給朋友名單（`allowed_users`）上的人。只有協作者身份的人畫面不變。
4. 不改 `JapanCollection.astro`、`TripPlanner.astro`（`CLAUDE.md` 規定舊版凍結）。讀寫由資料庫擋，`trip-order.ts` 只認站長的行程，所以舊版的預設行程不變。
5. 朋友刪行程時先刪附件，再刪行程；行程刪掉後他就沒有權限清附件。站長刪自己行程的順序不變。
6. 刪商圈的確認畫面寫明「朋友的行程排了這一區也會移出」。
7. 離線快取記下帳號，換了帳號或沒登入時不顯示朋友的行程。站長看到的分享行程不存。
8. 「還沒打開過的站長給的行程先開」留到第 2 階段，和複製一起做。
9. 4.1 核對時發現 `can_edit_trip_file` 直接放行 `is_admin()`，站長會讀得到朋友的附件。4.2 第 8 段一起修正：行程還在時只看 `can_edit_trip`，行程已刪才由站長清理。
10. `is_friend()` 原本用 `ilike` 比對，信箱裡的 `_` 會被當成任意字。4.2 第 9 段改成完全相同（不分大小寫）。
11. 朋友剛開的行程沒有景點，照 `ZONE_SPEC.md` 的規則一個商圈都不會出現，就無法照第 7 章 A 組「排兩天商圈」。所以朋友的行程列出這個國家的全部商圈，有存景點的在前；站長的行程不變。

### 2.7 第 2 階段補充（2026-12-25 站長核准）

和前面不同的地方，以這裡為準。

1. 收回時，行程看建立時間（`created_at`），不看 `copied_at`。「補上」會更新 `copied_at`，用它判斷會收走早就給過、朋友已經改過的行程。
2. 朋友自己複製的，站長不會知道，也不會被「補上」。`copy_trip_receivers` 和「補上」只認站長給過的那一份。朋友可能因此有兩份，站長給的那份標「站長給的」。
3. 「站長給的」用 `copy_batch` 分辨：只有站長給的才有值。
4. 收回前確認一次，寫明會連朋友這幾分鐘加的東西一起刪。關掉完成畫面後，10 分鐘內再開「複製給朋友」仍可收回；重新整理網頁後就沒有。
5. `trips.note` 不複製，只有舊版 `/trip-old` 在用。
6. 「補上」只加新景點，不更新原有景點的「站長推薦」，也不補新舊景點之間的交通方式。
7. 「複製成我的行程」只給朋友名單上的人，和 2.6 第 3 點一致。
8. 畫面一次最多選 10 位。實測給兩位、每份 303 個景點共花 0.52 秒，20 位約 5 秒，離逾時太近。資料庫的上限仍是 20 位。
9. 連線中斷時不知道有沒有送到，不自動重送。畫面會重查給過誰，請站長看過再決定；這種情況沒有收回按鈕，要由朋友自己刪。

---

## 3. 規則

- 「是不是自己的行程」一律看 `trips.owner_email`。空白是站長的。
- `canEditTrip` 現在對站長一律回傳 `true`，要改成看行程：朋友的行程，站長是 `false`。
- 新增 `canOwnTrip`：站長對自己的行程、朋友對自己的行程是 `true`；協作者對站長的行程是 `false`。名稱、出發日、刪除、注意事項開關、分享開關用它判斷。
- 必去：自己行程的景點也用 `spot_marks`，只有本人能標。站長看不到。
- 去過：自己的行程等於可編輯者，用 `spots.status`。
- 商圈：依行程的國家取得，用目前這一趟的景點計算歸屬。朋友的景點不可算進站長的口袋名單，反過來也一樣。
- 「可能重複」的提醒只比對同一位主人的行程。

---

## 4. 資料庫

以下 SQL 在測試用的 PostgreSQL 執行過。測了站長、兩位朋友、協作者、未受邀、訪客六種身份，包含直接呼叫資料庫、冒用別人、把行程變公開、夾帶住宿、分享中被竄改、移出名單與回復。

測試用的是仿造的資料表。正式資料庫的政策可能有差，所以 4.1 一定要先查。

### 4.1 先查（只讀）

```sql
select p.proname, pg_get_functiondef(p.oid) as definition
from pg_proc p
where p.pronamespace = 'public'::regnamespace
  and p.proname in ('is_admin','is_friend','can_edit_trip','can_mark_spot',
                    'can_edit_trip_file','can_read_trip_file','move_spots',
                    'copy_trip','trips_guard','spots_owner_guard');

select tablename, policyname, permissive, cmd, roles, qual, with_check
from pg_policies
where schemaname = 'public'
  and tablename in ('trips','trip_days','spots','day_spots','spot_transport_routes',
                    'trip_subway_categories','trip_notes','trip_schedule','spot_marks','zones')
order by tablename, cmd, policyname;

select table_name, column_name, data_type, is_nullable, is_generated, column_default
from information_schema.columns
where table_schema = 'public'
  and table_name in ('trips','trip_days','spots','day_spots','spot_transport_routes',
                     'trip_subway_categories','trip_notes','allowed_users')
order by table_name, ordinal_position;

select conrelid::regclass as table_name, conname, pg_get_constraintdef(oid)
from pg_constraint
where contype in ('u','c','f')
  and conrelid in ('public.trips'::regclass,'public.trip_days'::regclass,'public.spots'::regclass,
                   'public.day_spots'::regclass,'public.trip_notes'::regclass,
                   'public.trip_subway_categories'::regclass);

select event_object_table, trigger_name, event_manipulation, action_timing
from information_schema.triggers where trigger_schema = 'public' order by 1, 2;
```

核對，任何一項不符就先停下來告訴我：

- 把 `can_edit_trip`、`can_mark_spot` 的完整定義存進 `SECURITY_AUDIT.md`，回復時要用。
- `can_edit_trip` 的參數叫 `p_trip_id`，內容只有「站長或可編輯的協作者」。多了別的條件要併進新版。
- `can_edit_trip_file` 的判斷只透過 `can_edit_trip`，沒有另外放行 `is_admin()`。有的話，站長會讀得到朋友的附件，要一起改。
- `zones`、`spot_marks`、`day_spots.zone_id` 已經存在。
- 沒有產生欄位（`is_generated` 都是 `NEVER`）。各表主鍵 `id` 都是 `uuid`。
- `trips.name` 沒有唯一限制。
- `trip_notes` 有 `files`、`is_private`。

上面五段在 Supabase 要分開執行。下面這段內容相同，結果集中在一格，信箱會自動遮掉（2026-12-25 補）：

```sql
with x(k, v) as (
  select '1 函式 ' || p.proname, pg_get_functiondef(p.oid)
  from pg_proc p
  where p.pronamespace = 'public'::regnamespace
    and p.proname in ('is_admin','is_friend','can_edit_trip','can_mark_spot','can_edit_trip_file',
                      'can_read_trip_file','move_spots','copy_trip','trips_guard','spots_owner_guard')
  union all
  select '2 規則 ' || tablename || ' ' || cmd || ' ' || policyname,
         permissive || ' ' || roles::text || ' using: ' || coalesce(qual, '-') || ' check: ' || coalesce(with_check, '-')
  from pg_policies
  where schemaname = 'public'
    and tablename in ('trips','trip_days','spots','day_spots','spot_transport_routes',
                      'trip_subway_categories','trip_notes','trip_schedule','spot_marks','zones')
  union all
  select '3 欄位 ' || table_name,
         string_agg(column_name || ' ' || data_type
           || case when is_nullable = 'NO' then ' 必填' else '' end
           || case when is_generated <> 'NEVER' then ' 產生欄位' else '' end
           || case when column_default is not null then ' 預設' else '' end, ', ' order by ordinal_position)
  from information_schema.columns
  where table_schema = 'public'
    and table_name in ('trips','trip_days','spots','day_spots','spot_transport_routes','trip_subway_categories',
                       'trip_notes','trip_schedule','spot_marks','zones','allowed_users')
  group by table_name
  union all
  select '4 限制 ' || conrelid::regclass || ' ' || conname, pg_get_constraintdef(oid)
  from pg_constraint
  where contype in ('p','u','c','f')
    and (conrelid in ('public.trips'::regclass,'public.trip_days'::regclass,'public.spots'::regclass,
                      'public.day_spots'::regclass,'public.trip_notes'::regclass,'public.trip_schedule'::regclass,
                      'public.trip_subway_categories'::regclass)
         or confrelid = 'public.trips'::regclass)
  union all
  select '5 觸發器 ' || tgrelid::regclass || ' ' || tgname, pg_get_triggerdef(oid)
  from pg_trigger
  where not tgisinternal and tgrelid in (select c.oid from pg_class c where c.relnamespace = 'public'::regnamespace)
  union all
  select '6 授權 ' || table_name, string_agg(grantee || ':' || privilege_type, ', ' order by grantee, privilege_type)
  from information_schema.role_table_grants
  where table_schema = 'public' and table_name in ('trips','spots','trip_schedule') and grantee in ('anon','authenticated')
  group by table_name
  union all
  select '7 數量', (select count(*) from public.trips) || ' 趟行程，' || (select count(*) from public.spots) || ' 個景點'
)
select regexp_replace(string_agg('## ' || k || chr(10) || v, chr(10) order by k),
                      '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+', '(信箱)', 'g') as 查詢結果
from x;
```

核對，任何一項不符就先停下來告訴我：

- `trips.country_id` 的外鍵不是連動刪除（`on delete cascade`），否則刪國家會刪掉朋友的行程。
- `trips`、`spots` 等表沒有只看 `is_admin()` 就放行景點、天數寫入的政策。

### 4.2 修改之一：主人與權限（第 1 階段）

```sql
begin;

-- 1. 行程的主人：空白＝站長的公開行程；有信箱＝那位朋友自己的
alter table public.trips
  add column owner_email     text check (owner_email = lower(trim(owner_email)) and owner_email <> ''),
  add column share_with_host boolean not null default false,
  add column copied_from     uuid references public.trips(id) on delete set null,
  add column copy_batch      uuid,
  add column copied_at       timestamptz,
  add constraint trips_owned_not_default
    check (owner_email is null or is_default is not true);
create index trips_owner_email_idx on public.trips (owner_email) where owner_email is not null;

alter table public.spots
  add column host_pick   boolean not null default false,
  add column copied_from uuid references public.spots(id) on delete set null,
  add column copy_batch  uuid,
  add column copied_at   timestamptz;
create index spots_copied_from_idx on public.spots (copied_from) where copied_from is not null;

-- 2. 誰能編輯：站長的行程照舊；朋友的行程只有他本人，站長也不行
create or replace function public.can_edit_trip(p_trip_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select case
    when exists (select 1 from trips where id = p_trip_id and owner_email is not null) then
      public.is_friend() and exists (
        select 1 from trips
        where id = p_trip_id and owner_email = lower(auth.jwt() ->> 'email')
      )
    else
      public.is_admin() or exists (
        select 1 from trip_collaborators c
        where c.trip_id = p_trip_id
          and c.can_edit_itinerary
          and lower(c.user_email) = lower(auth.jwt() ->> 'email')
      )
  end;
$$;

-- 3. 誰看得到：朋友的行程只有本人；他打開分享，站長才看得到
create policy "trips_hide_owned_anon" on public.trips
  as restrictive for select to anon
  using (owner_email is null);
create policy "trips_hide_owned" on public.trips
  as restrictive for select to authenticated
  using (
    owner_email is null
    or owner_email = lower(auth.jwt() ->> 'email')
    or (share_with_host and public.is_admin())
  );

-- 底下的資料一律跟著行程走
create policy "trip_days_follow_trip" on public.trip_days
  as restrictive for select to anon, authenticated
  using (trip_id in (select id from public.trips));
create policy "spots_follow_trip" on public.spots
  as restrictive for select to anon, authenticated
  using (trip_id is null or trip_id in (select id from public.trips));
create policy "day_spots_follow_day" on public.day_spots
  as restrictive for select to anon, authenticated
  using (day_id in (select id from public.trip_days));
create policy "trip_subway_follow_trip" on public.trip_subway_categories
  as restrictive for select to anon, authenticated
  using (trip_id in (select id from public.trips));
create policy "trip_notes_follow_trip" on public.trip_notes
  as restrictive for select to anon, authenticated
  using (trip_id in (select id from public.trips));
-- 朋友的注意事項一律不公開，附件才不會被別人讀到
create policy "trip_notes_owned_private_insert" on public.trip_notes
  as restrictive for insert to authenticated
  with check (is_private or trip_id in (select id from public.trips where owner_email is null));
create policy "trip_notes_owned_private_update" on public.trip_notes
  as restrictive for update to authenticated
  using (true)
  with check (is_private or trip_id in (select id from public.trips where owner_email is null));
create policy "spot_marks_follow_spot" on public.spot_marks
  as restrictive for select to authenticated
  -- 朋友打開分享後，他行程裡的必去站長仍看不到(2026-12-25 修正)
  using (
    user_id = auth.uid()
    or spot_id in (
      select s.id from public.spots s
      where s.trip_id is null or s.trip_id in (select id from public.trips where owner_email is null)
    )
  );

-- 4. 朋友可以新增、修改、刪除自己的行程；站長不能動朋友的
create policy "trips_owner_insert" on public.trips
  for insert to authenticated
  with check (owner_email = lower(auth.jwt() ->> 'email') and public.is_friend());
create policy "trips_owner_update" on public.trips
  for update to authenticated
  using (owner_email = lower(auth.jwt() ->> 'email') and public.is_friend())
  with check (owner_email = lower(auth.jwt() ->> 'email') and public.is_friend());
create policy "trips_owner_delete" on public.trips
  for delete to authenticated
  using (owner_email = lower(auth.jwt() ->> 'email') and public.is_friend());

create policy "trips_owned_insert_guard" on public.trips
  as restrictive for insert to authenticated
  with check (owner_email is null or owner_email = lower(auth.jwt() ->> 'email'));
create policy "trips_owned_update_guard" on public.trips
  as restrictive for update to authenticated
  using (owner_email is null or owner_email = lower(auth.jwt() ->> 'email'));
create policy "trips_owned_delete_guard" on public.trips
  as restrictive for delete to authenticated
  using (owner_email is null or owner_email = lower(auth.jwt() ->> 'email'));

-- 5. 出發日：朋友寫自己的；站長不能動朋友的
create policy "trip_schedule_owner_write" on public.trip_schedule
  for all to authenticated
  using (
    public.can_edit_trip(trip_id)
    and trip_id in (select id from public.trips where owner_email is not null)
  )
  with check (
    public.can_edit_trip(trip_id)
    and trip_id in (select id from public.trips where owner_email is not null)
  );
create policy "trip_schedule_owned_guard" on public.trip_schedule
  as restrictive for all to authenticated
  using (public.can_edit_trip(trip_id))
  with check (public.can_edit_trip(trip_id));

-- 6. 主人不能改；景點不能在「站長的行程」和「朋友的行程」之間搬，只能複製
create or replace function public.trips_guard()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' then
    if new.owner_email is distinct from old.owner_email then
      raise exception '行程的主人不能更改';
    end if;
    return new;
  end if;
  -- 刪朋友的行程時連景點一起刪；留下來會變成沒有行程、所有人都看得到的景點
  if old.owner_email is not null then
    delete from day_spots where day_id in (select id from trip_days where trip_id = old.id);
    delete from spots where trip_id = old.id;
  end if;
  return old;
end;
$$;
create trigger trips_guard before update or delete on public.trips
  for each row execute function public.trips_guard();

create or replace function public.spots_owner_guard()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.trip_id is distinct from old.trip_id
     and (select owner_email from trips where id = new.trip_id)
         is distinct from (select owner_email from trips where id = old.trip_id) then
    raise exception '景點不能搬到別人的行程';
  end if;
  return new;
end;
$$;
create trigger spots_owner_guard before update of trip_id on public.spots
  for each row execute function public.spots_owner_guard();

revoke all on function public.trips_guard() from public, anon, authenticated;
revoke all on function public.spots_owner_guard() from public, anon, authenticated;

-- 7. 個人必去：朋友自己行程裡的景點，只有他本人能標
create or replace function public.can_mark_spot(p_spot_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from spots s
    left join trips t on t.id = s.trip_id
    where s.id = p_spot_id
      and case
        when t.owner_email is not null then public.can_edit_trip(t.id)
        when public.is_admin() then true
        else
          (not s.is_private or public.can_edit_trip(s.trip_id))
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
      end
  );
$$;

-- 8. 注意事項的附件：跟著行程的編輯權，站長讀不到朋友的；行程已經刪掉的才由站長清理
create or replace function public.can_edit_trip_file(p_path text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when exists (select 1 from public.trips t where t.id::text = split_part(p_path, '/', 1)) then
      exists (
        select 1 from public.trips t
        where t.id::text = split_part(p_path, '/', 1) and public.can_edit_trip(t.id)
      )
    else public.is_admin()
  end;
$$;

-- 9. 朋友名單：信箱要完全相同(不分大小寫)，底線不再被當成任意字
create or replace function public.is_friend()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.allowed_users
    where lower(email) = lower(auth.jwt() ->> 'email')
  );
$$;

commit;
```

執行後確認，數字要和執行前相同：

```sql
select (select count(*) from public.trips) as 行程,
       (select count(*) from public.trips where owner_email is not null) as 朋友的行程,
       (select count(*) from public.spots) as 景點;
```

「朋友的行程」要是 0。再用沒登入的視窗打開 `/trip`，三趟行程和景點數都要和之前一樣。

執行後再跑這段權限測試。會用假的朋友帳號實際試一遍再全部撤回，每一行都要是「正常」（2026-12-25 補）：

```sql
do $$
declare
  u record; v_admin text; v_a text; v_b text; v_c text; v_uid uuid;
  v_country uuid; v_zone uuid; v_type uuid; v_host uuid; v_host_spot uuid;
  v_trip uuid; v_day uuid; v_spot uuid; v_room uuid; n integer; m integer; r text := '';
begin
  for u in select id, email from auth.users loop
    v_admin := json_build_object('sub', u.id, 'email', u.email, 'role', 'authenticated')::text;
    perform set_config('request.jwt.claims', v_admin, true);
    exit when public.is_admin();
  end loop;
  select id into v_uid from auth.users where id <> u.id limit 1;
  v_a := json_build_object('sub', v_uid, 'email', 'test-a@example.test', 'role', 'authenticated')::text;
  v_b := json_build_object('sub', gen_random_uuid(), 'email', 'test-b@example.test', 'role', 'authenticated')::text;
  v_c := json_build_object('sub', gen_random_uuid(), 'email', 'nobody@example.test', 'role', 'authenticated')::text;

  begin
    insert into allowed_users (email) values ('test-a@example.test'), ('test-b@example.test');
    select id, country_id into v_zone, v_country from zones limit 1;
    select id into v_type from spot_types where is_lodging limit 1;
    select id, trip_id into v_host_spot, v_host from spots where not is_private and trip_id is not null limit 1;

    -- 朋友 A
    perform set_config('request.jwt.claims', v_a, true);
    execute 'set local role authenticated';
    insert into trips (name, emoji, country_id, sort_order, owner_email)
      values ('測試', '🧳', v_country, 1, 'test-a@example.test') returning id into v_trip;
    insert into trip_days (trip_id, day_number) values (v_trip, 1) returning id into v_day;
    insert into day_spots (day_id, zone_id, order_index) values (v_day, v_zone, 0);
    insert into spots (trip_id, name, address, lat, lng, status)
      values (v_trip, '測試店', '測試', 35.7, 139.7, 'want') returning id into v_spot;
    insert into spots (trip_id, name, address, lat, lng, status, spot_type_id, is_private)
      values (v_trip, '測試住宿', '測試', 35.7, 139.7, 'want', v_type, true) returning id into v_room;
    insert into trip_schedule (trip_id, start_date) values (v_trip, current_date);
    insert into trip_notes (trip_id, title, is_private, sort_order) values (v_trip, '測試', true, 0);
    insert into spot_marks (spot_id, is_must) values (v_spot, true);
    r := r || '朋友開行程、排商圈、加住宿、設出發日、寫注意事項、標必去：正常' || chr(10);

    begin
      insert into trip_notes (trip_id, title, is_private, sort_order) values (v_trip, '測試', false, 1);
      r := r || '擋下朋友公開注意事項：失敗' || chr(10);
    exception when others then r := r || '擋下朋友公開注意事項：正常' || chr(10);
    end;
    begin
      update trips set owner_email = null where id = v_trip;
      r := r || '擋下把行程變成公開：失敗' || chr(10);
    exception when others then r := r || '擋下把行程變成公開：正常' || chr(10);
    end;
    begin
      update spots set trip_id = v_host where id = v_spot;
      r := r || '擋下把景點搬進站長的行程：失敗' || chr(10);
    exception when others then r := r || '擋下把景點搬進站長的行程：正常' || chr(10);
    end;
    begin
      insert into day_spots (day_id, spot_id, order_index) values (v_day, v_host_spot, 1);
      r := r || '擋下排站長行程的景點：失敗' || chr(10);
    exception when others then r := r || '擋下排站長行程的景點：正常' || chr(10);
    end;
    update trips set name = name where id = v_host;
    get diagnostics n = row_count;
    update spots set name = name where id = v_host_spot;
    get diagnostics m = row_count;
    r := r || '朋友改不了站長的行程和景點：' || case when n + m = 0 then '正常' else '失敗' end || chr(10);
    r := r || '朋友讀寫得到自己的附件，碰不到站長的：'
      || case when public.can_edit_trip_file(v_trip || '/a.pdf') is true
               and public.can_edit_trip_file(v_host || '/a.pdf') is not true then '正常' else '失敗' end || chr(10);
    perform set_config('request.jwt.claims', replace(v_a, 'test-a@', 'TEST-A@'), true);
    n := case when public.is_friend() then 1 else 0 end;
    perform set_config('request.jwt.claims', replace(v_a, 'test-a@', 'test_a@'), true);
    m := case when public.is_friend() then 1 else 0 end;
    r := r || '朋友名單不分大小寫、底線不會誤認：' || case when n = 1 and m = 0 then '正常' else '失敗' end || chr(10);

    -- 站長，還沒分享
    perform set_config('request.jwt.claims', v_admin, true);
    n := (select count(*) from trips where id = v_trip) + (select count(*) from trip_days where trip_id = v_trip)
       + (select count(*) from spots where trip_id = v_trip) + (select count(*) from day_spots where day_id = v_day)
       + (select count(*) from trip_schedule where trip_id = v_trip) + (select count(*) from trip_notes where trip_id = v_trip)
       + (select count(*) from spot_marks where spot_id = v_spot);
    r := r || '沒分享時站長什麼都看不到：' || case when n = 0 then '正常' else '失敗' end || chr(10);
    begin
      insert into spots (trip_id, name, address, lat, lng, status) values (v_trip, '測試', '測試', 35.7, 139.7, 'want');
      r := r || '擋下站長加景點到朋友的行程：失敗' || chr(10);
    exception when others then r := r || '擋下站長加景點到朋友的行程：正常' || chr(10);
    end;

    update trips set name = name where id = v_host;
    get diagnostics n = row_count;
    update spots set name = name where id = v_host_spot;
    get diagnostics m = row_count;
    insert into trip_days (trip_id, day_number) values (v_host, 99);
    insert into trip_schedule (trip_id, start_date) values (v_host, current_date)
      on conflict (trip_id) do update set start_date = excluded.start_date;
    r := r || '站長照樣能改自己的行程、天數、景點、出發日、附件：'
      || case when n + m = 2 and public.can_edit_trip_file(v_host || '/a.pdf') is true
               and public.can_edit_trip_file(gen_random_uuid() || '/a.pdf') is true then '正常' else '失敗' end || chr(10);

    -- 朋友分享給站長看
    perform set_config('request.jwt.claims', v_a, true);
    update trips set share_with_host = true where id = v_trip;
    perform set_config('request.jwt.claims', v_admin, true);
    n := (select count(*) from trips where id = v_trip) + (select count(*) from trip_days where trip_id = v_trip)
       + (select count(*) from day_spots where day_id = v_day) + (select count(*) from spots where id = v_spot);
    r := r || '分享後站長看得到行程、天數、安排、景點：' || case when n = 4 then '正常' else '失敗' end || chr(10);
    n := (select count(*) from spots where id = v_room) + (select count(*) from trip_schedule where trip_id = v_trip)
       + (select count(*) from trip_notes where trip_id = v_trip) + (select count(*) from spot_marks where spot_id = v_spot);
    r := r || '分享後站長仍看不到住宿、出發日、注意事項、必去、附件：' || case when n = 0
      and public.can_read_trip_file(v_trip || '/a.pdf') is not true then '正常' else '失敗' end || chr(10);
    update trips set name = '改掉' where id = v_trip;
    get diagnostics n = row_count;
    update spots set name = '改掉' where id = v_spot;
    get diagnostics m = row_count;
    n := n + m;
    delete from trips where id = v_trip;
    get diagnostics m = row_count;
    r := r || '分享後站長不能改也不能刪：' || case when n + m = 0 then '正常' else '失敗' end || chr(10);

    -- 另一位朋友
    perform set_config('request.jwt.claims', v_b, true);
    n := (select count(*) from trips where id = v_trip) + (select count(*) from trip_days where trip_id = v_trip)
       + (select count(*) from spots where trip_id = v_trip) + (select count(*) from day_spots where day_id = v_day)
       + (select count(*) from trip_schedule where trip_id = v_trip) + (select count(*) from trip_notes where trip_id = v_trip);
    r := r || '其他朋友看不到：' || case when n = 0 then '正常' else '失敗' end || chr(10);
    begin
      insert into trips (name, country_id, owner_email) values ('冒名', v_country, 'test-a@example.test');
      r := r || '擋下冒用別人的名字開行程：失敗' || chr(10);
    exception when others then r := r || '擋下冒用別人的名字開行程：正常' || chr(10);
    end;
    begin
      insert into trips (name, country_id) values ('公開', v_country);
      r := r || '擋下朋友開公開的行程：失敗' || chr(10);
    exception when others then r := r || '擋下朋友開公開的行程：正常' || chr(10);
    end;

    -- 沒被邀請的帳號
    perform set_config('request.jwt.claims', v_c, true);
    begin
      insert into trips (name, country_id, owner_email) values ('陌生', v_country, 'nobody@example.test');
      r := r || '擋下沒被邀請的人開行程：失敗' || chr(10);
    exception when others then r := r || '擋下沒被邀請的人開行程：正常' || chr(10);
    end;

    -- 他變成站長這趟的協作者
    execute 'reset role';
    insert into trip_collaborators (trip_id, user_email, can_edit_itinerary) values (v_host, 'nobody@example.test', true);
    execute 'set local role authenticated';
    update spots set name = name where id = v_host_spot;
    get diagnostics n = row_count;
    update trip_schedule set start_date = start_date where trip_id = v_host;
    get diagnostics m = row_count;
    r := r || '協作者照樣能改站長的景點、不能改出發日：' || case when n = 1 and m = 0 then '正常' else '失敗' end || chr(10);

    -- 沒登入
    perform set_config('request.jwt.claims', '{"role":"anon"}', true);
    execute 'set local role anon';
    n := (select count(*) from trips where id = v_trip) + (select count(*) from trip_days where trip_id = v_trip)
       + (select count(*) from spots where trip_id = v_trip) + (select count(*) from day_spots where day_id = v_day)
       + (select count(*) from trip_notes where trip_id = v_trip);
    m := (select count(*) from trips where id = v_host) + (select count(*) from spots where id = v_host_spot);
    r := r || '沒登入看不到朋友的，照樣看得到站長的：' || case when n = 0 and m = 2 then '正常' else '失敗' end || chr(10);

    -- 朋友刪掉自己的行程，景點要一起消失
    perform set_config('request.jwt.claims', v_a, true);
    execute 'set local role authenticated';
    delete from trips where id = v_trip;
    get diagnostics n = row_count;
    execute 'reset role';
    m := (select count(*) from spots where id in (v_spot, v_room));
    r := r || '朋友刪行程，景點一起刪掉：' || case when n = 1 and m = 0 then '正常' else '失敗' end || chr(10);
    raise exception 'undo';
  exception when others then
    if sqlerrm <> 'undo' then r := r || '測試中斷：' || sqlerrm || chr(10); end if;
  end;
  execute 'reset role';
  perform set_config('own.check', rtrim(r, chr(10)), true);
end $$;
select (select count(*) from public.trips) as 行程,
  (select count(*) from public.trips where owner_email is not null) as 朋友的行程,
  (select count(*) from public.spots) as 景點,
  unnest(string_to_array(current_setting('own.check'), chr(10))) as 測試結果;
```

### 4.3 修改之二：複製（第 2 階段）

```sql
begin;

-- 複製站長的行程。p_emails 是收的人；朋友只能填自己。
-- copy_batch 只有站長給的才有值：用來分辨「站長給的」和「朋友自己複製的」，後者站長不會知道(2.7)。
-- p_spot_ids 有值時只給這些景點，不帶天數。全部成功或全部不動。
create or replace function public.copy_trip(
  p_source     uuid,
  p_emails     text[],
  p_add_to_existing boolean default false,
  p_only_must  boolean default false,
  p_days       boolean default true,
  p_routes     boolean default true,
  p_notes      boolean default true,
  p_mark_picks boolean default true,
  p_spot_ids   uuid[] default null
)
returns table (email text, trip_id uuid, is_new boolean, spot_count integer, day_count integer, batch uuid)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
#variable_conflict use_column
declare
  v_me     text := lower(auth.jwt() ->> 'email');
  v_uid    uuid := auth.uid();
  v_admin  boolean := coalesce(public.is_admin(), false);
  v_batch  uuid := case when public.is_admin() then gen_random_uuid() end;
  v_src    trips%rowtype;
  v_email  text;
  v_target uuid;
  v_new    boolean;
  v_pick   uuid[];
  v_ids    uuid[];
  v_map    jsonb;
  v_days   jsonb;
  v_must   uuid[];
  v_to     uuid;
begin
  if v_uid is null or v_me is null then
    raise exception '請先登入';
  end if;
  if coalesce(array_length(p_emails, 1), 0) not between 1 and 20 then
    raise exception '請選 1 到 20 位朋友';
  end if;
  select * into v_src from trips where id = p_source and owner_email is null;
  if not found then
    raise exception '找不到要複製的行程';
  end if;
  if not v_admin and (
    not coalesce(public.is_friend(), false)
    or exists (select 1 from unnest(p_emails) e where lower(trim(e)) is distinct from v_me)
  ) then
    raise exception '只能複製給自己';
  end if;

  -- 站長的必去
  select coalesce(array_agg(m.spot_id), '{}') into v_must
  from spot_marks m join auth.users u on u.id = m.user_id
  where v_admin and m.user_id = v_uid and m.is_must;

  -- 要給哪些景點；不公開的一律不給
  select coalesce(array_agg(s.id), '{}') into v_pick
  from spots s
  where s.trip_id = p_source
    and not s.is_private
    and case
      when p_spot_ids is not null then s.id = any (p_spot_ids)
      when p_only_must then
        s.id = any (v_must)
        or (p_days and exists (
          select 1 from day_spots x join trip_days d on d.id = x.day_id
          where x.spot_id = s.id and d.trip_id = p_source))
      else true
    end;

  if p_spot_ids is not null and cardinality(v_pick) = 0 then
    raise exception '選到的景點都不公開，不能給';
  end if;

  for v_email in select distinct lower(trim(e)) from unnest(p_emails) e loop
    if not exists (select 1 from allowed_users a where lower(a.email) = v_email) then
      raise exception '% 不在朋友名單裡', v_email;
    end if;
    if v_admin and v_email = v_me then
      raise exception '不能給自己';
    end if;
    select u.id into v_to from auth.users u where lower(u.email) = v_email limit 1;

    v_target := null;
    if p_add_to_existing then
      select t.id into v_target from trips t
      where t.owner_email = v_email and t.copied_from = p_source and t.copy_batch is not null
      order by t.copied_at desc limit 1;
    end if;
    v_new := v_target is null;

    if v_new then
      v_target := gen_random_uuid();
      insert into trips
      select (jsonb_populate_record(null::trips, to_jsonb(v_src) || jsonb_build_object(
        'id', v_target, 'owner_email', v_email, 'share_with_host', false,
        'is_default', false, 'note', null,
        'sort_order', (select coalesce(max(t.sort_order), 0) + 1 from trips t
                       where t.owner_email = v_email and t.country_id = v_src.country_id),
        'copied_from', p_source, 'copy_batch', v_batch, 'copied_at', now(), 'created_at', now()))).*;
      v_ids := v_pick;
    else
      -- 補上新的：同一個來源或同一個地點已經有了就跳過
      select coalesce(array_agg(s.id), '{}') into v_ids
      from spots s
      where s.id = any (v_pick) and not exists (
        select 1 from spots h
        where h.trip_id = v_target
          and (h.copied_from = s.id or (h.place_id is not null and h.place_id = s.place_id)));
      update trips set copied_at = now() where id = v_target;
    end if;

    select coalesce(jsonb_object_agg(i::text, gen_random_uuid()), '{}') into v_map from unnest(v_ids) i;

    insert into spots
    select (jsonb_populate_record(null::spots, to_jsonb(s) || jsonb_build_object(
      'id', v_map ->> s.id::text, 'trip_id', v_target, 'status', 'want', 'rating', null,
      'host_pick', p_mark_picks and s.id = any (v_must),
      'copied_from', s.id, 'copy_batch', v_batch, 'copied_at', now()))).*
    from spots s where s.id = any (v_ids);

    -- 他原本在站長行程上標的必去，帶到自己這一份
    if v_to is not null then
      insert into spot_marks (user_id, spot_id, user_email, is_must)
      select v_to, (v_map ->> m.spot_id::text)::uuid, v_email, true
      from spot_marks m
      where m.user_id = v_to and m.is_must and m.spot_id = any (v_ids);
    end if;

    v_days := '{}';
    if v_new then
      if p_days and p_spot_ids is null then
        select coalesce(jsonb_object_agg(d.id::text, gen_random_uuid()), '{}') into v_days
        from trip_days d where d.trip_id = p_source;
        insert into trip_days
        select (jsonb_populate_record(null::trip_days, to_jsonb(d) || jsonb_build_object(
          'id', v_days ->> d.id::text, 'trip_id', v_target))).*
        from trip_days d where d.trip_id = p_source;
        insert into day_spots
        select (jsonb_populate_record(null::day_spots, to_jsonb(x) || jsonb_build_object(
          'id', gen_random_uuid(), 'day_id', v_days ->> x.day_id::text,
          'spot_id', v_map ->> x.spot_id::text, 'is_done', false,
          'order_index', row_number() over (partition by x.day_id order by x.order_index, x.id) - 1))).*
        from day_spots x
        where v_days ? x.day_id::text
          and (x.zone_id is not null or v_map ? x.spot_id::text);
      end if;
      if p_notes and p_spot_ids is null then
        insert into trip_notes
        select (jsonb_populate_record(null::trip_notes, to_jsonb(n) || jsonb_build_object(
          'id', gen_random_uuid(), 'trip_id', v_target, 'files', '[]'::jsonb, 'is_private', true))).*
        from trip_notes n where n.trip_id = p_source and not n.is_private;
      end if;
      insert into trip_subway_categories
      select (jsonb_populate_record(null::trip_subway_categories, to_jsonb(c) || jsonb_build_object(
        'id', gen_random_uuid(), 'trip_id', v_target))).*
      from trip_subway_categories c where c.trip_id = p_source;
    end if;

    if p_routes then
      insert into spot_transport_routes
      select (jsonb_populate_record(null::spot_transport_routes, to_jsonb(r) || jsonb_build_object(
        'id', gen_random_uuid(),
        'origin_spot_id', v_map ->> r.origin_spot_id::text,
        'destination_spot_id', v_map ->> r.destination_spot_id::text))).*
      from spot_transport_routes r
      where v_map ? r.origin_spot_id::text and v_map ? r.destination_spot_id::text;
    end if;

    email := v_email; trip_id := v_target; is_new := v_new;
    spot_count := coalesce(array_length(v_ids, 1), 0);
    day_count := (select count(*) from jsonb_object_keys(v_days));
    batch := v_batch;
    return next;
  end loop;
end;
$$;

-- 站長看不到朋友的行程，只問得到「這趟給過誰」
create or replace function public.copy_trip_receivers(p_source uuid)
returns table (email text, last_copied_at timestamptz)
language sql stable security definer set search_path = public, pg_temp
as $$
  select t.owner_email, max(t.copied_at)
  from trips t
  where public.is_admin() and t.copied_from = p_source and t.owner_email is not null and t.copy_batch is not null
  group by t.owner_email;
$$;

-- 收回剛才那一次；超過 10 分鐘就不能收，避免刪掉朋友已經改過的東西。
-- 行程看建立時間：補上景點會更新 copied_at，用它判斷會收走早就給過的行程
create or replace function public.undo_copy_trip(p_batch uuid)
returns integer
language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_count integer; v_more integer;
begin
  if public.is_admin() is not true then
    raise exception '只有站長能收回';
  end if;
  delete from trips
  where copy_batch = p_batch and owner_email is not null and created_at > now() - interval '10 minutes';
  get diagnostics v_count = row_count;
  delete from day_spots where spot_id in (
    select s.id from spots s join trips t on t.id = s.trip_id
    where s.copy_batch = p_batch and t.owner_email is not null
      and s.copied_at > now() - interval '10 minutes');
  delete from spots s using trips t
  where t.id = s.trip_id and s.copy_batch = p_batch and t.owner_email is not null
    and s.copied_at > now() - interval '10 minutes';
  get diagnostics v_more = row_count;
  if v_count + v_more = 0 then
    raise exception '收不回了：已經超過 10 分鐘，或他自己刪掉了';
  end if;
  return v_count + v_more;
end;
$$;

revoke all on function public.copy_trip(uuid, text[], boolean, boolean, boolean, boolean, boolean, boolean, uuid[]) from public, anon;
revoke all on function public.copy_trip_receivers(uuid) from public, anon;
revoke all on function public.undo_copy_trip(uuid) from public, anon;
grant execute on function public.copy_trip(uuid, text[], boolean, boolean, boolean, boolean, boolean, boolean, uuid[]) to authenticated;
grant execute on function public.copy_trip_receivers(uuid) to authenticated;
grant execute on function public.undo_copy_trip(uuid) to authenticated;

commit;
```

執行後再跑這段權限測試。會借用一位已註冊的帳號和假帳號實際試一遍，再全部撤回，每一行都要是「正常」（2026-12-25 補）：

```sql
do $$
declare
  u record; v_admin text; v_a text; v_b text; v_c text; v_uid uuid; v_mail text; v_bmail text := 'test-b@example.test';
  v_src uuid; v_day uuid; v_s1 uuid; v_s2 uuid; v_room uuid; v_new uuid; v_type uuid;
  v_ta uuid; v_tb uuid; v_b1 uuid; v_b2 uuid; v_x uuid; v_pub integer; v_must integer; v_fix integer;
  n integer; m integer; k integer; b boolean; r text := ''; v_t timestamptz; v_ms numeric;
  v_sig text; v_plan text; v_before text; v_after text;
begin
  for u in select id, email from auth.users loop
    v_admin := json_build_object('sub', u.id, 'email', u.email, 'role', 'authenticated')::text;
    perform set_config('request.jwt.claims', v_admin, true);
    exit when public.is_admin();
  end loop;
  if public.is_admin() is not true then raise exception '找不到站長的帳號'; end if;
  select id, lower(email) into v_uid, v_mail from auth.users where id <> u.id and email is not null limit 1;
  if v_uid is null then raise exception '要先有一位朋友登入過，才能測'; end if;
  v_a := json_build_object('sub', v_uid, 'email', v_mail, 'role', 'authenticated')::text;
  v_b := json_build_object('sub', gen_random_uuid(), 'email', v_bmail, 'role', 'authenticated')::text;
  v_c := json_build_object('sub', gen_random_uuid(), 'email', 'nobody@example.test', 'role', 'authenticated')::text;
  v_before := concat_ws('/', (select count(*) from trips), (select count(*) from spots), (select count(*) from trip_days),
    (select count(*) from day_spots), (select count(*) from spot_marks), (select count(*) from allowed_users));

  begin
    -- 準備：景點最多的那趟，加上住宿、不公開的交通與注意事項、必去、去過
    insert into allowed_users (email) values (v_bmail);
    if not exists (select 1 from allowed_users where lower(email) = v_mail) then
      insert into allowed_users (email) values (v_mail);
    end if;
    select s.trip_id into v_src from spots s join trips t on t.id = s.trip_id
      where t.owner_email is null and not s.is_private group by s.trip_id order by count(*) desc limit 1;
    select id into v_type from spot_types where is_lodging limit 1;
    select id into v_s1 from spots where trip_id = v_src and not is_private
      and spot_type_id is distinct from v_type order by id limit 1;
    select id into v_s2 from spots where trip_id = v_src and not is_private
      and spot_type_id is distinct from v_type and id <> v_s1 order by id limit 1;
    insert into spots (trip_id, name, address, lat, lng, status, spot_type_id, is_private)
      values (v_src, '測試住宿', '測試', 35.7, 139.7, 'want', v_type, true) returning id into v_room;
    insert into trip_days (trip_id, day_number) values (v_src, 98) returning id into v_day;
    insert into day_spots (day_id, spot_id, order_index, is_done) values (v_day, v_room, 0, false), (v_day, v_s2, 1, true);
    insert into spot_transport_routes (origin_spot_id, destination_spot_id, mode) values (v_s1, v_room, '步行'), (v_s1, v_s2, '步行');
    insert into trip_notes (trip_id, title, is_private, sort_order, files) values
      (v_src, '測試不公開', true, 98, '[]'), (v_src, '測試公開', false, 99, '[{"path":"x","name":"x.pdf","type":"application/pdf","size":1}]');
    update spots set status = 'visited', rating = 'recommend' where id = v_s1;
    insert into spot_marks (user_id, spot_id, user_email, is_must) values (u.id, v_s1, lower(u.email), true)
      on conflict (user_id, spot_id) do update set is_must = true;
    insert into spot_marks (user_id, spot_id, user_email, is_must) values (v_uid, v_s2, v_mail, true)
      on conflict (user_id, spot_id) do update set is_must = true;
    select count(*) into v_pub from spots where trip_id = v_src and not is_private;
    select count(*) into v_must from spots s join spot_marks mk on mk.spot_id = s.id
      where s.trip_id = v_src and not s.is_private and mk.user_id = u.id and mk.is_must;
    select count(*) into v_fix from spots s where s.trip_id = v_src and not s.is_private and (
      exists (select 1 from spot_marks mk where mk.spot_id = s.id and mk.user_id = u.id and mk.is_must)
      or exists (select 1 from day_spots x join trip_days d on d.id = x.day_id where x.spot_id = s.id and d.trip_id = v_src));
    v_sig := md5(concat(
      (select string_agg(to_jsonb(s)::text, '' order by s.id) from spots s where s.trip_id = v_src),
      (select string_agg(to_jsonb(d)::text, '' order by d.id) from trip_days d where d.trip_id = v_src),
      (select string_agg(to_jsonb(x)::text, '' order by x.id) from day_spots x join trip_days d on d.id = x.day_id where d.trip_id = v_src),
      (select string_agg(to_jsonb(o)::text, '' order by o.id) from trip_notes o where o.trip_id = v_src)));
    select string_agg(concat_ws(':', d.day_number, coalesce(x.zone_id::text, s.name), x.arrival_time, x.stay_minutes), ',' order by d.day_number, x.order_index, x.id)
      into v_plan from day_spots x join trip_days d on d.id = x.day_id left join spots s on s.id = x.spot_id
      where d.trip_id = v_src and (x.zone_id is not null or not s.is_private);

    -- 站長給兩位朋友
    perform set_config('request.jwt.claims', v_admin, true);
    execute 'set local role authenticated';
    v_t := clock_timestamp();
    select count(*), min(c.spot_count), max(c.spot_count), bool_and(c.is_new), (array_agg(c.batch))[1]
      into n, m, k, b, v_b1 from public.copy_trip(v_src, array[upper(v_mail), v_bmail]) c;
    v_ms := round(extract(epoch from clock_timestamp() - v_t) * 1000);
    r := r || '給兩位朋友，景點數正確：' || case when n = 2 and m = v_pub and k = v_pub and b then '正常' else '失敗' end || chr(10);
    r := r || '朋友收到後，站長看得到「給過誰」：' || case when (select count(*) from public.copy_trip_receivers(v_src)) = 2 then '正常' else '失敗' end || chr(10);
    n := (select count(*) from trips where copy_batch = v_b1) + (select count(*) from spots where copy_batch = v_b1);
    r := r || '站長看不到朋友那一份的內容：' || case when n = 0 then '正常' else '失敗' end || chr(10);

    execute 'reset role';
    select id into v_ta from trips where copy_batch = v_b1 and owner_email = v_mail;
    select id into v_tb from trips where copy_batch = v_b1 and owner_email = v_bmail;
    n := (select count(*) from spots c join spots o on o.id = c.copied_from where c.trip_id = v_ta and o.is_private)
       + (select count(*) from trip_schedule where trip_id in (v_ta, v_tb))
       + (select count(*) from trip_notes where trip_id = v_ta and (title = '測試不公開' or files <> '[]'::jsonb or not is_private))
       + (select count(*) from spots where trip_id = v_ta and (status is distinct from 'want' or rating is not null))
       + (select count(*) from day_spots x join trip_days d on d.id = x.day_id where d.trip_id = v_ta and x.is_done);
    r := r || '沒有給出住宿、出發日、不公開的注意事項、附件、去過與評價：' || case when n = 0 then '正常' else '失敗' end || chr(10);
    r := r || '公開的注意事項有給：' || case when (select count(*) from trip_notes where trip_id = v_ta)
      = (select count(*) from trip_notes where trip_id = v_src and not is_private) then '正常' else '失敗' end || chr(10);
    r := r || '天數和安排的順序、時間一樣：' || case when v_plan is not distinct from (
        select string_agg(concat_ws(':', d.day_number, coalesce(x.zone_id::text, s.name), x.arrival_time, x.stay_minutes), ',' order by d.day_number, x.order_index, x.id)
        from day_spots x join trip_days d on d.id = x.day_id left join spots s on s.id = x.spot_id where d.trip_id = v_ta)
      and (select count(*) from trip_days where trip_id = v_ta) = (select count(*) from trip_days where trip_id = v_src)
      then '正常' else '失敗' end || chr(10);
    n := (select count(*) from spot_transport_routes q join spots s on s.id = q.origin_spot_id where s.trip_id = v_ta);
    m := (select count(*) from spot_transport_routes q join spots s on s.id = q.origin_spot_id join spots e on e.id = q.destination_spot_id
          where s.trip_id = v_src and e.trip_id = v_src and not s.is_private and not e.is_private);
    r := r || '交通方式有給，和住宿有關的沒給：' || case when n = m and n > 0 then '正常' else '失敗' end || chr(10);
    r := r || '站長的必去變成站長推薦：' || case when (select count(*) from spots where trip_id = v_ta and host_pick) = v_must
      and (select host_pick from spots where trip_id = v_ta and copied_from = v_s1) then '正常' else '失敗' end || chr(10);
    r := r || '朋友原本標的必去帶過去：' || case when exists (select 1 from spot_marks mk join spots c on c.id = mk.spot_id
      where c.trip_id = v_ta and c.copied_from = v_s2 and mk.user_id = v_uid and mk.is_must) then '正常' else '失敗' end || chr(10);

    -- 朋友拿到之後
    perform set_config('request.jwt.claims', v_a, true);
    execute 'set local role authenticated';
    update trips set name = name where id = v_ta;
    get diagnostics n = row_count;
    update spots set note = '朋友改的' where trip_id = v_ta and copied_from = v_s2;
    get diagnostics m = row_count;
    k := (select count(*) from trips where id = v_tb) + (select count(*) from spots where trip_id = v_tb);
    r := r || '朋友能改自己的，看不到另一位朋友的：' || case when n = 1 and m = 1 and k = 0 then '正常' else '失敗' end || chr(10);
    execute 'reset role';
    r := r || '站長的原行程完全沒變：' || case when v_sig = md5(concat(
      (select string_agg(to_jsonb(s)::text, '' order by s.id) from spots s where s.trip_id = v_src),
      (select string_agg(to_jsonb(d)::text, '' order by d.id) from trip_days d where d.trip_id = v_src),
      (select string_agg(to_jsonb(x)::text, '' order by x.id) from day_spots x join trip_days d on d.id = x.day_id where d.trip_id = v_src),
      (select string_agg(to_jsonb(o)::text, '' order by o.id) from trip_notes o where o.trip_id = v_src)))
      then '正常' else '失敗' end || chr(10);

    -- 一小時後站長加了一家店，補上給朋友
    update trips set created_at = now() - interval '1 hour', copied_at = now() - interval '1 hour' where id = v_ta;
    update spots set copied_at = now() - interval '1 hour' where trip_id = v_ta;
    insert into spots (trip_id, name, address, lat, lng, status) values (v_src, '測試新店', '測試', 35.7, 139.7, 'want') returning id into v_new;
    perform set_config('request.jwt.claims', v_admin, true);
    execute 'set local role authenticated';
    select count(*), min(c.spot_count), max(c.day_count), bool_or(c.is_new), (array_agg(c.trip_id))[1], (array_agg(c.batch))[1]
      into n, m, k, b, v_x, v_b2 from public.copy_trip(v_src, array[v_mail], true) c;
    r := r || '補上只多一家，加在原本那一份：' || case when n = 1 and m = 1 and k = 0 and not b and v_x = v_ta then '正常' else '失敗' end || chr(10);

    -- 收回
    n := public.undo_copy_trip(v_b1);
    execute 'reset role';
    r := r || '收回只收得到 10 分鐘內的，補過景點的舊行程還在：' || case
      when not exists (select 1 from trips where id = v_tb) and exists (select 1 from trips where id = v_ta)
       and (select count(*) from spots where trip_id = v_ta) = v_pub + 1 then '正常' else '失敗' end || chr(10);
    execute 'set local role authenticated';
    n := public.undo_copy_trip(v_b2);
    execute 'reset role';
    r := r || '收回補上的那一家：' || case when n = 1 and (select count(*) from spots where trip_id = v_ta) = v_pub then '正常' else '失敗' end || chr(10);
    execute 'set local role authenticated';
    begin
      perform public.undo_copy_trip(v_b1);
      r := r || '擋下超過 10 分鐘的收回：失敗' || chr(10);
    exception when others then r := r || '擋下超過 10 分鐘的收回：' || case when sqlerrm like '%收不回%' then '正常' else '失敗 ' || sqlerrm end || chr(10);
    end;

    -- 只給必去、只給幾個
    select c.spot_count, c.day_count into n, k from public.copy_trip(v_src, array[v_bmail], false, true, false) c;
    select c.spot_count into m from public.copy_trip(v_src, array[v_bmail], false, true, true) c;
    r := r || '只給必去；一起給天數時含固定的點：' || case when n = v_must and k = 0 and m = v_fix then '正常' else '失敗' end || chr(10);
    select c.spot_count, c.day_count, c.trip_id into n, k, v_x
      from public.copy_trip(v_src, array[v_bmail], false, p_spot_ids => array[v_s1, v_room]) c;
    execute 'reset role';
    m := (select count(*) from trip_days where trip_id = v_x) + (select count(*) from trip_notes where trip_id = v_x);
    r := r || '只給選到的景點，不公開的略過：' || case when n = 1 and k = 0 and m = 0 then '正常' else '失敗' end || chr(10);
    execute 'set local role authenticated';
    begin
      perform public.copy_trip(v_src, array[v_bmail], p_spot_ids => array[v_room]);
      r := r || '擋下只選不公開的景點：失敗' || chr(10);
    exception when others then r := r || '擋下只選不公開的景點：' || case when sqlerrm like '%都不公開%' then '正常' else '失敗 ' || sqlerrm end || chr(10);
    end;
    begin
      perform public.copy_trip(v_src, array['nobody@example.test']);
      r := r || '擋下給名單外的人：失敗' || chr(10);
    exception when others then r := r || '擋下給名單外的人：' || case when sqlerrm like '%不在朋友名單%' then '正常' else '失敗 ' || sqlerrm end || chr(10);
    end;
    begin
      perform public.copy_trip(v_ta, array[v_bmail]);
      r := r || '擋下複製朋友的行程：失敗' || chr(10);
    exception when others then r := r || '擋下複製朋友的行程：' || case when sqlerrm like '%找不到%' then '正常' else '失敗 ' || sqlerrm end || chr(10);
    end;

    -- 朋友自己複製，站長不會知道
    execute 'reset role';
    delete from trips where id = v_ta;
    perform set_config('request.jwt.claims', v_a, true);
    execute 'set local role authenticated';
    select c.spot_count, c.trip_id, c.batch into n, v_x, v_b2 from public.copy_trip(v_src, array[v_mail]) c;
    r := r || '朋友能複製成自己的，不標站長推薦：' || case when n = v_pub + 1 and v_b2 is null
      and (select count(*) from spots where trip_id = v_x) = n
      and (select count(*) from spots where trip_id = v_x and host_pick) = 0 then '正常' else '失敗' end || chr(10);
    r := r || '朋友查不到給過誰：' || case when (select count(*) from public.copy_trip_receivers(v_src)) = 0 then '正常' else '失敗' end || chr(10);
    begin
      perform public.copy_trip(v_src, array[v_bmail]);
      r := r || '擋下朋友給別人：失敗' || chr(10);
    exception when others then r := r || '擋下朋友給別人：' || case when sqlerrm like '%只能複製給自己%' then '正常' else '失敗 ' || sqlerrm end || chr(10);
    end;
    begin
      perform public.undo_copy_trip(v_b1);
      r := r || '擋下朋友收回：失敗' || chr(10);
    exception when others then r := r || '擋下朋友收回：' || case when sqlerrm like '%只有站長%' then '正常' else '失敗 ' || sqlerrm end || chr(10);
    end;
    perform set_config('request.jwt.claims', v_admin, true);
    r := r || '站長不會知道朋友自己複製過：' || case when not exists
      (select 1 from public.copy_trip_receivers(v_src) c where c.email = v_mail) then '正常' else '失敗' end || chr(10);

    -- 協作者但不在朋友名單上、沒登入
    execute 'reset role';
    insert into trip_collaborators (trip_id, user_email, can_edit_itinerary) values (v_src, 'nobody@example.test', true);
    perform set_config('request.jwt.claims', v_c, true);
    execute 'set local role authenticated';
    begin
      perform public.copy_trip(v_src, array['nobody@example.test']);
      r := r || '擋下不在名單上的協作者：失敗' || chr(10);
    exception when others then r := r || '擋下不在名單上的協作者：' || case when sqlerrm like '%只能複製給自己%' then '正常' else '失敗 ' || sqlerrm end || chr(10);
    end;
    perform set_config('request.jwt.claims', '{"role":"anon"}', true);
    execute 'set local role anon';
    k := 0;
    begin perform public.copy_trip(v_src, array[v_bmail]); exception when insufficient_privilege then k := k + 1; end;
    begin perform public.copy_trip_receivers(v_src); exception when insufficient_privilege then k := k + 1; end;
    begin perform public.undo_copy_trip(v_b1); exception when insufficient_privilege then k := k + 1; end;
    r := r || '沒登入三個功能都不能用：' || case when k = 3 then '正常' else '失敗' end || chr(10);
    raise exception 'undo';
  exception when others then
    if sqlerrm <> 'undo' then r := r || '測試中斷：' || sqlerrm || chr(10); end if;
  end;
  execute 'reset role';
  v_after := concat_ws('/', (select count(*) from trips), (select count(*) from spots), (select count(*) from trip_days),
    (select count(*) from day_spots), (select count(*) from spot_marks), (select count(*) from allowed_users));
  r := r || '測試資料全部撤回：' || case when v_before = v_after then '正常' else '失敗' end || chr(10);
  r := r || '（參考）給兩位朋友，每份 ' || coalesce(v_pub, 0) || ' 個景點，共花 ' || coalesce(v_ms, 0) || ' 毫秒';
  perform set_config('copy.check', r, true);
end $$;
select unnest(string_to_array(current_setting('copy.check'), chr(10))) as 測試結果;
```

### 4.4 回復

**會刪掉所有朋友的行程**，執行前要先問我。

```sql
begin;
-- 朋友的行程要先刪掉，否則拿掉主人欄位後會變成所有人都看得到
delete from public.trips where owner_email is not null;
drop function if exists public.copy_trip(uuid, text[], boolean, boolean, boolean, boolean, boolean, boolean, uuid[]);
drop function if exists public.copy_trip_receivers(uuid);
drop function if exists public.undo_copy_trip(uuid);
drop policy if exists "trips_hide_owned_anon" on public.trips;
drop policy if exists "trips_hide_owned" on public.trips;
drop policy if exists "trips_owner_insert" on public.trips;
drop policy if exists "trips_owner_update" on public.trips;
drop policy if exists "trips_owner_delete" on public.trips;
drop policy if exists "trips_owned_insert_guard" on public.trips;
drop policy if exists "trips_owned_update_guard" on public.trips;
drop policy if exists "trips_owned_delete_guard" on public.trips;
drop policy if exists "trip_days_follow_trip" on public.trip_days;
drop policy if exists "spots_follow_trip" on public.spots;
drop policy if exists "day_spots_follow_day" on public.day_spots;
drop policy if exists "trip_subway_follow_trip" on public.trip_subway_categories;
drop policy if exists "trip_notes_follow_trip" on public.trip_notes;
drop policy if exists "trip_notes_owned_private_insert" on public.trip_notes;
drop policy if exists "trip_notes_owned_private_update" on public.trip_notes;
drop policy if exists "spot_marks_follow_spot" on public.spot_marks;
drop policy if exists "trip_schedule_owner_write" on public.trip_schedule;
drop policy if exists "trip_schedule_owned_guard" on public.trip_schedule;
drop trigger if exists trips_guard on public.trips;
drop trigger if exists spots_owner_guard on public.spots;
drop function if exists public.trips_guard();
drop function if exists public.spots_owner_guard();
-- 這裡貼回 SECURITY_AUDIT.md「朋友自己的行程」存的 can_edit_trip、can_mark_spot、can_edit_trip_file 原始定義
-- (is_friend 的修正不用退回)
alter table public.spots drop column host_pick, drop column copied_from, drop column copy_batch, drop column copied_at;
alter table public.trips drop column owner_email, drop column share_with_host, drop column copied_from, drop column copy_batch, drop column copied_at;
commit;
```

### 4.5 移除某位朋友的資料

把人移出 `allowed_users` 後，他仍看得到自己的行程，但不能改。要連資料一起刪時由我執行，信箱用小寫：

```sql
delete from public.trips where owner_email = '朋友的信箱';
```

---

## 5. 會受影響的現有程式

| 檔案 | 要改的事 |
|---|---|
| `types.ts` | `Trip`：`owner_email`、`share_with_host`、`copied_from`、`copied_at`；`Spot`：`host_pick`、`copied_from` |
| `permissions.ts` | `canEditTrip` 改看行程主人；新增 `canOwnTrip`。補測試 |
| `store.ts` | `canEdit`、`applyUrl` 的預設行程、`setTrip` 記住上次開的 |
| `trip-order.ts` | `initialSelection` 只吃站長的行程；`nextSortOrder` 只算同一位主人 |
| `trip-switcher.ts` | 分組；新增行程時朋友要帶 `owner_email`（小寫）；順序與預設排除朋友的 |
| `trip-settings.ts`、`start-date.ts`、`view-plan.ts` | `isAdmin` 改成 `canOwnTrip`；協作者區塊只給站長的行程 |
| `trip-delete.ts` | 見下 |
| `spot-move.ts`、`more.ts` 的 `moveChoices` | 只列同一位主人的行程 |
| `spot-form.ts` | 所屬行程只列同一位主人的；重複提醒；自己的行程不顯示照片上傳 |
| `legs.ts` | 自己的行程不顯示照片上傳 |
| `notes.ts` | 自己的行程固定 `is_private = true`，不顯示公開選項 |
| `spot-detail.ts`、`view-spots.ts`、`view-zone.ts` | 「站長推薦」標示；住宿的說明文字 |
| `items.ts`、`item-form.ts` | 行程選單只列站長的；朋友的行程只顯示國家收藏 |
| `ai.ts`、`view-more.ts` | AI 只在站長自己的行程 |
| `manage.ts` | 刪國家失敗時說明「可能有朋友的行程在用這個國家」 |
| `marks.ts` | 站長的「誰也想去」只算站長的行程 |
| `JapanCollection.astro`、`TripPlanner.astro`、`import.astro` | 查 `trips` 時加 `owner_email is null`；`import.astro` 比對重複也只看站長的景點 |

**刪除行程**：`trip-delete.ts` 現在先刪行程再刪景點。朋友的行程由資料庫連景點一起刪，之後再呼叫 `deleteSpots` 會因為 0 筆而顯示失敗。朋友的行程選「一起刪除」時，刪完行程就只更新畫面。`!choices.length` 擋掉最後一趟的規則只留給站長。

**快取**：朋友自己的行程可以存，旅行時沒網路才看得到；不公開景點、出發日、注意事項照現有規則不存。站長看到的分享行程不存。更新快取版本。

---

## 6. 分階段指令

每階段都遵守 `CLAUDE.md`：先計畫、我確認後動工、同一輪 commit 與 push、文件同步、等 Vercel Ready 再測。不安裝套件。單檔不超過 600 行。

### 第 1 階段：朋友自己的行程

【目標】朋友可以開自己的行程並自己安排，別人看不到。
【範圍】4.1、4.2 的 SQL；第 5 章的檔案；新檔 `own-trip.ts`；三份專案文件。
【限制】SQL 由我在 Supabase 執行，你不執行。站長、協作者、訪客看到的內容不能有任何改變。
【步驟】
1. 確認 `ZONE_SPEC.md` 三階段已完成，`zone-prototype/` 在 `.gitignore`。沒有就停下來告訴我。commit `FRIEND_TRIP_SPEC.md`。
2. 給我 4.1，等我貼結果，逐項核對後說明有沒有差異。
3. **先改程式並上線**：`permissions.ts` 與所有 `isAdmin`、`canEditTrip` 的呼叫端，欄位不存在時當成站長的行程，行為要和現在相同。補測試。
4. 給我 4.2，等我回覆已執行，跑確認查詢。
5. 行程切換分組、開一趟我的行程、頂端標示、先開哪一趟。
6. 自己行程的設定、出發日、注意事項、刪除、分享開關。
7. 站長看分享的行程（唯讀）。
【驗收標準】第 7 章 A 組。
【明確排除】複製、朋友行程的協作者、照片上傳。

### 第 2 階段：複製給朋友

【目標】站長一次把行程和想去的地方給一位或多位朋友，朋友也能自己拿。
【範圍】4.3 的 SQL；新檔 `give.ts`；`trip-switcher.ts`、`view-plan.ts`、`view-more.ts`、`spot-bulk.ts`、`data-more.ts`；三份專案文件。
【限制】複製只能呼叫 `copy_trip`，不可在瀏覽器逐筆新增。畫面上的數量要和資料庫回傳的一致。
【步驟】
1. 給我 4.3，等我回覆已執行。
2. 給朋友的面板：朋友清單、搜尋、內容、預覽、完成畫面、收回。
3. 給過的人：補上或另給一份。
4. 選取多個的「給朋友」。
5. 朋友端「複製成我的行程」與復原。
6. 「站長給的」與「站長推薦」標示。
7. 更新 `SECURITY_AUDIT.md`，寫明三個函式各自誰能用。
【驗收標準】第 7 章 B 組。
【明確排除】自動同步、寄信通知、朋友互相給行程。

---

## 7. 驗收清單

手機為主，電腦看一次。需要一個朋友帳號，能有兩個更好。

**A 朋友自己的行程**（2026-12-25 使用者驗收通過）
- [x] 沒登入時，行程、景點數和之前一樣
- [x] 協作者照舊能改站長的行程，不能改名稱和出發日
- [x] 朋友開一趟自己的，排兩天商圈，重新整理後還在
- [x] 換我的帳號，清單裡沒有那一趟；把朋友那一頁的網址貼過來也打不開
- [x] 朋友加一間住宿、設出發日，再打開「讓站長也看得到」
- [x] 我看得到那一趟，不能改，看不到住宿和日期；朋友關掉後我就看不到
- [x] 朋友刪掉自己的行程，我的「沒有歸屬的景點」數量不變
- [x] 朋友登出再登入，會回到上次開的那一趟

**B 複製給朋友**
- [x] 把東京行給朋友，完成畫面的景點數和天數正確
- [x] 朋友打開 `/trip` 直接看到那一份，天數和商圈一樣，沒有住宿
- [x] 我標的必去在他那邊寫「站長推薦」，星星仍由他自己決定
- [x] 朋友改了第 1 天，我的行程沒變；我改了我的，他的也沒變
- [x] 我新增一家店再給一次，選「補上」，他只多一家，排好的天數沒動
- [x] 選兩個景點給朋友，只多這兩個
- [x] 給完馬上收回，朋友那邊消失
- [x] 朋友按「複製成我的行程」，再按復原
- [x] 訪客看不到「複製給朋友」和「複製成我的行程」
