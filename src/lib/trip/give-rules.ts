// 複製給朋友的純函式(FRIEND_TRIP_SPEC 2.4)。會給哪些景點要和資料庫的 copy_trip 同一套規則，畫面上的數字才會一致。
import type { DaySpot, Spot, TripDay } from './types.ts';

// 資料庫一次最多 20 位。每份約要 0.3 秒，選 10 位以內才離逾時夠遠
export const MAX_FRIENDS = 10;
export const UNDO_MINUTES = 10;

export interface GiveChoice {
  ids?: Set<string> | null; // 只給這幾個景點
  onlyMust?: boolean;
  days?: boolean; // 一起給天數時，排在固定時間的點也要給，否則那幾站會是空的
}

export function spotsToGive(tripId: unknown, data: { spots: Spot[]; days: TripDay[]; daySpots: DaySpot[] }, must: Set<string>, choice: GiveChoice = {}): Spot[] {
  const open = data.spots.filter((s) => String(s.trip_id) === String(tripId) && !s.is_private);
  if (choice.ids) return open.filter((s) => choice.ids!.has(String(s.id)));
  if (!choice.onlyMust) return open;
  const dayIds = new Set(data.days.filter((d) => String(d.trip_id) === String(tripId)).map((d) => String(d.id)));
  const fixed = new Set(choice.days ? data.daySpots.filter((x) => x.spot_id != null && dayIds.has(String(x.day_id))).map((x) => String(x.spot_id)) : []);
  return open.filter((s) => must.has(String(s.id)) || fixed.has(String(s.id)));
}

export interface CopyResult {
  email: string;
  trip_id: string;
  is_new: boolean;
  spot_count: number;
  day_count: number;
  batch: string | null;
}

export const resultText = (name: string, r: CopyResult): string =>
  !r.is_new
    ? `${name}：${r.spot_count ? `補了 ${r.spot_count} 個景點` : '沒有新的景點要補'}`
    : `${name}：拿到 ${r.spot_count} 個景點${r.day_count ? `、${r.day_count} 天安排` : ''}`;

export const giveMessage = (tripName: string, whole: boolean, url: string): string =>
  `${whole ? `我把「${tripName}」的行程和想去的地方給你了` : `我把「${tripName}」裡的幾個景點給你了`}，可以隨意改，不會影響我的。\n用 Safari 或 Chrome 打開，再用 Google 登入：\n${url}`;
