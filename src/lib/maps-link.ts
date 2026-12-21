// Google 地圖連結：從貼上的文字擷取網址、把網址轉成 place_id。/import 與行程頁「貼連結新增」共用。
// 兩邊都存這裡回傳的 place_id，重新匯入時才認得出已經加過的景點。

const RESOLVE_URL = 'https://mapstools.googleapis.com/v1:resolveMapsUrls';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function retry<T>(task: () => Promise<T>, times = 4): Promise<T> {
  for (let i = 0; ; i++) {
    try {
      return await task();
    } catch (err: any) {
      if (err?.fatal || i >= times - 1) throw err;
      await sleep(1000 * 2 ** i);
    }
  }
}

// 手機分享的文字常是「店名 + 換行 + 網址」，只取其中的 Google 地圖網址
export function extractMapsUrl(text: string): string | null {
  const candidates = text.match(/(https?:\/\/|maps\.app\.goo\.gl\/)[^\s<>"]+/gi) ?? [];
  for (const raw of candidates) {
    const trimmed = raw.replace(/[.,;)\]。，、）」』]+$/, '');
    const href = /^https?:/i.test(trimmed) ? trimmed : `https://${trimmed}`;
    let url: URL;
    try {
      url = new URL(href);
    } catch {
      continue;
    }
    const host = url.hostname.toLowerCase();
    const google = /^(www\.|maps\.)?google\.(com|co\.[a-z]{2}|com\.[a-z]{2}|[a-z]{2})$/.test(host);
    if (
      (host === 'maps.app.goo.gl' && url.pathname.length > 1) ||
      (host === 'goo.gl' && url.pathname.startsWith('/maps/')) ||
      (google && (host.startsWith('maps.') || url.pathname.startsWith('/maps')))
    ) {
      return href;
    }
  }
  return null;
}

// 一次最多 20 個網址；回傳順序與輸入相同，認不出的位置為 null
export async function resolveUrls(urls: string[], apiKey: string): Promise<(string | null)[]> {
  return retry(async () => {
    const res = await fetch(RESOLVE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': apiKey },
      body: JSON.stringify({ urls }),
    });
    if (!res.ok) {
      const err: any = new Error(`網址轉換失敗(HTTP ${res.status})`);
      err.fatal = res.status === 403 || res.status === 400;
      throw err;
    }
    const json = await res.json();
    return urls.map((_, i) => json.entities?.[i]?.place?.split('/').pop() || null);
  });
}
