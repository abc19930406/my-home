// Google 地圖收藏(Takeout CSV)匯入的純邏輯：解析、類型對應、重複判斷。不含任何 DOM / 網路操作。

export interface CsvPlace {
  title: string;
  note: string;
  url: string;
}

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  const s = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (quoted) {
      if (ch === '"') {
        if (s[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += ch;
    } else if (ch === '"' && field === '') quoted = true;
    else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && s[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else field += ch;
  }
  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

// 欄名依 Takeout 介面語言而不同，逐一比對
export function readSavedPlaces(text: string): CsvPlace[] {
  const rows = parseCsv(text);
  const headerIndex = rows.findIndex((r) => r.some((c) => ['網址', 'URL'].includes(c.trim())));
  if (headerIndex < 0) throw new Error('找不到「網址」欄位，請確認是 Google Takeout 匯出的地點清單 CSV');
  const header = rows[headerIndex].map((c) => c.trim());
  const col = (...names: string[]) => header.findIndex((h) => names.includes(h));
  const iTitle = col('標題', 'Title');
  const iUrl = col('網址', 'URL');
  const iNote = col('筆記', '備註', 'Note');
  const iComment = col('留言', 'Comment');
  return rows
    .slice(headerIndex + 1)
    .map((r) => ({
      title: (r[iTitle] ?? '').trim(),
      url: (r[iUrl] ?? '').trim(),
      note: [r[iNote], r[iComment]].map((v) => (v ?? '').trim()).filter(Boolean).join('\n'),
    }))
    .filter((p) => p.url);
}

export function isSearchUrl(url: string): boolean {
  return url.includes('/maps/search/');
}

// Google types → 網站類型(以名稱對應，id 由呼叫端查資料庫)。
// 「藥妝、服飾、生活用品」刻意只給主類型「購物」：這三個子類型在網站上是連鎖店，地圖預設隱藏
type TypeMatch = { type: string; sub?: string } | null;

const SPECIFIC_RULES: [string[], string, string?][] = [
  [['lodging', 'hotel', 'japanese_inn', 'hostel', 'resort_hotel', 'guest_house', 'bed_and_breakfast', 'motel', 'inn'], '住宿'],
  [['shinto_shrine'], '景點', '神社'],
  [['amusement_park', 'water_park'], '景點', '遊樂園'],
  [['park', 'national_park', 'playground', 'garden', 'botanical_garden', 'state_park'], '景點', '公園'],
  [['observation_deck', 'historical_landmark', 'monument', 'historical_place', 'cultural_landmark'], '景點', '地標'],
  [['buddhist_temple', 'museum', 'art_museum', 'history_museum', 'art_gallery', 'aquarium', 'zoo'], '景點'],
  [['ramen_restaurant'], '飲食', '拉麵'],
  [['cafe', 'coffee_shop'], '飲食', '咖啡廳'],
  [['dessert_shop', 'dessert_restaurant', 'ice_cream_shop', 'bakery', 'confectionery', 'cake_shop', 'pastry_shop', 'donut_shop', 'chocolate_shop', 'candy_store'], '飲食', '甜點'],
  [['japanese_izakaya_restaurant', 'bar', 'pub', 'wine_bar', 'sake_bar'], '飲食', '居酒屋'],
  [['yakiniku_restaurant', 'barbecue_restaurant', 'steak_house', 'korean_barbecue_restaurant'], '飲食', '燒肉/牛排'],
  [['seafood_restaurant'], '飲食', '生魚片/魚市場'],
  [['japanese_restaurant', 'sushi_restaurant', 'tonkatsu_restaurant', 'japanese_curry_restaurant', 'udon_noodle_restaurant', 'soba_noodle_shop'], '飲食', '日本料理'],
  [['hamburger_restaurant', 'american_restaurant', 'fast_food_restaurant', 'diner'], '飲食', '美式'],
  [['tea_house', 'juice_shop'], '飲食', '飲料'],
  [['shopping_mall', 'department_store'], '購物', '購物中心'],
  [['supermarket', 'grocery_store', 'convenience_store'], '購物', '超市'],
  [['gift_shop'], '購物', '伴手禮'],
  [['drugstore', 'pharmacy', 'cosmetics_store', 'clothing_store', 'shoe_store', 'home_goods_store'], '購物'],
  [['train_station', 'subway_station', 'light_rail_station', 'bus_station', 'transit_station'], '其他', '車站'],
  [['airport', 'international_airport', 'car_rental'], '其他'],
];

const GENERIC_RULES: [string[], string, string?][] = [
  [['restaurant', 'meal_takeaway'], '飲食'],
  [['store'], '購物'],
  [['tourist_attraction'], '景點'],
  [['food'], '飲食'],
];

export function matchType(types: string[]): TypeMatch {
  // Google 的 types 大致由主要到次要排列：先取第一個有明確規則的，籠統類型最後才用
  for (const t of types) {
    const rule = SPECIFIC_RULES.find(([keys]) => keys.includes(t));
    if (rule) return { type: rule[1], sub: rule[2] };
  }
  const restaurant = types.find((t) => t.endsWith('_restaurant'));
  if (restaurant) return { type: '飲食' };
  for (const [keys, type, sub] of GENERIC_RULES) {
    if (types.some((t) => keys.includes(t))) return { type, sub };
  }
  return null;
}

// Google 對同一都道府縣可能回傳中文、日文或英文名稱(例如「京都府」與「Kyoto」)，分組前統一成同一個名稱
const PREFECTURES = (
  '北海道:hokkaido,青森縣:aomori,岩手縣:iwate,宮城縣:miyagi,秋田縣:akita,山形縣:yamagata,福島縣:fukushima,' +
  '茨城縣:ibaraki,栃木縣:tochigi,群馬縣:gunma,埼玉縣:saitama,千葉縣:chiba,東京都:tokyo,神奈川縣:kanagawa,' +
  '新潟縣:niigata,富山縣:toyama,石川縣:ishikawa,福井縣:fukui,山梨縣:yamanashi,長野縣:nagano,岐阜縣:gifu,' +
  '靜岡縣:shizuoka,愛知縣:aichi,三重縣:mie,滋賀縣:shiga,京都府:kyoto,大阪府:osaka,兵庫縣:hyogo,奈良縣:nara,' +
  '和歌山縣:wakayama,鳥取縣:tottori,島根縣:shimane,岡山縣:okayama,廣島縣:hiroshima,山口縣:yamaguchi,' +
  '德島縣:tokushima,香川縣:kagawa,愛媛縣:ehime,高知縣:kochi,福岡縣:fukuoka,佐賀縣:saga,長崎縣:nagasaki,' +
  '熊本縣:kumamoto,大分縣:oita,宮崎縣:miyazaki,鹿兒島縣:kagoshima,沖繩縣:okinawa'
).split(',').map((entry) => entry.split(':') as [string, string]);

// 日文新字體與繁體的差異
const KANJI_VARIANTS: Record<string, string> = { '県': '縣', '静': '靜', '広': '廣', '徳': '德', '児': '兒', '縄': '繩', '沖': '沖', '滝': '瀧' };

export function normalizePrefecture(name: string): string {
  const raw = name.trim();
  if (!raw) return '未知都道府縣';
  const unified = Array.from(raw, (c) => KANJI_VARIANTS[c] ?? c).join('');
  const latin = raw.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[\s-]*(prefecture|metropolis|-?ken|-fu|-to)$/, '').trim();
  const hit = PREFECTURES.find(([zh, en]) => {
    const stem = zh === '北海道' ? zh : zh.slice(0, -1);
    return unified === zh || unified === stem || latin === en;
  });
  return hit ? hit[0] : raw;
}

export function distanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const rad = Math.PI / 180;
  const a =
    Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lng2 - lng1) * rad) / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(a));
}

const normalizeName = (s: string) => s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

export function namesSimilar(a: string, b: string): boolean {
  const x = normalizeName(a);
  const y = normalizeName(b);
  if (!x || !y) return false;
  if (x === y) return true;
  const [short, long] = x.length <= y.length ? [x, y] : [y, x];
  if (short.length >= 3 && long.includes(short)) return true;
  const grams = (s: string) => new Set(Array.from({ length: Math.max(s.length - 1, 0) }, (_, i) => s.slice(i, i + 2)));
  const gx = grams(x);
  const gy = grams(y);
  if (gx.size === 0 || gy.size === 0) return false;
  let common = 0;
  gx.forEach((g) => gy.has(g) && common++);
  return (2 * common) / (gx.size + gy.size) >= 0.5;
}

// 可能重複：30 公尺內，或 100 公尺內且名稱相近
export function findNearbyDuplicate<T extends { name: string; lat: number | null; lng: number | null }>(
  place: { name: string; lat: number; lng: number },
  existing: T[]
): { spot: T; meters: number } | null {
  let best: { spot: T; meters: number } | null = null;
  for (const spot of existing) {
    if (spot.lat == null || spot.lng == null) continue;
    const meters = distanceMeters(place.lat, place.lng, Number(spot.lat), Number(spot.lng));
    if (meters > 100) continue;
    if (meters > 30 && !namesSimilar(place.name, spot.name)) continue;
    if (!best || meters < best.meters) best = { spot, meters };
  }
  return best;
}
