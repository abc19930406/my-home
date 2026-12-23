// 把純文字轉成安全的 HTML 字串，元素內容與屬性值兩種脈絡皆可用(引號一併轉義，
// 否則欄位值裡的一個雙引號就能跳出屬性、注入新屬性)。換行原樣保留，顯示端搭配 white-space: pre-wrap
export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// 外部連結只放行 http/https；其他(javascript:、data: 等)回傳空字串，呼叫端應略過該連結。
// 回傳值放進 HTML 時仍須再經 escapeHtml()
export function safeHttpUrl(value: unknown): string {
  const url = String(value ?? '').trim();
  return /^https?:\/\//i.test(url) ? url : '';
}
