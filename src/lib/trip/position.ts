// 取得目前位置的唯一入口。只在使用者按下之後呼叫；座標只回傳給呼叫的人，不寫進資料庫、快取、網址或記錄。
import type { Fix } from './here';

export type PositionError = 'denied' | 'failed' | 'unsupported';

const TIMEOUT = 10 * 1000;

// again：已經給過權限的重抓。手機剛從背景回來時偶爾完全不回應，另外計時；第一次可能正在問權限，不可計時
export function getPosition(again = false): Promise<Fix> {
  return new Promise((resolve, reject: (reason: PositionError) => void) => {
    if (!navigator.geolocation) return reject('unsupported');
    if (again) setTimeout(() => reject('failed'), TIMEOUT + 2000);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ at: { lat: coords.latitude, lng: coords.longitude }, accuracy: coords.accuracy }),
      (error) => reject(error.code === error.PERMISSION_DENIED ? 'denied' : 'failed'),
      { enableHighAccuracy: true, timeout: TIMEOUT }
    );
  });
}
