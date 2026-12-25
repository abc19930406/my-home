// 行程的主人(FRIEND_TRIP_SPEC 第 3 章)。純函式：owner_email 空白是站長的行程，有信箱是那位朋友自己的。
import { initialSelection } from '../trip-order.ts';
import type { Identity } from './permissions.ts';
import type { Data, Trip } from './types.ts';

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

// 站長給的：copy_batch 只有站長給的才有，朋友自己複製的沒有
export const isGiven = (trip: Pick<Trip, 'owner_email' | 'copy_batch'> | null | undefined): boolean => !isHostTrip(trip) && !!trip?.copy_batch;

export const ONLY_ME = '網站上只有你看得到';
// 「誰看得到」的說明：站長的行程用原本的文字，朋友自己的一律只有本人
export const whoSees = (trip: Pick<OwnedTrip, 'owner_email'> | null | undefined, hostText: string): string => (isHostTrip(trip) ? hostText : ONLY_ME);

// 朋友名單上的人可以開自己的行程；站長的一律是公開行程
export const canStartOwn = (identity: Pick<Identity, 'email' | 'isAdmin' | 'allowed'>): boolean => identity.allowed && !identity.isAdmin && !!identity.email;

// 網址沒指定時先開哪一趟：還沒打開過的「站長給的」 → 上次開的 → 自己最新的一趟 → 站長的預設行程。
// own 是「有自己的行程可看」的人，其他人維持站長的預設行程
export function tripToOpen(own: boolean, trips: Trip[], countries: Data['countries'], last: string | null, opened: string[] = []): string | null {
  if (own) {
    const newestFirst = trips.filter((t) => !isHostTrip(t)).sort((a, b) => String(b.created_at ?? '').localeCompare(String(a.created_at ?? '')));
    const gift = newestFirst.find((t) => isGiven(t) && !opened.includes(String(t.id)));
    if (gift) return String(gift.id);
    const before = trips.find((t) => String(t.id) === last);
    if (before) return String(before.id);
    if (newestFirst.length) return String(newestFirst[0].id);
  }
  const { tripId } = initialSelection(trips, countries);
  return tripId == null ? null : String(tripId);
}

// 拿掉某些行程和底下的全部資料(離線備存用)
export function withoutTrips(data: Data, gone: (trip: Trip) => boolean): Data {
  const out = new Set(data.trips.filter(gone).map((t) => String(t.id)));
  if (!out.size) return data;
  const stays = (row: { trip_id?: unknown }) => !out.has(String(row.trip_id));
  const days = data.days.filter(stays);
  const spots = data.spots.filter(stays);
  const dayIds = new Set(days.map((d) => String(d.id)));
  const spotIds = new Set(spots.map((s) => String(s.id)));
  return {
    ...data,
    trips: data.trips.filter((t) => !out.has(String(t.id))),
    days,
    spots,
    daySpots: data.daySpots.filter((x) => dayIds.has(String(x.day_id))),
    routes: data.routes.filter((r) => spotIds.has(String(r.origin_spot_id)) && spotIds.has(String(r.destination_spot_id))),
    schedules: Object.fromEntries(Object.entries(data.schedules).filter(([id]) => !out.has(id))),
    notes: data.notes?.filter(stays) ?? null,
    resources: data.resources && { ...data.resources, tripCategories: data.resources.tripCategories.filter(stays) },
  };
}
