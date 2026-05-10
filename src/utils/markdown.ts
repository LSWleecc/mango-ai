/**
 * ============================================================
 * Markdown 渲染工具模块
 * ============================================================
 * 基于 markdown-it + highlight.js 实现完整的 Markdown 渲染
 * 功能：标题、列表、表格、代码高亮、行号、复制按钮、链接、加粗等
 */
import MarkdownIt from 'markdown-it'
import hljs from 'highlight.js'

/**
 * markdown-it 实例（全局单例）
 * 配置：禁用 HTML 标签、启用换行转换、链接自动识别、排版优化
 */
const md = new MarkdownIt({
  html: false,       // 禁用原始 HTML 以防止 XSS
  breaks: true,      // 将 \n 转换为 <br>
  linkify: true,     // 自动识别链接
  typographer: true, // 排版优化（引号、破折号等）
  highlight(str: string, lang: string): string {
    // 识别语言，不支持的则降级为 plaintext
    const language = lang && hljs.getLanguage(lang) ? lang : 'plaintext'
    try {
      const highlighted = hljs.highlight(str, { language }).value
      return [
        `<pre class="code-block-wrapper"><div class="code-lang">${language}</div>`,
        `<button class="code-copy-btn" data-code="${escapeHtml(str)}">复制</button>`,
        `<code class="hljs language-${language}">${highlighted}</code></pre>`,
      ].join('')
    } catch {
      return `<pre class="code-block-wrapper"><code>${escapeHtml(str)}</code></pre>`
    }
  },
})

/**
 * HTML 特殊字符转义
 * 防止代码块内容中的特殊字符破坏页面结构
 */
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/**
 * 渲染 Markdown 文本为 HTML
 * @param content - 原始 Markdown 文本
 * @returns 渲染后的 HTML 字符串
 */
export function renderMarkdown(content: string): string {
  if (!content) return ''
  return md.render(content)
}

/**
 * 从文本中提取两个标记之间的内容
 * @param text - 原始文本
 * @param startTag - 起始标记
 * @param endTag - 结束标记
 * @returns extracted - 提取出的内容, remaining - 剩余文本
 */
export function extractContentBetween(
  text: string,
  startTag: string,
  endTag: string,
): { extracted: string; remaining: string } {
  const startIndex = text.indexOf(startTag)
  if (startIndex === -1) return { extracted: '', remaining: text }
  const contentStart = startIndex + startTag.length
  const endIndex = text.indexOf(endTag, contentStart)
  if (endIndex === -1) return { extracted: '', remaining: text }
  return {
    extracted: text.slice(contentStart, endIndex).trim(),
    remaining: (text.slice(0, startIndex) + text.slice(endIndex + endTag.length)).trim(),
  }
}
