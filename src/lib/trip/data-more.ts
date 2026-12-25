// 「更多」分頁的 Supabase 讀寫。和 data.ts 一樣，每個寫入都核對受影響筆數。
import { client, expect } from './data';
import type { CopyResult } from './give-rules';
import type { Collaborator } from './types';

export async function listCollaborators(tripId: string): Promise<Collaborator[]> {
  const { data, error } = await client().from('trip_collaborators').select('*').eq('trip_id', tripId).order('created_at', { ascending: true });
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function insertCollaborator(row: Partial<Collaborator>): Promise<Collaborator> {
  return expect<Collaborator>(await client().from('trip_collaborators').insert([row]).select('*'), 1)[0];
}

export async function updateCollaborator(id: string, changes: Partial<Collaborator>): Promise<Collaborator> {
  return expect<Collaborator>(await client().from('trip_collaborators').update(changes).eq('id', id).select('*'), 1)[0];
}

export async function deleteCollaborator(id: string): Promise<void> {
  expect(await client().from('trip_collaborators').delete().eq('id', id).select('id'), 1);
}

// 刪行程前向資料庫重新查一次景點，不用畫面上可能過時的清單
export async function spotIdsOfTrip(tripId: string): Promise<string[]> {
  const ids: string[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await client().from('spots').select('id').eq('trip_id', tripId).order('id').range(from, from + 999);
    if (error) throw new Error(error.message);
    ids.push(...(data ?? []).map((s: { id: string }) => String(s.id)));
    if ((data ?? []).length < 1000) return ids;
  }
}

export async function deleteTrip(id: string): Promise<void> {
  expect(await client().from('trips').delete().eq('id', id).select('id'), 1);
}

// ---- 複製給朋友(FRIEND_TRIP_SPEC 4.3)，權限都由資料庫的函式把關 ----

export interface Friend {
  email: string; // 小寫
  name: string; // 沒有顯示名稱就是 Email
}
export async function listFriends(): Promise<Friend[]> {
  const { data, error } = await client().from('allowed_users').select('email, display_name');
  if (error) throw new Error(error.message);
  return ((data ?? []) as { email: string | null; display_name: string | null }[])
    .filter((p) => p.email)
    .map((p) => ({ email: p.email!.trim().toLowerCase(), name: p.display_name?.trim() || p.email! }))
    .sort((a, b) => a.name.localeCompare(b.name, 'zh-Hant'));
}

export async function listReceivers(tripId: string): Promise<string[]> {
  const { data, error } = await client().rpc('copy_trip_receivers', { p_source: tripId });
  if (error) throw new Error(error.message);
  return ((data ?? []) as { email: string }[]).map((r) => r.email);
}

export interface CopyOptions {
  add?: boolean; // 給過的人只補上新的景點
  onlyMust?: boolean;
  days?: boolean;
  routes?: boolean;
  notes?: boolean;
  picks?: boolean;
  ids?: string[] | null;
}
// 全部成功或全部不動。沒有錯誤代碼是連線中斷，這時不確定資料庫做了沒，不可自動重送
export async function copyTrip(tripId: string, emails: string[], o: CopyOptions): Promise<CopyResult[]> {
  const { data, error } = await client().rpc('copy_trip', {
    p_source: tripId,
    p_emails: emails,
    p_add_to_existing: !!o.add,
    p_only_must: !!o.onlyMust,
    p_days: o.days ?? true,
    p_routes: o.routes ?? true,
    p_notes: o.notes ?? true,
    p_mark_picks: o.picks ?? true,
    p_spot_ids: o.ids ?? null,
  });
  if (error) throw new Error(error.code ? error.message : '連線中斷，不確定有沒有送到。請先看有沒有多一份，再決定要不要重來');
  if (!data || data.length !== emails.length) throw new Error('資料庫沒有回報結果，請先看有沒有多一份');
  return data;
}

export async function undoCopy(batch: string): Promise<void> {
  const { error } = await client().rpc('undo_copy_trip', { p_batch: batch });
  if (error) throw new Error(error.message);
}

// ---- 單筆資料表：優惠券、地鐵圖、分類、類型、國家 ----

export async function insertRow<T>(table: string, row: object): Promise<T> {
  return expect<T>(await client().from(table).insert([row]).select('*'), 1)[0];
}

export async function updateRow<T>(table: string, id: unknown, changes: object): Promise<T> {
  return expect<T>(await client().from(table).update(changes).eq('id', id).select('*'), 1)[0];
}

export async function deleteRow(table: string, id: unknown): Promise<void> {
  expect(await client().from(table).delete().eq('id', id).select('id'), 1);
}

export async function listWhere<T = { id: string }>(table: string, column: string, value: unknown): Promise<T[]> {
  const { data, error } = await client().from(table).select('*').eq(column, value);
  if (error) throw new Error(error.message);
  return (data ?? []) as T[];
}
