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
