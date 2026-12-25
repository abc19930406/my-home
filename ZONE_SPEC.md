# 商圈與個人必去規格

日期：2026-12-25　對照程式碼：`ae9af03`　對應原型：`zone-prototype/index.html`

站長看第 1 章就夠。Claude Code 執行時要讀完整份。畫面以原型為準，權限與資料以這份文件為準，兩者衝突時先停下來問。原型是示範用，資料在記憶體、地圖是畫的，不要整份複製程式碼。

---

## 1. 給站長看的重點

### 1.1 會多出什麼

- **商圈**：一個中心點加一個範圍。景點落在範圍裡就自動歸進那一區。你確認過的 14 區會直接建好。
- **一天可以混排**：整塊商圈（到了再挑），和固定時間的點（照現在的方式設幾點）。
- **必去**：每個帳號各自一份，在商圈裡永遠排最前面。
- **我在這裡**：到現場按一下，必去和其他各自依距離排，再選吃飯、咖啡甜點、逛街。

### 1.2 哪些是共用的，哪些是個人的

| 內容 | 誰共用 | 誰看得到 |
|---|---|---|
| 商圈、行程安排、景點 | 所有人看同一份 | 所有人（住宿除外） |
| 必去 | 每個帳號各自一份 | 自己和站長 |
| 去過 | 站長和行程協作者共用；朋友各記各的 | 朋友的只有自己和站長 |
| 想買 | 維持現在的做法 | 自己和站長 |
| 我在這裡 | 只在那支手機上用，不會存 | 沒有人 |

- 站長會看到「小美也想去」，方便排大家都想去的店。朋友之間互相看不到。畫面上要讓朋友知道站長看得到。
- 朋友看得到「站長去過，推薦」，可以當參考。
- 不用另外授權。現在能標想買的人，就能標必去。

### 1.3 這次不做

- 朋友自己排一份天數行程、把行程複製給朋友。寫在 `FRIEND_TRIP_SPEC.md`，等這份三階段都做完再做。原型裡的「複製給朋友」「我的行程」「站長推薦」屬於那一份，這裡不要做。
- 營業時間、想買清單和商圈連動、旅行足跡。原型裡虛線框的藥妝提示只是構想，不要做。
- 背景定位與靠近通知。

### 1.4 執行方式

1. 解壓縮，把 `ZONE_SPEC.md`、`FRIEND_TRIP_SPEC.md` 和 `zone-prototype` 放進 `my-home` 最外層。壓縮檔不要留在裡面。
2. 對 Claude Code 說：`讀 ZONE_SPEC.md，執行第 1 階段，先給我計畫`
3. 驗收完再做下一階段，把數字換掉就好。
4. 只有第 1 階段要你在 Supabase 執行 SQL，共兩次：先查詢，再修改。

---

## 2. 規則

### 2.1 景點屬於哪個商圈

- 不存在景點上，由座標即時計算：離中心不超過 `radius_m` 的商圈之中，取**距離最近**的那一個。都不在範圍內就是「不在商圈裡」。
- 只用目前行程所屬國家的商圈。選單只列出這趟至少有 1 個景點的商圈，站長管理時才列全部。
- 沒有座標的景點不屬於任何商圈。住宿不出現在商圈頁，也不計入數量。
- 寫成純函式 `src/lib/trip/zone.ts`，附測試：範圍邊界、兩區重疊、沒有座標、住宿、不同國家。

### 2.2 現在想做什麼

| 按鈕 | 對應 |
|---|---|
| 吃飯 | 類型「飲食」，但子類型不是甜點、咖啡廳、飲料 |
| 咖啡甜點 | 子類型是甜點、咖啡廳、飲料 |
| 逛街 | 類型「購物」 |
| 景點 | 類型「景點」 |

依名稱對應。站長改了類型名稱時，對不到的只出現在「全部」，不可報錯。某一類是 0 個仍要顯示，才看得出這區缺什麼。

### 2.3 排序

| 狀態 | 必去 | 其他 |
|---|---|---|
| 出發前 | 最上面，依加入順序 | 依加入順序 |
| 我在這裡 | 最上面，近到遠 | 近到遠，先給 6 個，其餘按「再看 N 個」 |

- 必去永遠在前，即使其他店比較近。這是站長決定的。
- 距離一律是直線，用現有的 `formatDistance`，不可寫成步行幾分鐘。
- 去過的移到最下面「這區去過的」，可以按回來。
- 同一家店若也排成固定的點，標出「固定在第 2 天 15:00」。

### 2.4 第 2 階段補充（2026-12-25 站長核准）

1. 沒有景點落在任何商圈的行程維持原樣：不顯示「加商圈」，按鈕仍叫「加入景點」，分組依地區。
2. 旅行當天的卡片先做簡單版：名稱、「看這一區」、「逛完了」（可編輯的人）。「看下一家去哪」與依距離排序在第 3 階段。
3. 商圈頁的「去過」在第 2 階段只顯示，要改請點進景點詳情。直接按「到了」或按回來，和 5.1 一起在第 3 階段做。
4. 調整商圈用整個畫面（上面地圖、下面名稱與範圍），不用原型的彈出面板。
5. 「已排進行程」分兩種：篩選「還沒排」與總覽含已排商圈裡的景點；地圖標不標連鎖店只看單獨排進去的。
6. 住宿與不公開的景點都不出現在商圈頁，也不計入數量，任何身份都一樣。

### 2.5 第 3 階段補充（2026-12-25 站長核准）

1. 朋友的去過從零開始，站長去過的店在朋友那裡是「想去」，旁邊標「站長去過，推薦」。訪客與未受邀的人不變；沒被授權標這一趟的人，和訪客一樣看共用的。
2. 朋友只記「想去／去過」，沒有評價。
3. 站長暫時看不到朋友去過哪些店（資料庫允許，沒有設計畫面）。
4. 商圈頁的「到了」只記那家店去過，站長與行程協作者的時間軸，固定的那一站不會跟著打勾；朋友的會（見第 8 點）。
5. 定位誤差超過 1 公里時不排序，顯示說明。
6. 離商圈邊緣超過 1.5 公里時列出距離，但不排序，也不只給 6 個。
7. 離開商圈頁就關掉「我在這裡」並清掉位置。地圖畫藍點，視野維持整個商圈。
8. 實測後補充：出發日維持只給站長與行程協作者看，所以朋友沒有當天的卡片。改成朋友在單日時間軸，每個固定的點都能按「到了」，不看日期；打勾也改看朋友自己的去過，商圈那一列不打勾（沒有個人紀錄）。
9. 商圈頁不開「我在這裡」也能按「到了」：平常是「必去」「到了」，開著是「帶我去」「到了」，圖示下面都有文字。

---

## 3. 畫面

### 3.1 行程單日

- 商圈和固定的點在同一條時間軸，都能拖曳、記時間、移到別天、移出。商圈用淺底色塊，和單點看得出差別。
- 商圈那一列：名稱、時間、停留、口袋名單數、自己的必去（最多 3 個名稱）、還沒存吃的時候的提示。
- 兩站有一站是商圈時，只顯示中心的直線距離，不提供走法。
- 底部兩個按鈕：「加商圈」「加固定的點」。後者就是現在的加入景點，「從地圖挑」保留。
- 同一天不能重複加同一個商圈，不同天可以。
- 地圖畫出商圈範圍，中心標站序。
- 「順路還可以去」只用固定的點計算，並排除已在當天商圈裡的景點。
- 總覽的摘要與「還沒排進來」要把商圈算進去：已排商圈內的景點視為有安排。
- 整天路線可以包含商圈，用中心座標當地點。

### 3.2 旅行中

- 下一站是商圈時，卡片顯示「現在這一區」，按鈕是「看下一家去哪」和「逛完了」。
- 「看下一家去哪」直接打開商圈頁並啟動我在這裡。
- 「逛完了」寫 `day_spots.is_done`，只有可編輯行程的人看得到這個按鈕。

### 3.3 商圈頁

- 從時間軸、地圖上的商圈、管理清單都能打開。電腦版內容在左、地圖在右。
- 網址加 `zone=<id>`。返回鍵回到原本那一天，不離開頁面。
- 地圖只標這區的景點，自己的必去用星星，不參與合併標記。連鎖店在商圈頁一律標出。
- 還沒挑必去時顯示一句提示；朋友看到的那句要寫明「只有你和站長看得到」。

### 3.4 我在這裡

- 按下才要求定位。拒絕或抓不到時顯示一句說明，維持原本排序。
- 不用持續追蹤。只在這幾個時機重抓：按下時、從背景回到頁面時、標「到了」之後、按重新定位。
- 重抓回來時若手指正在捲動，等停下來再重排。
- 離商圈邊緣超過 1.5 公里：顯示「你離淺草還有 12 公里」，仍列距離但不改變排序。
- 位置只留在記憶體，不寫入資料庫、快取、網址或記錄。
- `map.ts` 的 `locate()` 目前只在地圖上放標記，把取得座標的部分抽出來共用。

### 3.5 景點頁

- 分組多一個「依商圈」並設為預設。沒有任何商圈的行程，預設維持依地區。
- 類型列「全部」後面加「我的必去」。訪客不顯示。
- 每列名稱前顯示自己的星星。詳情有「標成必去」。
- 站長看到別人也標時，顯示「小美、阿哲也想去」。名稱用 `allowed_users.display_name`，沒有就用 Email 的 @ 前面。

### 3.6 管理商圈（站長）

- 更多 → 整個網站共用 → 商圈。新增、改名、移動中心、調範圍、刪除。
- 中心點可以在地圖上點，或選一個存過的景點。範圍用滑桿，300 到 6000 公尺，即時顯示圈到幾個與前幾個名稱。
- 刪除要先確認，說明景點都會留著、已排進行程的那幾天會移出，並寫出是哪幾天。

---

## 4. 資料庫

以下 SQL 在測試用的 PostgreSQL 執行過，測了訪客、站長、兩位朋友、行程協作者、國家收藏協作者、未受邀帳號，也測過冒用身份、收回權限與回復。

### 4.1 先查（只讀）

```sql
select column_name, data_type, is_nullable
from information_schema.columns
where table_schema = 'public' and table_name = 'day_spots'
order by ordinal_position;

select conname, pg_get_constraintdef(oid)
from pg_constraint
where conrelid = 'public.day_spots'::regclass;

select proname, pg_get_function_identity_arguments(oid) as args
from pg_proc
where pronamespace = 'public'::regnamespace
  and proname in ('is_admin', 'is_friend', 'can_edit_trip', 'can_mark_spot');

select id, name from public.countries;
```

預期：`day_spots` 沒有 `zone_id`；三個函式都在、`can_mark_spot` 還沒有；有一個國家叫「日本」。`day_spots` 若有包含 `spot_id` 的唯一限制，先告訴我再繼續。

**2026-12-25 查詢結果**：和預期相同，沒有唯一限制，也沒有觸發器。另外查了權限規則：`day_spots_insert`、`day_spots_update` 要求景點和那一天同一趟，商圈那一列（`spot_id` 是空的）會被擋下。4.2 因此補上「2b」，4.3 補上對應的還原。

### 4.2 修改

```sql
begin;

-- 1. 商圈：每個國家一份，以後同一個國家的行程都能用
create table public.zones (
  id         uuid primary key default gen_random_uuid(),
  country_id uuid not null references public.countries(id) on delete cascade,
  name       text not null check (length(trim(name)) between 1 and 40),
  lat        double precision not null check (lat between -90 and 90),
  lng        double precision not null check (lng between -180 and 180),
  radius_m   integer not null check (radius_m between 100 and 10000),
  created_at timestamptz not null default now(),
  unique (country_id, name)
);
alter table public.zones enable row level security;
create policy "zones_select" on public.zones
  for select to anon, authenticated using (true);
create policy "zones_insert" on public.zones
  for insert to authenticated with check (public.is_admin());
create policy "zones_update" on public.zones
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "zones_delete" on public.zones
  for delete to authenticated using (public.is_admin());
-- 新資料表要明確授權，網站才讀寫得到（PROJECT_ARCHITECTURE.md：Supabase 2026-10-30 起的規則）
revoke all on public.zones from public, anon, authenticated;
grant select on public.zones to anon;
grant select, insert, update, delete on public.zones to authenticated;
grant all on public.zones to service_role;

-- 2. 每日安排：一列是景點或商圈，二選一
alter table public.day_spots alter column spot_id drop not null;
alter table public.day_spots
  add column zone_id uuid references public.zones(id) on delete cascade;
alter table public.day_spots
  add constraint day_spots_spot_or_zone check (num_nonnulls(spot_id, zone_id) = 1);

-- 2b. 每日安排的寫入規則：原本要求景點和那一天同一趟，商圈那一列沒有景點會被擋下
--     商圈只看能不能編輯那一趟；景點的檢查不變
alter policy "day_spots_insert" on public.day_spots
  with check (
    public.can_edit_trip((select trip_id from trip_days where trip_days.id = day_spots.day_id))
    and (
      zone_id is not null
      or (select trip_id from spots where spots.id = day_spots.spot_id) = (select trip_id from trip_days where trip_days.id = day_spots.day_id)
    )
  );
alter policy "day_spots_update" on public.day_spots
  with check (
    public.can_edit_trip((select trip_id from trip_days where trip_days.id = day_spots.day_id))
    and (
      zone_id is not null
      or (select trip_id from spots where spots.id = day_spots.spot_id) = (select trip_id from trip_days where trip_days.id = day_spots.day_id)
    )
  );

-- 3. 誰可以標：和標想買的人相同，另外看不到的景點不能標
create or replace function public.can_mark_spot(p_spot_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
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
$$;
revoke all on function public.can_mark_spot(uuid) from public, anon;
grant execute on function public.can_mark_spot(uuid) to authenticated;

-- 4. 個人標記：每個帳號對每個景點一列
create table public.spot_marks (
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  spot_id    uuid not null references public.spots(id) on delete cascade,
  user_email text not null default lower(auth.jwt() ->> 'email'),
  is_must    boolean not null default false,
  visited_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, spot_id)
);
create index spot_marks_spot_id_idx on public.spot_marks (spot_id);
alter table public.spot_marks enable row level security;
create policy "spot_marks_select" on public.spot_marks
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy "spot_marks_insert" on public.spot_marks
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and user_email = lower(auth.jwt() ->> 'email')
    and public.can_mark_spot(spot_id)
  );
create policy "spot_marks_update" on public.spot_marks
  for update to authenticated
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and user_email = lower(auth.jwt() ->> 'email')
    and public.can_mark_spot(spot_id)
  );
create policy "spot_marks_delete" on public.spot_marks
  for delete to authenticated
  using (user_id = auth.uid());
-- 新資料表要明確授權，網站才讀寫得到（PROJECT_ARCHITECTURE.md：Supabase 2026-10-30 起的規則）
revoke all on public.spot_marks from public, anon, authenticated;
grant select, insert, update, delete on public.spot_marks to authenticated;
grant all on public.spot_marks to service_role;

-- 5. 站長確認過的 14 個商圈
insert into public.zones (country_id, name, lat, lng, radius_m)
select c.id, z.name, z.lat, z.lng, z.radius_m
from public.countries c
cross join (values
  ('淺草',             35.7125, 139.7955,  900),
  ('上野・御徒町',     35.7085, 139.7740,  900),
  ('秋葉原',           35.6985, 139.7725,  500),
  ('東京車站',         35.6805, 139.7667,  800),
  ('銀座・有樂町',     35.6722, 139.7650,  700),
  ('澀谷',             35.6610, 139.6998,  800),
  ('原宿・表參道',     35.6700, 139.7055,  800),
  ('新宿',             35.6915, 139.7025,  900),
  ('池袋',             35.7300, 139.7135,  800),
  ('晴空塔',           35.7098, 139.8105,  700),
  ('麻布台・東京鐵塔', 35.6600, 139.7420,  700),
  ('鎌倉',             35.3205, 139.5515, 1200),
  ('江之島・七里濱',   35.3040, 139.4970, 2500),
  ('富士吉田・河口湖', 35.4950, 138.7850, 6000)
) as z(name, lat, lng, radius_m)
where c.name = '日本';

commit;
```

執行後驗證，應該是 14 和 0。下面第二段會用站長、陌生帳號的身份試寫再全部撤回，每一行都要是「正常」：

```sql
select
  (select count(*) from public.zones) as 商圈,
  (select count(*) from public.spot_marks) as 個人標記;
```

```sql
do $$
declare
  u record; v_day uuid; v_zone uuid; v_other uuid; v_spot uuid; r text := '';
begin
  for u in select id, email from auth.users loop
    perform set_config('request.jwt.claims', json_build_object('sub', u.id, 'email', u.email, 'role', 'authenticated')::text, true);
    exit when public.is_admin();
  end loop;
  select d.id into v_day from trip_days d join trips t on t.id = d.trip_id join countries c on c.id = t.country_id where c.name = '日本' limit 1;
  select id into v_zone from zones limit 1;
  select id into v_other from spots where trip_id <> (select trip_id from trip_days where id = v_day) limit 1;
  select id into v_spot from spots where not is_private and trip_id is not null limit 1;

  execute 'set local role authenticated';
  begin
    insert into day_spots (day_id, zone_id, order_index) values (v_day, v_zone, 999);
    update day_spots set order_index = 998 where day_id = v_day and zone_id = v_zone;
    raise exception 'undo';
  exception when others then
    r := r || '站長排商圈：' || case when sqlerrm = 'undo' then '正常' else '失敗，' || sqlerrm end || chr(10);
  end;
  begin
    insert into day_spots (day_id, spot_id, order_index) values (v_day, v_other, 999);
    raise exception 'undo';
  exception when others then
    r := r || '擋下別趟的景點：' || case when sqlerrm like '%row-level security%' then '正常' else '失敗，' || sqlerrm end || chr(10);
  end;
  begin
    insert into spot_marks (spot_id, is_must) values (v_spot, true);
    raise exception 'undo';
  exception when others then
    r := r || '站長標必去：' || case when sqlerrm = 'undo' then '正常' else '失敗，' || sqlerrm end || chr(10);
  end;

  perform set_config('request.jwt.claims', json_build_object('sub', u.id, 'email', 'nobody@example.test', 'role', 'authenticated')::text, true);
  begin
    insert into day_spots (day_id, zone_id, order_index) values (v_day, v_zone, 999);
    raise exception 'undo';
  exception when others then
    r := r || '擋下陌生帳號排商圈：' || case when sqlerrm like '%row-level security%' then '正常' else '失敗，' || sqlerrm end || chr(10);
  end;
  begin
    insert into spot_marks (spot_id, is_must) values (v_spot, true);
    raise exception 'undo';
  exception when others then
    r := r || '擋下陌生帳號標必去：' || case when sqlerrm like '%row-level security%' then '正常' else '失敗，' || sqlerrm end;
  end;
  execute 'reset role';
  perform set_config('zone.check', r, true);
end $$;
select (select count(*) from public.zones) as 商圈, (select count(*) from public.spot_marks) as 個人標記,
  unnest(string_to_array(current_setting('zone.check'), chr(10))) as 測試結果;
```

如果執行的是 2026-12-25 19:00 前的舊版（少了 `grant`），不用重來，補執行這段：

```sql
begin;
revoke all on public.zones, public.spot_marks from public, anon, authenticated;
grant select on public.zones to anon;
grant select, insert, update, delete on public.zones, public.spot_marks to authenticated;
grant all on public.zones, public.spot_marks to service_role;
commit;
```

### 4.3 回復

會刪掉所有商圈、已排進行程的商圈，和所有人的必去與去過。景點與固定的點不受影響。先把程式退回再執行。

```sql
begin;
delete from public.day_spots where zone_id is not null;
-- 寫入規則用到 zone_id，要先改回原樣才能刪欄位
alter policy "day_spots_insert" on public.day_spots
  with check (
    public.can_edit_trip((select trip_id from trip_days where trip_days.id = day_spots.day_id))
    and (select trip_id from spots where spots.id = day_spots.spot_id) = (select trip_id from trip_days where trip_days.id = day_spots.day_id)
  );
alter policy "day_spots_update" on public.day_spots
  with check (
    public.can_edit_trip((select trip_id from trip_days where trip_days.id = day_spots.day_id))
    and (select trip_id from spots where spots.id = day_spots.spot_id) = (select trip_id from trip_days where trip_days.id = day_spots.day_id)
  );
alter table public.day_spots drop constraint if exists day_spots_spot_or_zone;
alter table public.day_spots drop column if exists zone_id;
alter table public.day_spots alter column spot_id set not null;
drop table if exists public.spot_marks;
drop function if exists public.can_mark_spot(uuid);
drop table if exists public.zones;
commit;
```

---

## 5. 權限

| 動作 | 站長 | 行程協作者 | 收藏協作者 | 朋友 | 訪客、未受邀 |
|---|---|---|---|---|---|
| 看商圈與商圈頁 | ✓ | ✓ | ✓ | ✓ | ✓ |
| 用「我在這裡」 | ✓ | ✓ | ✓ | ✓ | ✓ |
| 標自己的必去 | ✓ | 被授權的行程 | 被授權的國家 | ✓ | – |
| 標去過 | ✓ 共用 | 共用 | 只記自己的 | 只記自己的 | – |
| 看別人的必去 | ✓ | – | – | – | – |
| 把商圈排進某天 | ✓ | 被授權的行程 | – | – | – |
| 新增、修改、刪除商圈 | ✓ | – | – | – | – |

- 訪客按星星出現登入面板。登入後回到同一個商圈。
- 不公開的景點（住宿）只有看得到的人能標，資料庫會擋。
- 收回權限後，本人仍可清掉自己標過的。

### 5.1 去過的兩種來源

- 目前行程可編輯的人：讀寫 `spots.status`、`spots.rating`，和現在一樣。
- 其他登入的人：讀寫自己的 `spot_marks.visited_at`。`spots.status` 只用來顯示「站長去過，推薦」，不影響他的清單。
- 訪客：維持現在，用 `spots.status`。
- `statusOf()` 有多處在用，改成一個入口判斷，各畫面不可自己分辨身份。身份改變時要重算。

---

## 6. 會受影響的現有程式

`day_spots` 以後會有 `spot_id` 是空的、`zone_id` 有值的列。以下都假設 `spot_id` 一定存在，要逐一處理：

| 檔案 | 要注意 |
|---|---|
| `types.ts` | `DaySpot.spot_id` 改成可為空，加 `zone_id` |
| `view-plan.ts` | 找不到景點會顯示「這一站不公開」。必須先判斷是不是商圈 |
| `stop-actions.ts` | 名稱、到了、移到別天的重複檢查、移出後復原 |
| `day-pick.ts`、`map-pick.ts` | 最後一站的距離、順路建議、已加入判斷 |
| `spot-detail.ts` | 排進某天的距離；那天已有該商圈時提示已在口袋名單 |
| `legs.ts`、`plan.ts` | 整天路線 |
| `store.ts` | 已排進行程的判斷、`String(null)` 會變成 `'null'`、快取 |
| `data.ts` | 整天重新排序要帶 `zone_id`；搬景點的備份與復原 |
| `api/ai-assistant.ts` | 見下 |

AI 助手：提供給 AI 的資料要看得出哪天有哪個商圈。`reorder_day_spots` 目前要求列出當天全部景點，遇到商圈會變成 `null` 而失敗。改成只重排景點，商圈維持原本位置。這次不讓 AI 新增或移動商圈。

`/trip-old` 不修改。已排商圈的那一天，不要在舊頁面調整順序。

快取：商圈可以存進 `trip-cache-v1`，並更新版本以免讀到舊格式（第 2 階段已改為 `trip-cache-v2`）。`spot_marks` 不存。登出時清掉記憶體內的個人標記。

---

## 7. 分階段指令

每階段都遵守 `CLAUDE.md`：先計畫、我確認後動工、同一輪 commit 與 push、文件同步、等 Vercel Ready 再測。不安裝套件。單檔不超過 600 行。

### 第 1 階段：資料庫與個人必去

【目標】建好資料表，每個帳號可以標自己的必去。
【範圍】4.2 的 SQL；`data.ts`、`store.ts`、`types.ts`、`permissions.ts`、新檔 `marks.ts`、`spot-detail.ts`、`view-spots.ts`、`spot-filter.ts`；`.gitignore`；三份專案文件。
【限制】SQL 由我在 Supabase 執行，你不執行。這階段不顯示任何商圈。
【步驟】
1. **最先做**：把 `zone-prototype/` 和 `zone-feature*.zip` 加進 `.gitignore`，再 commit `ZONE_SPEC.md` 和 `FRIEND_TRIP_SPEC.md`。
2. 給我 4.1，等我貼結果，核對預期後再給我 4.2。
3. 等我回覆已執行，用唯讀查詢確認。
4. 先讓第 6 章的程式都能安全讀到 `zone_id` 的列，不顯示也不出錯，並補測試。
5. 讀寫 `spot_marks`：必去的新增、取消、復原，每次核對受影響筆數。
6. 景點詳情、清單星星、「我的必去」。
7. 站長看到「誰也想去」。
【驗收標準】第 8 章 A 組。
【明確排除】商圈畫面、去過的個人化。

### 第 2 階段：商圈

【目標】商圈可以排進行程，也有自己的頁面。
【範圍】新檔 `zone.ts`、`view-zone.ts`、`zone-manage.ts`；第 6 章列出的檔案；`map.ts`；`api/ai-assistant.ts`。
【限制】距離標明直線。不呼叫 Google 路線或地點 API。
【步驟】
1. 純函式與測試：歸屬、分類、排序。
2. 單日時間軸混排、加商圈、拖曳、時間、移動、移出。
3. 總覽、順路、整天路線、還沒排的計算。
4. 商圈頁（出發前的狀態）與地圖範圍。
5. 景點頁依商圈分組。
6. 管理商圈。
7. AI 助手讀得到商圈，重排不出錯。
【驗收標準】第 8 章 B 組。
【明確排除】定位。

### 第 3 階段：我在這裡

【目標】現場依距離挑下一家，朋友各記各的去過。
【範圍】`map.ts`、`view-zone.ts`、`view-plan.ts`、`marks.ts`、`spot-filter.ts`。
【限制】位置不可離開瀏覽器。
【步驟】
1. 抽出共用的定位函式與各種失敗情況。
2. 距離排序、先給 6 個、離太遠的提示。
3. 旅行中的「現在這一區」卡片與「逛完了」。
4. 去過依 5.1 分成兩種來源。
5. 朋友看到「站長去過，推薦」。
【驗收標準】第 8 章 C 組。
【明確排除】持續追蹤、背景通知、營業時間、想買清單連動。

---

## 8. 驗收清單

手機為主，電腦看一次。需要一個朋友帳號。

**A 必去**
- [ ] 我標淺草寺，換朋友帳號看不到我的星星
- [ ] 朋友標另一家，我看得到「某某也想去」，朋友看不到我標了什麼
- [ ] 重新整理後還在，換手機登入也還在
- [ ] 訪客按星星出現登入，登入後回到同一個地方
- [ ] 未受邀的帳號不能標，也不會出現錯誤畫面

**B 商圈**
- [ ] 14 區都在，淺草和上野分開
- [ ] 第 2 天排「淺草、晴空塔 15:00、秋葉原」，拖曳後重新整理順序還在
- [ ] 新增一家淺草的店，自動出現在淺草
- [ ] 調小淺草範圍，圈到的數量即時改變
- [ ] 刪掉一個測試商圈，景點都還在，行程那一站移出
- [ ] 沖繩行、泰國行和以前一樣正常
- [ ] 請 AI 調整有商圈那天的景點順序，商圈位置不變
- [ ] 朋友與訪客看得到商圈，沒有加入、拖曳、修改的按鈕
- [ ] 商圈頁任何身份都不會出現住宿

**C 我在這裡**
- [ ] 必去在最上面，兩組各自近到遠
- [ ] 拒絕定位時清單正常，有一句說明
- [ ] 在台灣按下去，會說離那一區很遠，排序不亂跳
- [ ] 朋友按「到了」，我的畫面不受影響
- [ ] 我按「到了」，行程協作者也看得到
- [ ] 按「逛完了」跳到下一站
- [ ] 手機鎖定再打開，距離會更新
