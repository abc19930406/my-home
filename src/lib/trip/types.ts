// /trip-new 的資料形狀，欄位名稱與 Supabase 資料表一致。id 一律當字串比較。

export interface Country {
  id: string;
  name: string;
  emoji?: string | null;
  sort_order?: number | null;
}

export interface Trip {
  id: string;
  name: string;
  emoji?: string | null;
  country_id?: string | null;
  sort_order?: number | null;
  is_default?: boolean | null;
  note?: string | null;
  description?: string | null;
  created_at?: string | null;
}

export interface SpotType {
  id: string;
  name: string;
  emoji?: string | null;
  is_chain_store?: boolean | null;
  is_lodging?: boolean | null;
}

export interface SpotSubtype extends Omit<SpotType, 'is_lodging'> {
  spot_type_id: string;
}

export type Rating = 'recommend' | 'maybe' | 'not_recommend';

export interface Spot {
  id: string;
  trip_id: string | null;
  name: string;
  place_id?: string | null;
  spot_type_id?: string | null;
  spot_subtype_id?: string | null;
  is_private?: boolean | null;
  address?: string | null;
  lat: number | null;
  lng: number | null;
  open_hours?: string | null;
  price?: string | null;
  note?: string | null;
  status?: 'want' | 'visited' | null;
  rating?: Rating | null;
  images?: string[] | null;
  created_at?: string | null;
}

export interface TripDay {
  id: string;
  trip_id: string;
  day_number: number;
  title?: string | null;
}

export interface DaySpot {
  id: string;
  day_id: string;
  spot_id: string;
  order_index: number;
  arrival_time?: string | null;
  stay_minutes?: number | null;
  is_done?: boolean | null;
  [extra: string]: unknown; // 其他欄位原樣保留，移出後按復原時要放回去
}

export interface Route {
  id: string;
  origin_spot_id: string;
  destination_spot_id: string;
  mode: string;
  duration_minutes?: number | null;
  cost?: string | null;
  note?: string | null;
  timetable_url?: string | null;
  subway_map_category?: string | null;
  sort_order?: number | null;
  created_at?: string | null;
}

export interface Data {
  countries: Country[];
  trips: Trip[];
  types: SpotType[];
  subtypes: SpotSubtype[];
  spots: Spot[];
  days: TripDay[];
  daySpots: DaySpot[];
  routes: Route[];
  schedules: Record<string, string>; // 行程 id → 出發日 'YYYY-MM-DD'。只有站長和協作者讀得到
}
