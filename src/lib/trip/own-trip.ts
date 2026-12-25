// 行程的主人(FRIEND_TRIP_SPEC 第 3 章)。純函式：owner_email 空白是站長的行程，有信箱是那位朋友自己的。
import type { Identity } from './permissions.ts';

export interface OwnedTrip {
  id: unknown;
  owner_email?: string | null;
}

export const isHostTrip = (trip: Pick<OwnedTrip, 'owner_email'> | null | undefined): boolean => !trip?.owner_email;

export const isMine = (identity: Pick<Identity, 'email'>, trip: Pick<OwnedTrip, 'owner_email'> | null | undefined): boolean =>
  !!trip?.owner_email && trip.owner_email === identity.email?.toLowerCase();

// 景點只能在同一位主人的行程之間搬，重複提醒也只比對同一位主人的
export const sameOwner = (a: Pick<OwnedTrip, 'owner_email'> | null | undefined, b: Pick<OwnedTrip, 'owner_email'> | null | undefined): boolean =>
  (a?.owner_email || null) === (b?.owner_email || null);
