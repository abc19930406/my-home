// 由身份資料推出「畫面上能做什麼」。這裡只決定顯示哪些按鈕，真正的權限一律由資料庫 RLS 把關。

export interface TripPermission {
  trip_id: string;
  can_edit_itinerary?: boolean | null;
  can_edit_wishlist?: boolean | null;
}

export interface IdentityInput {
  userId: string | null; // null = 沒登入
  email: string | null;
  adminEmail: string;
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
}

export const GUEST: Identity = { userId: null, email: null, role: 'guest', isAdmin: false, editableTripIds: [] };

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
  return { userId: input.userId, email: input.email, role, isAdmin, editableTripIds };
}

export function canEditTrip(identity: Identity, tripId: string | null | undefined): boolean {
  if (identity.isAdmin) return true;
  return !!tripId && identity.editableTripIds.includes(String(tripId));
}
