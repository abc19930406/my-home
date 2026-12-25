// 「更多」分頁(TRIP_REDESIGN_SPEC 4.11)：沒有內容又不能改的項目不顯示。
import { notesOf } from './notes';
import { orphanSpots } from './manage';
import { routesByPair, updatedText } from './more';
import { canStartOwn, isHostTrip } from './own-trip';
import { canOwnTrip } from './permissions';
import { canEdit, spotsOf, state, trip } from './store';
import { esc, menu } from './ui';
import type { Frame } from './view-spots';

type MenuItem = false | [string, string, string, string?, string?];

const section = (title: string, items: MenuItem[]) =>
  items.some(Boolean) ? `<h3 class="ta-h3 ta-mb">${title}</h3>${menu(items)}` : '';

export function renderMore(frame: Frame) {
  const { identity } = state;
  const admin = identity.isAdmin;
  const t = trip();
  const notes = notesOf(t?.id).map((n) => n.title).join('、');
  const { resources } = state.data;
  const saved = t ? routesByPair(state.data.routes, new Set(spotsOf(t.id).map((s) => String(s.id)))).reduce((n, p) => n + p.routes.length, 0) : 0;
  const count = (n: number) => (n ? `${n} 張` : '還沒加入');
  const orphans = orphanSpots().length;
  const sections = [
    menu([['refresh', 'refresh', '重新整理', updatedText(state.loadedAt)]]),
    t
      ? section(esc(`${t.emoji || '🧳'} ${t.name}`), [
          (canEdit() || !!notes) && ['trip-note', 'notes', '注意事項', !state.data.notes ? '讀取失敗' : notes ? esc(notes) : '保險、機票、集合時間，可附圖片和文件'],
          ['transit', 'route', '交通方式', saved ? `存了 ${saved} 種走法` : '查兩個景點之間怎麼走'],
          (admin || !!resources?.coupons.length) && ['coupons', 'ticket', '優惠券', resources ? count(resources.coupons.length) : '讀取失敗'],
          (admin || !!resources?.maps.length) && ['subway', 'map-2', '地鐵圖', resources ? count(resources.maps.length) : '讀取失敗'],
          admin && isHostTrip(t) && ['give', 'send', '複製給朋友', '他會有自己的一份，之後各改各的'],
          isHostTrip(t) && canStartOwn(identity) && ['self-copy', 'copy', '複製成我的行程', '變成你自己的一份，可以隨意改'],
          canOwnTrip(identity, t) && ['trip-settings', 'settings', '行程設定', isHostTrip(t) ? '名稱、出發日、協作者' : '名稱、出發日、要不要給站長看'],
        ])
      : '',
    admin
      ? section('整個網站共用', [
          ['trips', 'arrows-sort', '行程順序與預設行程', '決定打開頁面先看到哪一趟'],
          ['countries', 'world', '國家與收藏協作者', '誰可以在哪個國家新增收藏'],
          !!t && ['zones', 'circle-dashed', '商圈', '新增、改名、調整範圍'],
          ['types', 'category', '景點類型', '類型、子類型、連鎖店'],
          ['categories', 'tags', '收藏分類', '分類、探索日本是否公開'],
          ['import-page', 'upload', '匯入 Google 地圖收藏', '到匯入頁面'],
          !!t && isHostTrip(t) && ['ai', 'sparkles', 'AI 助手', '問行程、請它幫忙加景點'],
          orphans > 0 && ['orphans', 'map-pin-off', '沒有歸屬的景點', `${orphans} 個`],
        ])
      : '',
    section('帳號', [
      identity.userId ? ['account', 'user', '你的帳號', '查看權限或登出'] : ['login', 'login', '登入', '朋友登入後可以標記想買的東西'],
    ]),
  ];
  frame.panel.innerHTML = `<div class="ta-pad ta-more">${sections.join('')}</div>`;
}
