/**
 * icons.ts — 图标路径定义
 * 所有 SVG 图标统一管理，每个图标包含 viewBox="0 0 24 24" 下的子元素 HTML
 * 默认属性：fill="none" stroke="currentColor" stroke-width="2"
 * 特殊属性在元素上自行声明（如 fill="currentColor" stroke="none"）
 */

export interface IconDef {
  /** SVG 子元素 HTML（不含 <svg> 包裹标签） */
  innerHTML: string
}

const icons: Record<string, IconDef> = {
  'ai-logo': {
    innerHTML:
      '<path d="M12 2L2 7l10 5 10-5-10-5z"/>' +
      '<path d="M2 17l10 5 10-5"/>' +
      '<path d="M2 12l10 5 10-5"/>',
  },

  user: {
    innerHTML:
      '<path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/>' +
      '<circle cx="12" cy="7" r="4"/>',
  },

  sun: {
    innerHTML:
      '<circle cx="12" cy="12" r="5"/>' +
      '<line x1="12" y1="1" x2="12" y2="3"/>' +
      '<line x1="12" y1="21" x2="12" y2="23"/>' +
      '<line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>' +
      '<line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>' +
      '<line x1="1" y1="12" x2="3" y2="12"/>' +
      '<line x1="21" y1="12" x2="23" y2="12"/>' +
      '<line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>' +
      '<line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>',
  },

  moon: {
    innerHTML: '<path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/>',
  },

  activity: {
    innerHTML: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
  },

  clock: {
    innerHTML:
      '<circle cx="12" cy="12" r="10"/>' +
      '<path d="M12 6v6l4 2"/>',
  },

  file: {
    innerHTML:
      '<path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>' +
      '<polyline points="14 2 14 8 20 8"/>',
  },

  'chevron-down': {
    innerHTML: '<polyline points="6 9 12 15 18 9"/>',
  },

  plus: {
    innerHTML:
      '<line x1="12" y1="5" x2="12" y2="19"/>' +
      '<line x1="5" y1="12" x2="19" y2="12"/>',
  },

  chat: {
    innerHTML: '<path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>',
  },

  dots: {
    // 实心圆点，使用 fill 而非 stroke
    innerHTML:
      '<circle cx="12" cy="5" r="2" fill="currentColor" stroke="none"/>' +
      '<circle cx="12" cy="12" r="2" fill="currentColor" stroke="none"/>' +
      '<circle cx="12" cy="19" r="2" fill="currentColor" stroke="none"/>',
  },

  edit: {
    innerHTML:
      '<path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>' +
      '<path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>',
  },

  trash: {
    innerHTML:
      '<polyline points="3 6 5 6 21 6"/>' +
      '<path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>',
  },

  settings: {
    innerHTML:
      '<circle cx="12" cy="12" r="3"/>' +
      '<path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/>',
  },

  'chevron-right': {
    innerHTML: '<polyline points="9 18 15 12 9 6"/>',
  },

  copy: {
    innerHTML:
      '<rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>' +
      '<path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>',
  },

  refresh: {
    innerHTML:
      '<polyline points="23 4 23 10 17 10"/>' +
      '<path d="M20.49 15a9 9 0 11-2.12-9.36L23 10"/>',
  },

  close: {
    innerHTML:
      '<line x1="18" y1="6" x2="6" y2="18"/>' +
      '<line x1="6" y1="6" x2="18" y2="18"/>',
  },

  attach: {
    innerHTML:
      '<path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48"/>',
  },

  stop: {
    // 实心矩形，使用 fill 而非 stroke
    innerHTML: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none"/>',
  },

  send: {
    innerHTML:
      '<line x1="22" y1="2" x2="11" y2="13"/>' +
      '<polygon points="22 2 15 22 11 13 2 9 22 2"/>',
  },
}

export default icons
