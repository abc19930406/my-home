// /trip-new 所有的 Supabase 讀寫都在這裡。
// RLS 擋下寫入時不會回傳錯誤、只會影響 0 筆，所以每個寫入都要核對受影響筆數。
import { fetchAllRows } from '../fetch-all';
import { resolveIdentity, GUEST, type Identity } from './permissions';
import type { Data, DaySpot, Spot, Trip, TripDay } from './types';

const PHOTO_BUCKET = 'travel_images';

let supabase: any;
export function useClient(client: any) {
  supabase = client;
}

async function all(table: string, orderBy = 'created_at'): Promise<any[]> {
  const { data, error } = await fetchAllRows(supabase, table, { orderBy, ascending: true });
  if (error) throw error;
  return data || [];
}

export async function loadData(): Promise<Data> {
  const [countries, trips, types, subtypes, spots, days, daySpots] = await Promise.all([
    all('countries', 'sort_order'),
    all('trips'),
    all('spot_types'),
    all('spot_subtypes'),
    all('spots'),
    all('trip_days', 'id'),
    all('day_spots', 'id'),
  ]);
  return { countries, trips, types, subtypes, spots, days, daySpots };
}

export async function loadIdentity(user: { id: string; email?: string } | null, adminEmail: string): Promise<Identity> {
  if (!user) return GUEST;
  const email = user.email ?? '';
  const base = { userId: user.id, email, adminEmail, allowed: false, tripPermissions: [], countryIds: [] as string[] };
  if (adminEmail && email === adminEmail) return resolveIdentity(base);
  const [allowed, trips, countries] = await Promise.all([
    supabase.from('allowed_users').select('id').ilike('email', email),
    supabase.from('trip_collaborators').select('trip_id, can_edit_wishlist, can_edit_itinerary').ilike('user_email', email),
    supabase.from('country_collaborators').select('country_id').ilike('user_email', email),
  ]);
  const failed = allowed.error || trips.error || countries.error;
  if (failed) throw failed;
  return resolveIdentity({
    ...base,
    allowed: !!allowed.data?.length,
    tripPermissions: trips.data || [],
    countryIds: (countries.data || []).map((r: any) => String(r.country_id)),
  });
}

const NOTHING_CHANGED = '沒有任何資料被更新（可能沒有權限，或資料已被刪除）';

function expect<T>(result: { data: T[] | null; error: any }, count: number): T[] {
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

export async function uploadPhoto(file: File): Promise<string> {
  const path = `${crypto.randomUUID()}.${file.name.split('.').pop()}`;
  const { error } = await supabase.storage.from(PHOTO_BUCKET).upload(path, file);
  if (error) throw new Error(error.message);
  return supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl;
}
