// 由身份資料推出「畫面上能做什麼」。這裡只決定顯示哪些按鈕，真正的權限一律由資料庫 RLS 把關。
import { isMine, type OwnedTrip } from './own-trip.ts';

export interface TripPermission {
  trip_id: string;
  can_edit_itinerary?: boolean | null;
  can_edit_wishlist?: boolean | null;
}

export interface IdentityInput {
  userId: string | null; // null = 沒登入
  email: string | null;
  adminEmail: string;
  name?: string | null; // 朋友想買清單上顯示的名字
  allowed: boolean; // 在白名單 allowed_users
  tripPermissions: TripPermission[];
  countryIds: string[]; // country_collaborators
}

export type Role = 'guest' | 'admin' | 'editor' | 'shopper' | 'friend' | 'stranger';

export interface Identity {
  userId: string | null;
  email: string | null;
  role: Role;
  isAdmin: boolean;
  editableTripIds: string[];
  name: string;
  allowed: boolean;
  wishTripIds: string[]; // 可以標這趟收藏想買的行程
  countryIds: string[]; // 可以新增收藏的國家
  tripIds: string[]; // 有任何協作授權的行程，可以標這趟的必去
}

export const GUEST: Identity = { userId: null, email: null, role: 'guest', isAdmin: false, editableTripIds: [], name: '', allowed: false, wishTripIds: [], countryIds: [], tripIds: [] };

export function resolveIdentity(input: IdentityInput): Identity {
  if (!input.userId) return GUEST;
  const isAdmin = !!input.adminEmail && input.email === input.adminEmail;
  const editableTripIds = isAdmin ? [] : input.tripPermissions.filter((p) => p.can_edit_itinerary).map((p) => String(p.trip_id));
  // 放行條件：白名單、行程協作者、國家協作者任一項。都不符合是 stranger(可繼續瀏覽，不強制登出)
  const role: Role = isAdmin
    ? 'admin'
    : editableTripIds.length
      ? 'editor'
      : input.countryIds.length
        ? 'shopper'
        : input.allowed || input.tripPermissions.length
          ? 'friend'
          : 'stranger';
  const wishTripIds = isAdmin ? [] : input.tripPermissions.filter((p) => p.can_edit_wishlist).map((p) => String(p.trip_id));
  return {
    userId: input.userId, email: input.email, role, isAdmin, editableTripIds,
    name: input.name || input.email || '',
    allowed: input.allowed,
    wishTripIds,
    countryIds: input.countryIds.map(String),
    tripIds: input.tripPermissions.map((p) => String(p.trip_id)),
  };
}

// ---- 收藏(TRIP_REDESIGN_SPEC 第 7 章；資料庫端是 can_wishlist_item 與 japan_items 的寫入政策) ----

interface ItemOwner {
  country_id?: string | null;
  trip_id?: string | null;
  created_by?: string | null;
}

export function canWish(identity: Identity, item: ItemOwner): boolean {
  if (!identity.userId) return false;
  if (identity.isAdmin || identity.allowed || identity.countryIds.includes(String(item.country_id))) return true;
  return !!item.trip_id && identity.wishTripIds.includes(String(item.trip_id));
}

export function canAddItem(identity: Identity, countryId: unknown): boolean {
  if (identity.isAdmin) return true;
  return !!countryId && identity.countryIds.includes(String(countryId));
}

export function canEditItem(identity: Identity, item: ItemOwner): boolean {
  if (identity.isAdmin) return true;
  return canAddItem(identity, item.country_id) && !!item.created_by && item.created_by === identity.userId;
}

// 朋友自己的行程只有本人能改，站長也不行(資料庫端是 can_edit_trip)。被移出名單後只能看
export function canEditTrip(identity: Identity, trip: OwnedTrip | null | undefined): boolean {
  if (trip?.owner_email) return identity.allowed && isMine(identity, trip);
  return identity.isAdmin || (!!trip && identity.editableTripIds.includes(String(trip.id)));
}

// 名稱、出發日、刪除、分享：站長對自己的行程、朋友對自己的行程。協作者不行
export const canOwnTrip = (identity: Identity, trip: OwnedTrip | null | undefined): boolean =>
  trip?.owner_email ? canEditTrip(identity, trip) : identity.isAdmin;

// ---- 必去(ZONE_SPEC 第 5 章；資料庫端是 can_mark_spot) ----

export interface MarkTrip extends OwnedTrip {
  country_id?: string | null;
}

// 這一趟的景點能不能標
export function canMarkIn(identity: Identity, trip: MarkTrip | null): boolean {
  if (!identity.userId) return false;
  if (trip?.owner_email) return canEditTrip(identity, trip);
  if (identity.isAdmin || identity.allowed) return true;
  return !!trip && (identity.tripIds.includes(String(trip.id)) || (!!trip.country_id && identity.countryIds.includes(String(trip.country_id))));
}

// 去過記在自己那一份(5.1)：能標的人裡，不能編輯這一趟的。可編輯的人共用景點上的紀錄，不能標的人只看
export const keepsOwnVisits = (identity: Identity, trip: MarkTrip | null): boolean =>
  canMarkIn(identity, trip) && !canEditTrip(identity, trip);

export const canMark = (identity: Identity, spot: { is_private?: boolean | null }, trip: MarkTrip | null): boolean =>
  canMarkIn(identity, trip) && (!spot.is_private || canEditTrip(identity, trip));
