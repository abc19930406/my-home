// 畫面字串的小工具與點擊分派。所有來自資料庫的文字進 innerHTML 前一律經過 esc。
import { escapeHtml } from '../escape-html';

export const esc = escapeHtml;
export const icon = (name: string, extra = '') => `<i class="ti ti-${name} ${extra}" aria-hidden="true"></i>`;

export const $ = <T extends HTMLElement = HTMLElement>(selector: string, root: ParentNode = document) =>
  root.querySelector<T>(selector);

// data-a="名稱" data-v="值" 的元素被點時呼叫 actions[名稱]
export type Action = (value: string, el: HTMLElement) => void;
export const actions: Record<string, Action> = {};

export const mustStar = '<i class="ti ti-star-filled ta-star" role="img" aria-label="必去"></i>';

export const externalLink = (href: string, cls: string, inner: string) =>
  `<a class="${cls}" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${inner}</a>`;

// 備註裡的 http/https 網址變成連結；先切段再逐段轉義
export function linkify(text: unknown): string {
  return String(text ?? '')
    .split(/(https?:\/\/[^\s<>"']+)/g)
    .map((part, i) => (i % 2 ? externalLink(part, '', esc(part.length > 40 ? `${part.slice(0, 38)}…` : part)) : esc(part)))
    .join('');
}

export const empty = (iconName: string, title: string, text: string, actionsHtml = '') =>
  `<div class="ta-empty">${icon(iconName)}<h3>${title}</h3><p>${text}</p>${actionsHtml}</div>`;

export const chip = (label: string, action: string, value: string, pressed: boolean) =>
  `<button type="button" class="ta-chip" data-a="${action}" data-v="${esc(value)}" aria-pressed="${pressed}">${label}</button>`;

// 清單式選單。item = [action, icon, 標題, 副標, 值]
export const menu = (items: (false | [string, string, string, string?, string?])[]) =>
  `<ul class="ta-menu">${items
    .filter((i): i is [string, string, string, string?, string?] => !!i)
    .map(
      ([action, iconName, label, sub, value]) =>
        `<li><button type="button" data-a="${action}" data-v="${esc(value ?? '')}">${icon(iconName)}<span>${label}${sub ? `<small>${sub}</small>` : ''}</span><span></span></button></li>`
    )
    .join('')}</ul>`;
