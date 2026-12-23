// 「更多」分頁的 Supabase 讀寫。和 data.ts 一樣，每個寫入都核對受影響筆數。
import { client, expect } from './data';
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
