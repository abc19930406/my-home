// 站長的 AI 助手面板。問的是目前看的行程；它動過資料後重新讀一次。
// 登入憑證由 trip.astro 傳進來(全頁唯一呼叫 getSession 的地方)。
import { closeSheets, openSheet } from './sheet';
import { isHostTrip } from './own-trip';
import { state, trip } from './store';
import { $, actions, esc, icon, linkify } from './ui';
import { offlineBlocked, refresh } from './write';

const MAX_HISTORY = 20;
let token = '';
export const setAccessToken = (next: string) => (token = next);

let messages: { role: 'user' | 'assistant'; content: string }[] = [];
let sending = false;
let error = '';
let panel: HTMLElement | null = null;

function paint() {
  if (!panel?.isConnected) return;
  const bubbles = messages.map((m) => `<div class="ta-msg ${m.role === 'user' ? 'ta-mine' : ''}">${linkify(m.content)}</div>`).join('');
  $('[data-slot="chat"]', panel)!.innerHTML =
    bubbles +
    (sending ? '<div class="ta-msg ta-muted" role="status">想一下…</div>' : '') +
    (error ? `<p class="ta-err" role="alert">${esc(error)}</p>` : '');
  $<HTMLButtonElement>('[data-role="send"]', panel)!.disabled = sending;
  const scroller = $('.ta-sc', panel)!;
  scroller.scrollTop = scroller.scrollHeight;
}

async function send(text: string) {
  error = '';
  messages = [...messages, { role: 'user' as const, content: text }].slice(-MAX_HISTORY);
  if (messages[0].role !== 'user') messages = messages.slice(1);
  sending = true;
  paint();
  let changed = false;
  try {
    const res = await fetch('/api/ai-assistant', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ messages, tripId: state.tripId }),
    });
    const data = await res.json().catch(() => ({}));
    changed = !!data.changed;
    if (res.ok) messages.push({ role: 'assistant', content: data.reply || '(無回應內容)' });
    else if (res.status === 401) error = '僅管理員可使用 AI 助手，請確認登入狀態';
    else if (res.status === 504) error = 'AI 助手回應逾時，請稍後再試';
    else error = 'AI 助手暫時無法回應，請稍後再試';
  } catch {
    // 不知道伺服器做到哪裡了，重讀一次比較保險
    changed = true;
    error = 'AI 助手暫時無法回應，請確認網路連線';
  }
  if (changed) await refresh().catch(() => {});
  sending = false;
  paint();
}

actions.ai = () => {
  if (!state.identity.isAdmin || !state.tripId || !isHostTrip(trip()) || offlineBlocked()) return;
  // 先收掉其他面板：AI 刪掉景點時，底下的詳情面板關閉會把這個面板一起帶走
  closeSheets();
  openSheet({
    side: true,
    view: () => ({
      title: 'AI 助手',
      body: `<p class="ta-sub ta-mb">問的是「${esc(trip()?.name)}」。可以請它加景點、排順序、記收藏；要刪景點它會先跟你確認。</p><div class="ta-chat" data-slot="chat"></div>`,
      footer: `<form class="ta-ask" data-role="ask"><label class="ta-fld"><input data-role="text" aria-label="要問的話" placeholder="輸入要問的話" autocomplete="off" enterkeyhint="send"></label><button type="submit" class="ta-main" data-role="send" aria-label="送出">${icon('send')}</button></form>`,
    }),
    mount: (el) => {
      panel = el;
      const input = $<HTMLInputElement>('[data-role="text"]', el)!;
      $('[data-role="ask"]', el)!.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = input.value.trim();
        if (!text || sending || offlineBlocked()) return;
        input.value = '';
        void send(text);
      });
      paint();
    },
  });
};
