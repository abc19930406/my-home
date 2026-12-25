// 個人標記(必去、去過)的純函式。每個帳號各自一份；資料庫只給本人，站長另外讀得到全部。
import { canEditTrip, keepsOwnVisits, type Identity, type MarkTrip } from './permissions.ts';
import type { Spot, SpotMark } from './types.ts';

const same = (a: unknown, b: unknown) => String(a) === String(b);

export const myMarks = (marks: SpotMark[] | null, userId: string | null): Map<string, SpotMark> =>
  new Map((marks ?? []).filter((m) => !!userId && m.user_id === userId).map((m) => [String(m.spot_id), m]));

// 這個人的去過是不是記在自己那一份(ZONE_SPEC 5.1)。權限被收回後，自己標過的仍看得到、可以清掉
export const tracksOwn = (identity: Identity, spot: Pick<Spot, 'trip_id'>, trip: MarkTrip | null, mine: SpotMark | null): boolean =>
  !canEditTrip(identity, spot.trip_id) && (keepsOwnVisits(identity, trip) || !!mine?.visited_at);

// 這個人看到的去過沒。沒讀到個人標記時當成想去，不拿站長的紀錄頂替
export const statusFor = (own: boolean, spot: Pick<Spot, 'status'>, mine: SpotMark | null): 'want' | 'visited' =>
  (own ? mine?.visited_at : spot.status === 'visited') ? 'visited' : 'want';

export const myMustIds = (marks: SpotMark[] | null, userId: string | null): Set<string> =>
  new Set((marks ?? []).filter((m) => m.is_must && !!userId && m.user_id === userId).map((m) => String(m.spot_id)));

// 站長看的：還有誰也想去。沒有顯示名稱就用 Email 的 @ 前面
export const othersWhoWant = (marks: SpotMark[] | null, spotId: unknown, userId: string | null, friends: Record<string, string>): string[] =>
  (marks ?? [])
    .filter((m) => m.is_must && m.user_id !== userId && same(m.spot_id, spotId))
    .map((m) => friends[m.user_email.toLowerCase()] || m.user_email.split('@')[0]);
