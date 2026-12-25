// 行程與國家的排序、預設行程規則。行程頁、收藏頁、匯入頁共用。
// countries 參數一律是查詢時已用 .order('sort_order') 排好的清單。

export interface TripLike {
  id: string;
  country_id?: string | null;
  sort_order?: number | null;
  is_default?: boolean | null;
  created_at?: string | null;
  owner_email?: string | null; // 有值是朋友自己的行程，不參與站長的預設與排序
}

export interface CountryLike {
  id: string;
}

const same = (a: unknown, b: unknown) => String(a) === String(b);
const orderValue = (v: number | null | undefined) => v ?? Number.MAX_SAFE_INTEGER;

// 國家順序 → 國家內 sort_order(空值排最後) → 建立時間
export function sortTrips<T extends TripLike>(trips: T[], countries: CountryLike[]): T[] {
  const rank = new Map(countries.map((c, i) => [String(c.id), i]));
  const rankOf = (t: T) => rank.get(String(t.country_id)) ?? countries.length;
  return [...trips].sort(
    (a, b) =>
      rankOf(a) - rankOf(b) ||
      orderValue(a.sort_order) - orderValue(b.sort_order) ||
      String(a.created_at ?? '').localeCompare(String(b.created_at ?? ''))
  );
}

// 切到某國時要打開哪一趟：預設行程在該國就開它，否則開該國第一趟。trips 需已用 sortTrips 排好
export function openingTrip<T extends TripLike>(trips: T[], countryId: unknown): T | null {
  const inCountry = trips.filter((t) => !t.owner_email && same(t.country_id, countryId));
  return inCountry.find((t) => t.is_default) ?? inCountry[0] ?? null;
}

// 進入頁面(只看站長的行程)：有預設行程就開它；否則依國家順序，第一個有行程的國家的第一趟
export function initialSelection<T extends TripLike>(all: T[], countries: CountryLike[]) {
  const trips = all.filter((t) => !t.owner_email);
  const preset = trips.find((t) => t.is_default && countries.some((c) => same(c.id, t.country_id)));
  const country = preset
    ? countries.find((c) => same(c.id, preset.country_id))
    : countries.find((c) => trips.some((t) => same(t.country_id, c.id))) ?? countries[0];
  const countryId = country ? String(country.id) : null;
  return { countryId, tripId: openingTrip(trips, countryId)?.id ?? null };
}

// 新行程(或換國家的行程)排在該國最後，只和同一位主人的比
export function nextSortOrder(trips: TripLike[], countryId: unknown, owner: string | null = null): number {
  return trips.filter((t) => same(t.country_id, countryId) && (t.owner_email || null) === owner).reduce((max, t) => Math.max(max, t.sort_order ?? 0), 0) + 1;
}
