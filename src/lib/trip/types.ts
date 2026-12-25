// /trip 的資料形狀，欄位名稱與 Supabase 資料表一致。id 一律當字串比較。

export interface Country {
  id: string;
  name: string;
  emoji?: string | null;
  sort_order?: number | null;
  is_default?: boolean | null; // 預設國家(日本)；探索日本只在這個國家出現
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
  owner_email?: string | null; // 空白＝站長的行程；有信箱＝那位朋友自己的
  share_with_host?: boolean | null; // 朋友讓站長也看得到(只能看)
  copied_from?: string | null; // 從站長的哪一趟複製來的
  copy_batch?: string | null; // 站長給的才有值；朋友自己複製的是空的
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
  host_pick?: boolean | null; // 站長給的行程裡，站長標了必去
}

export interface TripDay {
  id: string;
  trip_id: string;
  day_number: number;
  title?: string | null;
}

// 商圈：中心點加範圍。景點屬於哪一區由座標即時算(zone.ts)，不存
export interface Zone {
  id: string;
  country_id: string;
  name: string;
  lat: number;
  lng: number;
  radius_m: number;
  created_at?: string | null;
}

export interface DaySpot {
  id: string;
  day_id: string;
  spot_id: string | null; // 景點和商圈二選一：商圈那一列是 null
  zone_id?: string | null;
  order_index: number;
  arrival_time?: string | null;
  stay_minutes?: number | null;
  is_done?: boolean | null;
  [extra: string]: unknown; // 其他欄位原樣保留，移出後按復原時要放回去
}

// 個人標記，每個帳號對每個景點最多一列
export interface SpotMark {
  user_id: string;
  spot_id: string;
  user_email: string;
  is_must: boolean;
  visited_at?: string | null;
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
  images?: string[] | null;
  sort_order?: number | null;
  created_at?: string | null;
}

export interface Category {
  id: string;
  name: string;
  parent_id: string | null;
  sort_order?: number | null;
}

export interface Item {
  id: string;
  name: string;
  category_id?: string | null;
  note?: string | null;
  image_url?: string | null; // 封面＝images 第一張
  images?: string[] | null; // 讀取一律經 more.ts 的 imagesOf
  country_id?: string | null;
  trip_id?: string | null;
  owner_wishlist?: boolean | null; // 站長的想買(朋友的在 wishlist_items)
  owner_quantity?: number | null;
  purchased_at?: string | null;
  created_by?: string | null;
  created_at?: string | null;
}

export interface Wish {
  id?: string;
  japan_item_id: string;
  user_id: string;
  user_email?: string | null;
  user_name?: string | null;
  quantity?: number | null;
}

export interface Coupon {
  id: string;
  title: string;
  description?: string | null;
  link_url?: string | null;
  image_url?: string | null; // 封面＝images 第一張
  images?: string[] | null; // 讀取一律經 more.ts 的 imagesOf
}

export interface SubwayMap {
  id: string;
  title: string;
  category: string;
  image_url?: string | null;
  images?: string[] | null;
  external_url?: string | null;
  files?: NoteFile[] | null; // 文件，在公開空間 subway_files；圖片仍記在 images
}

export interface TripCategory {
  id: string;
  trip_id: string;
  category: string;
}

export interface Resources {
  coupons: Coupon[];
  maps: SubwayMap[];
  tripCategories: TripCategory[];
}

// 附件。注意事項的在私人空間 trip_files，地鐵圖的在公開空間 subway_files
export interface NoteFile {
  path: string;
  name: string;
  type: string;
  size: number;
}

export interface TripNote {
  id: string;
  trip_id: string;
  title: string;
  body?: string | null;
  files: NoteFile[];
  is_private: boolean;
  sort_order: number;
}

export interface Collaborator {
  id: string;
  trip_id: string;
  user_email: string;
  can_edit_wishlist?: boolean | null;
  can_edit_itinerary?: boolean | null;
}

export interface Shelf {
  categories: Category[];
  items: Item[];
  wishes: Wish[]; // 站長讀到全部人的；其他人畫面只用自己的
  friends: Record<string, string>; // Email(小寫) → 顯示名稱，只有站長讀得到
  explorePublic: boolean;
}

export interface Data {
  shelf: Shelf | null; // null = 收藏沒讀到，只影響收藏分頁
  resources: Resources | null; // 優惠券與地鐵圖，都是公開內容；null = 沒讀到
  notes: TripNote[] | null; // 注意事項，RLS 只給看得到的；null = 沒讀到
  marks: SpotMark[] | null; // 必去；站長讀到全部人的，其他人只有自己的，訪客是空的；null = 沒讀到
  countries: Country[];
  trips: Trip[];
  types: SpotType[];
  subtypes: SpotSubtype[];
  spots: Spot[];
  days: TripDay[];
  daySpots: DaySpot[];
  zones: Zone[]; // 全部國家的商圈
  routes: Route[];
  schedules: Record<string, string>; // 行程 id → 出發日 'YYYY-MM-DD'。只有站長和協作者讀得到
}
