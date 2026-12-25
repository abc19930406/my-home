// 個人標記(必去)的純函式。每個帳號各自一份；資料庫只給本人，站長另外讀得到全部。
import type { SpotMark } from './types.ts';

const same = (a: unknown, b: unknown) => String(a) === String(b);

export const myMark = (marks: SpotMark[] | null, spotId: unknown, userId: string | null): SpotMark | null =>
  (userId && marks?.find((m) => m.user_id === userId && same(m.spot_id, spotId))) || null;

export const myMustIds = (marks: SpotMark[] | null, userId: string | null): Set<string> =>
  new Set((marks ?? []).filter((m) => m.is_must && !!userId && m.user_id === userId).map((m) => String(m.spot_id)));

// 站長看的：還有誰也想去。沒有顯示名稱就用 Email 的 @ 前面
export const othersWhoWant = (marks: SpotMark[] | null, spotId: unknown, userId: string | null, friends: Record<string, string>): string[] =>
  (marks ?? [])
    .filter((m) => m.is_must && m.user_id !== userId && same(m.spot_id, spotId))
    .map((m) => friends[m.user_email.toLowerCase()] || m.user_email.split('@')[0]);
