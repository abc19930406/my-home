// 「更多」分頁(TRIP_REDESIGN_SPEC 4.11)：沒有內容又不能改的項目不顯示。
import { state, trip } from './store';
import { esc, menu } from './ui';
import type { Frame } from './view-spots';

type MenuItem = false | [string, string, string, string?, string?];

const section = (title: string, items: MenuItem[]) =>
  items.some(Boolean) ? `<h3 class="ta-h3 ta-mb">${title}</h3>${menu(items)}` : '';

export function renderMore(frame: Frame) {
  const { identity } = state;
  const admin = identity.isAdmin;
  const t = trip();
  const note = t?.note?.trim();
  const sections = [
    t
      ? section(esc(`${t.emoji || '🧳'} ${t.name}`), [
          (admin || !!note) && ['trip-note', 'notes', '注意事項', note ? esc(note.split('\n')[0]) : '簽證、保險、集合時間都可以放'],
          admin && ['trip-settings', 'settings', '行程設定', '名稱、出發日、協作者'],
        ])
      : '',
    admin ? section('整個網站共用', [['trips', 'arrows-sort', '行程順序與預設行程', '決定打開頁面先看到哪一趟']]) : '',
    section('帳號', [
      identity.userId ? ['account', 'user', '你的帳號', '查看權限或登出'] : ['login', 'login', '登入', '朋友登入後可以標記想買的東西'],
    ]),
  ];
  frame.panel.innerHTML = `<div class="ta-pad ta-more">${sections.join('')}</div>`;
}
