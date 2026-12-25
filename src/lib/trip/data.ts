// /trip 所有的 Supabase 讀寫都在這裡。
// RLS 擋下寫入時不會回傳錯誤、只會影響 0 筆，所以每個寫入都要核對受影響筆數。
import { fetchAllRows } from '../fetch-all';
import { resolveIdentity, GUEST, type Identity } from './permissions';
import type { Data, DaySpot, Item, Resources, Route, Shelf, Spot, SpotMark, Trip, TripDay, TripNote, Wish } from './types';

const PHOTO_BUCKET = 'travel_images';

let supabase: any;
export function useClient(client: any) {
  supabase = client;
}
export const client = () => supabase;

async function all(table: string, orderBy = 'created_at', tieBreak = 'id'): Promise<any[]> {
  const { data, error } = await fetchAllRows(supabase, table, { orderBy, tieBreak, ascending: true });
  if (error) throw error;
  return data || [];
}

export async function loadData(signedIn = false, admin = false): Promise<Data> {
  const [countries, trips, types, subtypes, spots, days, daySpots, zones, routes, schedules, shelf, resources, notes, marks] = await Promise.all([
    all('countries', 'sort_order'),
    all('trips'),
    all('spot_types'),
    all('spot_subtypes'),
    all('spots'),
    all('trip_days', 'id'),
    all('day_spots', 'id'),
    all('zones'),
    all('spot_transport_routes'),
    loadSchedules(),
    loadShelf(admin),
    loadResources(),
    loadNotes(),
    signedIn ? loadMarks() : [],
  ]);
  return { countries, trips, types, subtypes, spots, days, daySpots, zones, routes, schedules, shelf, resources, notes, marks };
}

// 訪客沒有讀取權限，登入後才讀。讀失敗只影響必去
async function loadMarks(): Promise<SpotMark[] | null> {
  try {
    return await all('spot_marks', 'spot_id', 'user_id');
  } catch (err) {
    console.warn('必去讀取失敗：', err);
    return null;
  }
}

// 讀失敗只影響注意事項
async function loadNotes(): Promise<TripNote[] | null> {
  try {
    return await all('trip_notes');
  } catch (err) {
    console.warn('注意事項讀取失敗：', err);
    return null;
  }
}

// 讀失敗只影響優惠券與地鐵圖
async function loadResources(): Promise<Resources | null> {
  try {
    const [coupons, maps, tripCategories] = await Promise.all([all('travel_coupons'), all('travel_subway_maps'), all('trip_subway_categories', 'id')]);
    const order = (a: any, b: any) => (a.sort_order ?? 0) - (b.sort_order ?? 0);
    // all() 是舊到新；反過來讓新的排前面
    return { coupons: coupons.reverse().sort(order), maps: maps.reverse().sort(order), tripCategories };
  } catch (err) {
    console.warn('優惠券與地鐵圖讀取失敗：', err);
    return null;
  }
}

// 收藏讀失敗不讓整頁失敗，只有收藏分頁顯示重試
async function loadShelf(admin: boolean): Promise<Shelf | null> {
  try {
    const [categories, items, wishes, status, people] = await Promise.all([
      all('japan_categories', 'sort_order'),
      all('japan_items'),
      all('wishlist_items'),
      supabase.from('status').select('japan_explore_public').eq('id', 1),
      admin ? supabase.from('allowed_users').select('*') : { data: [], error: null },
    ]);
    const friends = Object.fromEntries(
      (people.data || []).filter((p: any) => p.email && p.display_name).map((p: any) => [String(p.email).toLowerCase(), String(p.display_name)])
    );
    return { categories, items: items.reverse(), wishes, friends, explorePublic: !!status.data?.[0]?.japan_explore_public };
  } catch (err: any) {
    console.warn('收藏讀取失敗：', err?.message || err);
    return null;
  }
}

// 訪客讀到 0 筆是正常的；讀失敗也只是不顯示日期，不讓整頁失敗
async function loadSchedules(): Promise<Record<string, string>> {
  const { data, error } = await supabase.from('trip_schedule').select('trip_id, start_date');
  if (error) {
    console.warn('出發日讀取失敗：', error.message);
    return {};
  }
  return Object.fromEntries((data || []).map((r: any) => [String(r.trip_id), String(r.start_date)]));
}

export async function loadIdentity(user: { id: string; email?: string; user_metadata?: { name?: string } } | null, adminEmail: string): Promise<Identity> {
  if (!user) return GUEST;
  const email = user.email ?? '';
  const base = { userId: user.id, email, name: user.user_metadata?.name, adminEmail, allowed: false, tripPermissions: [], countryIds: [] as string[] };
  if (adminEmail && email === adminEmail) return resolveIdentity(base);
  const [allowed, trips, countries] = await Promise.all([
    supabase.from('allowed_users').select('email').ilike('email', email),
    supabase.from('trip_collaborators').select('trip_id, can_edit_wishlist, can_edit_itinerary').ilike('user_email', email),
    supabase.from('country_collaborators').select('country_id').ilike('user_email', email),
  ]);
  const failed = allowed.error || trips.error || countries.error;
  if (failed) throw failed;
  return resolveIdentity({
    ...base,
    // ilike 會把底線當成任意字，再比一次完全相同(和資料庫的 is_friend 一致)
    allowed: (allowed.data ?? []).some((r: any) => String(r.email).toLowerCase() === email.toLowerCase()),
    tripPermissions: trips.data || [],
    countryIds: (countries.data || []).map((r: any) => String(r.country_id)),
  });
}

const NOTHING_CHANGED = '沒有任何資料被更新（可能沒有權限，或資料已被刪除）';

export function expect<T>(result: { data: T[] | null; error: any }, count: number): T[] {
  if (result.error) throw new Error(result.error.message);
  if (!result.data || result.data.length !== count) throw new Error(NOTHING_CHANGED);
  return result.data;
}

export type SpotInput = Partial<Omit<Spot, 'id' | 'created_at'>>;

export async function insertSpot(spot: SpotInput): Promise<Spot> {
  return expect<Spot>(await supabase.from('spots').insert([spot]).select('*'), 1)[0];
}

// 回傳資料庫的實際內容：觸發器可能改了 is_private
export async function updateSpots(ids: string[], changes: SpotInput): Promise<Spot[]> {
  return expect<Spot>(await supabase.from('spots').update(changes).in('id', ids).select('*'), ids.length);
}

// 先移除行程裡的安排，避免留下指向不存在景點的紀錄；景點沒刪成功就放回去
export async function deleteSpots(ids: string[]): Promise<void> {
  const removed = await supabase.from('day_spots').delete().in('spot_id', ids).select('*');
  if (removed.error) throw new Error(removed.error.message);
  try {
    expect(await supabase.from('spots').delete().in('id', ids).select('id'), ids.length);
  } catch (err) {
    // 不帶原本的 id，讓資料庫重新編號
    if (removed.data?.length) await supabase.from('day_spots').insert(removed.data.map(({ id, created_at, ...row }: any) => row));
    throw err;
  }
}

export async function insertDaySpots(rows: Partial<DaySpot>[]): Promise<DaySpot[]> {
  if (!rows.length) return [];
  return expect<DaySpot>(await supabase.from('day_spots').insert(rows).select('*'), rows.length);
}

export async function deleteDaySpots(ids: string[]): Promise<void> {
  if (!ids.length) return;
  expect(await supabase.from('day_spots').delete().in('id', ids).select('id'), ids.length);
}

export async function updateDaySpots(ids: string[], changes: Partial<DaySpot>): Promise<DaySpot[]> {
  return expect<DaySpot>(await supabase.from('day_spots').update(changes).in('id', ids).select('*'), ids.length);
}

export async function fetchDaySpots(dayId: string): Promise<DaySpot[]> {
  const { data, error } = await supabase.from('day_spots').select('*').eq('day_id', dayId);
  if (error) throw new Error(error.message);
  return data || [];
}

// ---- 必去與去過 ----

export type MarkChange = { is_must: boolean } | { visited_at: string | null };

// 必去與去過在同一列，只寫有改的那一欄；兩個都沒有了才刪掉。allowed 是現在還能不能標：
// 權限被收回的人資料庫只准刪除，所以整列刪掉。回傳留下來的那一列
export async function saveMark(userId: string, spotId: string, change: MarkChange, current: SpotMark | null, allowed: boolean): Promise<SpotMark | null> {
  const table = supabase.from('spot_marks');
  const next = { is_must: !!current?.is_must, visited_at: current?.visited_at ?? null, ...change };
  if (allowed && (next.is_must || next.visited_at)) {
    // user_email 由資料庫從登入資料填
    const row = { user_id: userId, spot_id: spotId, ...change, updated_at: new Date().toISOString() };
    return expect<SpotMark>(await table.upsert([row], { onConflict: 'user_id,spot_id' }).select('*'), 1)[0];
  }
  let gone = table.delete().eq('user_id', userId).eq('spot_id', spotId);
  // 別的裝置剛標了另一個就不刪(0 筆會當成失敗並重讀)
  if (allowed) gone = 'is_must' in change ? gone.is('visited_at', null) : gone.eq('is_must', false);
  expect(await gone.select('spot_id'), 1);
  return null;
}

// 一次寫整天：同一個指令，不會只改到一半
export async function saveDayOrder(rows: DaySpot[]): Promise<DaySpot[]> {
  return expect<DaySpot>(await supabase.from('day_spots').upsert(rows).select('*'), rows.length);
}

export async function updateDay(id: string, changes: Partial<TripDay>): Promise<TripDay> {
  return expect<TripDay>(await supabase.from('trip_days').update(changes).eq('id', id).select('*'), 1)[0];
}

// 兩天對調編號要在同一個指令裡完成
export async function upsertDays(rows: TripDay[]): Promise<TripDay[]> {
  return expect<TripDay>(await supabase.from('trip_days').upsert(rows).select('*'), rows.length);
}

// ---- 搬到別趟 ----

export interface MoveSnapshot {
  daySpots: DaySpot[];
  routes: Route[];
}

// 搬移函式會刪掉行程安排，以及只有一端被搬走的走法；搬之前先讀出來，復原時放回去
export async function readMoveSnapshot(ids: string[]): Promise<MoveSnapshot> {
  const [daySpots, from, to] = await Promise.all([
    supabase.from('day_spots').select('*').in('spot_id', ids),
    supabase.from('spot_transport_routes').select('*').in('origin_spot_id', ids),
    supabase.from('spot_transport_routes').select('*').in('destination_spot_id', ids),
  ]);
  const failed = daySpots.error || from.error || to.error;
  if (failed) throw new Error(failed.message);
  const moved = new Set(ids.map(String));
  const routes = [...from.data, ...to.data].filter(
    (r: any) => moved.has(String(r.origin_spot_id)) !== moved.has(String(r.destination_spot_id))
  );
  return { daySpots: daySpots.data, routes };
}

// move_spots 全部成功或全部不動；回傳實際搬了幾個
export async function moveSpots(ids: string[], tripId: string): Promise<void> {
  const { data, error } = await supabase.rpc('move_spots', { p_spot_ids: ids, p_target_trip: tripId });
  if (error) throw new Error(error.message);
  if (data !== ids.length) throw new Error(`要搬 ${ids.length} 個，實際搬了 ${data} 個`);
}

export async function insertRoutes(rows: Partial<Route>[]): Promise<Route[]> {
  if (!rows.length) return [];
  const fresh = rows.map(({ id, created_at, ...rest }) => rest);
  return expect<Route>(await supabase.from('spot_transport_routes').insert(fresh).select('*'), fresh.length);
}

export async function insertSchedule(tripId: string, startDate: string): Promise<void> {
  expect(await supabase.from('trip_schedule').insert([{ trip_id: tripId, start_date: startDate }]).select('trip_id'), 1);
}

// 出發日只有行程主人能寫；trip_id 是主鍵，有就改、沒有就新增
export async function saveSchedule(tripId: string, startDate: string | null): Promise<void> {
  const table = supabase.from('trip_schedule');
  const result = startDate
    ? await table.upsert([{ trip_id: tripId, start_date: startDate, updated_at: new Date().toISOString() }], { onConflict: 'trip_id' }).select('trip_id')
    : await table.delete().eq('trip_id', tripId).select('trip_id');
  expect(result, 1);
}

export async function updateRoute(id: string, changes: Partial<Route>): Promise<Route> {
  return expect<Route>(await supabase.from('spot_transport_routes').update(changes).eq('id', id).select('*'), 1)[0];
}

export async function deleteRoute(id: string): Promise<void> {
  expect(await supabase.from('spot_transport_routes').delete().eq('id', id).select('id'), 1);
}

export async function insertDays(tripId: string, numbers: number[]): Promise<TripDay[]> {
  if (!numbers.length) return [];
  const rows = numbers.map((n) => ({ trip_id: tripId, day_number: n }));
  return expect<TripDay>(await supabase.from('trip_days').insert(rows).select('*'), rows.length);
}

export async function deleteDays(ids: string[]): Promise<void> {
  if (!ids.length) return;
  expect(await supabase.from('trip_days').delete().in('id', ids).select('id'), ids.length);
}

export async function insertTrip(trip: Partial<Trip>): Promise<Trip> {
  return expect<Trip>(await supabase.from('trips').insert([trip]).select('*'), 1)[0];
}

export async function updateTrip(id: string, changes: Partial<Trip>): Promise<Trip> {
  return expect<Trip>(await supabase.from('trips').update(changes).eq('id', id).select('*'), 1)[0];
}

export async function uploadPhoto(file: File, bucket = PHOTO_BUCKET): Promise<string> {
  const path = `${crypto.randomUUID()}.${file.name.split('.').pop()}`;
  const { error } = await supabase.storage.from(bucket).upload(path, file);
  if (error) throw new Error(error.message);
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

// ---- 收藏 ----

export async function updateItems(ids: string[], changes: Partial<Item>): Promise<Item[]> {
  return expect<Item>(await supabase.from('japan_items').update(changes).in('id', ids).select('*'), ids.length);
}

export async function insertItem(item: Partial<Item>): Promise<Item> {
  return expect<Item>(await supabase.from('japan_items').insert([item]).select('*'), 1)[0];
}

export async function deleteItem(id: string): Promise<void> {
  const result = await supabase.from('japan_items').delete().eq('id', id).select('id');
  // 外鍵擋下(23503)時給看得懂的說明
  if (result.error?.code === '23503') throw new Error('有朋友標了想買，資料庫不讓刪除');
  expect(result, 1);
}

export async function insertWish(wish: Partial<Wish>): Promise<Wish> {
  return expect<Wish>(await supabase.from('wishlist_items').insert([wish]).select('*'), 1)[0];
}

export async function updateWish(itemId: string, userId: string, changes: Partial<Wish>): Promise<Wish> {
  return expect<Wish>(await supabase.from('wishlist_items').update(changes).eq('japan_item_id', itemId).eq('user_id', userId).select('*'), 1)[0];
}

export async function deleteWish(itemId: string, userId: string): Promise<void> {
  expect(await supabase.from('wishlist_items').delete().eq('japan_item_id', itemId).eq('user_id', userId).select('id'), 1);
}
