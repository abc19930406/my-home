// 注意事項的附件：私人儲存空間 trip_files，路徑是「行程 id/隨機檔名」。
// 能不能讀由資料庫的 can_read_trip_file 判斷；網址是臨時的，過期要重新產生。
import { fileTypeOf } from '../photo-drop';
import { client } from './data';
import type { NoteFile } from './types';

const BUCKET = 'trip_files';
export const SIGNED_SECONDS = 3600;

export async function uploadNoteFile(tripId: string, file: File): Promise<NoteFile> {
  const { ext, type } = fileTypeOf(file)!; // 選檔時已經擋掉不支援的格式
  const path = `${tripId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await client().storage.from(BUCKET).upload(path, file, { contentType: type });
  if (error) throw new Error(error.message);
  return { path, name: file.name, type, size: file.size };
}

// 真的從空間刪掉。資料已經存好才呼叫，所以失敗不丟錯誤，只回報有沒有刪乾淨
export async function removeNoteFiles(paths: string[]): Promise<boolean> {
  if (!paths.length) return true;
  try {
    const { data, error } = await client().storage.from(BUCKET).remove(paths);
    if (!error && data?.length === paths.length) return true;
    console.warn('附件沒有刪乾淨：', error?.message ?? `${data?.length ?? 0}/${paths.length}`);
  } catch (err) {
    console.warn('附件沒有刪乾淨：', err);
  }
  return false;
}

export async function signNoteFiles(paths: string[]): Promise<Record<string, string>> {
  const { data, error } = await client().storage.from(BUCKET).createSignedUrls(paths, SIGNED_SECONDS);
  if (error) throw new Error(error.message);
  return Object.fromEntries((data ?? []).filter((x: any) => x.path && x.signedUrl).map((x: any) => [x.path, x.signedUrl]));
}
