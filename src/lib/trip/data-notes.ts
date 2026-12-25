// 附件的上傳與刪除。注意事項放私人空間 trip_files，路徑是「行程 id/隨機檔名」，
// 能不能讀由資料庫的 can_read_trip_file 判斷，網址是臨時的，過期要重新產生。
// 地鐵圖的文件放公開空間 subway_files，只有站長能上傳和刪除，網址固定。
import { fileTypeOf } from '../photo-drop';
import { client } from './data';
import type { NoteFile } from './types';

const BUCKET = 'trip_files';
const SUBWAY_BUCKET = 'subway_files';
export const SIGNED_SECONDS = 3600;

async function upload(bucket: string, folder: string, file: File): Promise<NoteFile> {
  const { ext, type } = fileTypeOf(file)!; // 選檔時已經擋掉不支援的格式
  const path = `${folder}${crypto.randomUUID()}.${ext}`;
  const { error } = await client().storage.from(bucket).upload(path, file, { contentType: type });
  if (error) throw new Error(error.message);
  return { path, name: file.name, type, size: file.size };
}

// 真的從空間刪掉。資料已經存好才呼叫，所以失敗不丟錯誤，只回報有沒有刪乾淨
async function remove(bucket: string, paths: string[]): Promise<boolean> {
  if (!paths.length) return true;
  try {
    const { data, error } = await client().storage.from(bucket).remove(paths);
    if (!error && data?.length === paths.length) return true;
    console.warn('附件沒有刪乾淨：', error?.message ?? `${data?.length ?? 0}/${paths.length}`);
  } catch (err) {
    console.warn('附件沒有刪乾淨：', err);
  }
  return false;
}

export const uploadNoteFile = (tripId: string, file: File) => upload(BUCKET, `${tripId}/`, file);
export const removeNoteFiles = (paths: string[]) => remove(BUCKET, paths);

// 整趟的附件一起清。先列出來再刪，前一次刪到一半也能接著做完
export async function clearNoteFiles(tripId: string): Promise<boolean> {
  const { data, error } = await client().storage.from(BUCKET).list(tripId, { limit: 1000 });
  if (error) console.warn('附件清單讀取失敗：', error.message);
  return !error && removeNoteFiles((data ?? []).map((f: { name: string }) => `${tripId}/${f.name}`));
}

export const uploadSubwayFile = (file: File) => upload(SUBWAY_BUCKET, '', file);
export const removeSubwayFiles = (paths: string[]) => remove(SUBWAY_BUCKET, paths);
export const subwayFileUrl = (path: string): string => client().storage.from(SUBWAY_BUCKET).getPublicUrl(path).data.publicUrl;

export async function signNoteFiles(paths: string[]): Promise<Record<string, string>> {
  const { data, error } = await client().storage.from(BUCKET).createSignedUrls(paths, SIGNED_SECONDS);
  if (error) throw new Error(error.message);
  return Object.fromEntries((data ?? []).filter((x: any) => x.path && x.signedUrl).map((x: any) => [x.path, x.signedUrl]));
}
