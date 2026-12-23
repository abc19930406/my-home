// 由地址推出「地區」：純文字解析，不呼叫任何 API、不加資料庫欄位。抓不到就回傳 OTHER_AREA。
// 移植自改版原型的 area.js(TRIP_REDESIGN_SPEC 5.6)

export const OTHER_AREA = '其他地區';

const AREA_ZH: Record<string, string> = {Taito:'台東區',Shibuya:'澀谷區',Chiyoda:'千代田區',Shinjuku:'新宿區',Toshima:'豐島區',Chuo:'中央區',Minato:'港區',Sumida:'墨田區',Meguro:'目黑區',Shinagawa:'品川區',Arakawa:'荒川區',Suginami:'杉並區',Katsushika:'葛飾區',Setagaya:'世田谷區',Itabashi:'板橋區',Bunkyo:'文京區',Nerima:'練馬區',Koto:'江東區',Edogawa:'江戶川區',Nakano:'中野區',Ota:'大田區',Kita:'北區',Adachi:'足立區',Musashino:'武藏野市',Mitaka:'三鷹市',
Kamakura:'鎌倉',Yokohama:'橫濱',Fujisawa:'藤澤・江之島',Fujiyoshida:'富士吉田',Fujikawaguchiko:'河口湖',Gotemba:'御殿場',Atami:'熱海',Hakone:'箱根',Urayasu:'浦安',Narita:'成田',Kawasaki:'川崎',Zushi:'逗子',Kawagoe:'川越',Funabashi:'船橋',Oyama:'小山町',Odawara:'小田原',Yamanakako:'山中湖',Oshino:'忍野八海',Inagi:'稻城',Fuji:'富士市',Numazu:'沼津',Fujinomiya:'富士宮',Chigasaki:'茅崎',Chiba:'千葉',Ichikawa:'市川',Izu:'伊豆',Ito:'伊東',Mishima:'三島',
Naha:'那霸',Urasoe:'浦添',Chatan:'北谷',Ginowan:'宜野灣',Nago:'名護',Itoman:'糸滿',Tomigusuku:'豐見城',Onna:'恩納',Nakijin:'今歸仁',Motobu:'本部',Yomitan:'讀谷',Nakagusuku:'中城',Kitanakagusuku:'北中城',Nanjo:'南城',Uruma:'宇流麻',Haebaru:'南風原',Okinawa:'沖繩市',
Samphanthawong:'中國城',Watthana:'Asok・東羅',Vadhana:'Asok・東羅','Pathum Wan':'暹羅','Bang Rak':'是隆',Sathon:'沙吞','Khlong Toei':'空堤','Khlong San':'空訕','Suan Luang':'宣鑾',Chatuchak:'恰圖恰','Bang Lamung':'芭達雅','Bang Kapi':'挽甲必',Ratchathewi:'拉差貼威','Don Mueang':'廊曼','Phra Nakhon':'舊城區','Huai Khwang':'匯權','Pom Prap Sattru Phai':'中國城'};
const PREF='Tokyo|Kanagawa|Chiba|Saitama|Yamanashi|Shizuoka|Okinawa|Ibaraki|Tochigi|Gunma|Kyoto|Osaka|Hokkaido|Hyogo|Nara|Fukuoka|Nagano|Aichi';

const flat = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC');
const clean = (x: string) => x.trim().replace(/ (City|Ward|District|Town|Village)$/, '').trim();
const THAI_AREAS = ['Pathum Wan', 'Watthana', 'Vadhana', 'Bang Rak', 'Sathon', 'Samphanthawong', 'Khlong Toei', 'Phra Nakhon', 'Huai Khwang', 'Chatuchak', 'Ratchathewi'];

export function areaOf(addr: string | null | undefined): string {
  if (!addr) return OTHER_AREA;
  const a = flat(addr);
  let m: RegExpMatchArray | null;
  if (/泰國|Thailand|Krung Thep|Bangkok|Chon Buri|กรุงเทพ/.test(a)) {
    if (/Bang Lamung|Pattaya|บางละมุง/.test(a)) return AREA_ZH['Bang Lamung'];
    if ((m = a.match(/Khet ([A-Z][A-Za-z ]+?)(?:,|$)/))) return AREA_ZH[m[1]] || m[1];
    for (const k of THAI_AREAS) if (a.includes(k)) return AREA_ZH[k];
    if (/บางรัก/.test(addr)) return AREA_ZH['Bang Rak'];
    if (/ปทุมวัน/.test(addr)) return AREA_ZH['Pathum Wan'];
    return OTHER_AREA;
  }
  if ((m = addr.match(/東京都([^\s\d０-９]{1,5}?區|[^\s\d０-９]{1,5}?区)/))) return m[1].replace('区', '區');
  if ((m = addr.match(/[都道府県]([^\s\d０-９]{1,6}?[区市])/))) return m[1].replace('区', '區');
  if ((m = addr.match(/([\u4e00-\u9fff]{1,5}[町村])/))) return /箱根/.test(m[1]) ? '箱根' : m[1];
  // 「日本〒… Tokyo, Taito City, …」：縣市在前
  if ((m = a.match(new RegExp('^日本.*?(?:' + PREF + '), (?:[^,]+ District, )?([^,]+)')))) return AREA_ZH[clean(m[1])] || clean(m[1]);
  // 「…, Taito City, Tokyo 111-0032日本」：縣市在後
  const p = a.split(',').map((x) => x.trim());
  for (let i = p.length - 1; i > 0; i--) {
    if (!new RegExp('^(?:' + PREF + ')\\b').test(p[i])) continue;
    let j = i - 1;
    if (/District$/.test(p[j]) && j > 0) j--;
    const k = clean(p[j]);
    return AREA_ZH[k] || (/^[A-Z][a-z-]+/.test(k) ? k : OTHER_AREA);
  }
  for (const k in AREA_ZH) if (new RegExp('\\b' + k + '\\b').test(a)) return AREA_ZH[k];
  return OTHER_AREA;
}

// 分組排序：筆數多到少，「其他地區」固定最後
export function compareAreaGroups(a: [string, number], b: [string, number]): number {
  return Number(a[0] === OTHER_AREA) - Number(b[0] === OTHER_AREA) || b[1] - a[1];
}
