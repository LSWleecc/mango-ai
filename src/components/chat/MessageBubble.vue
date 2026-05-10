/**
 * MessageBubble.vue — 单条消息气泡组件
 * 渲染用户/AI 对话气泡，含：
 *   - Markdown 渲染（代码高亮 + 复制按钮）
 *   - 思考过程折叠面板（思考模式专属）
 *   - 附件缩略图预览
 *   - 流式光标动画
 *   - 错误状态展示
 *   - 消息操作按钮（复制、删除、重新生成、追问）
 * 遵循 template → script setup → style 三段式规范
 */
<template>
  <div
    :id="`msg-${message.id}`"
    class="message-bubble"
    :class="[message.role, `status-${message.status}`]"
  >
    <!-- 头像区 -->
    <div class="message-avatar">
      <div v-if="message.role === 'user'" class="avatar user-avatar">
        <SvgIcon name="user" :size="18" />
      </div>
      <div v-else class="avatar ai-avatar">
        <SvgIcon name="ai-logo" :size="18" />
      </div>
    </div>

    <!-- 消息主体 + 操作按钮 -->
    <div class="message-main">
      <!-- 消息主体（@click 通过事件委托处理代码复制） -->
      <div class="message-body" @click="handleCopyCode">
        <!-- 消息头部：角色名 + 时间 + 状态标识 -->
        <div class="message-header">
          <span class="message-role">
            {{ message.role === 'user' ? '你' : 'Mangoo AI' }}
          </span>
          <span class="message-time">{{ formatTime(message.timestamp) }}</span>
          <span v-if="message.status === 'error'" class="error-badge">请求失败</span>
        </div>

        <!-- 思考过程面板（思考模式下显示） -->
        <div v-if="message.reasoningContent" class="thinking-panel">
          <button
            class="thinking-toggle"
            @click="thinkingCollapsed = !thinkingCollapsed"
          >
            <SvgIcon
              name="chevron-right"
              :size="16"
              :class="{ rotated: !thinkingCollapsed }"
            />
            <span>思考过程</span>
            <span v-if="message.status === 'streaming'" class="thinking-indicator">
              思考中...
            </span>
          </button>
          <div v-show="!thinkingCollapsed" class="thinking-content">
            {{ message.reasoningContent }}
          </div>
        </div>

        <!-- 附件缩略图区 -->
        <div v-if="message.attachments && message.attachments.length > 0" class="attachment-preview-row">
          <div
            v-for="att in message.attachments"
            :key="att.id"
            class="attachment-thumb"
          >
            <img v-if="att.type.startsWith('image/')" :src="att.previewUrl" :alt="att.name" />
            <div v-else class="file-thumb">
              <SvgIcon name="file" :size="24" />
            </div>
            <span class="att-name">{{ att.name }}</span>
          </div>
        </div>

        <!-- Markdown 渲染区 -->
        <div class="message-content markdown-body" v-html="renderedContent" />

        <!-- 流式输出光标动画 -->
        <div v-if="message.status === 'streaming'" class="streaming-cursor">
          <span class="cursor-dot" />
        </div>

        <!-- 错误信息展示 -->
        <div v-if="message.status === 'error'" class="error-message">
          请求失败：{{ message.content || '未知错误，请检查 API 配置后重试' }}
        </div>
      </div>

      <!-- 操作按钮栏（仅在完成状态显示） -->
      <div v-if="message.status === 'done'" class="message-actions">
        <!-- 用户消息操作：复制、删除 -->
        <template v-if="message.role === 'user'">
          <button class="action-btn" title="复制" @click="handleCopyMessage">
            <SvgIcon name="copy" :size="14" />
          </button>
          <button class="action-btn danger" title="删除" @click="emit('delete-message', message.id)">
            <SvgIcon name="trash" :size="14" />
          </button>
        </template>

        <!-- AI 消息操作：复制、删除、重新生成、追问 -->
        <template v-else>
          <button class="action-btn" title="复制" @click="handleCopyMessage">
            <SvgIcon name="copy" :size="14" />
          </button>
          <button class="action-btn danger" title="删除" @click="emit('delete-message', message.id)">
            <SvgIcon name="trash" :size="14" />
          </button>
          <button class="action-btn" title="重新生成" @click="emit('regenerate-message', message.id)">
            <SvgIcon name="refresh" :size="14" />
          </button>
          <button class="action-btn" title="追问" @click="emit('follow-up', message.id)">
            <SvgIcon name="chat" :size="14" />
          </button>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * MessageBubble 组件逻辑
 * - 将 message.content 实时渲染为 Markdown HTML
 * - 为代码块中的"复制"按钮绑定事件
 * - 管理思考面板折叠状态
 * - 向上 emit 消息操作事件
 */
import { ref, watch } from 'vue'
import type { Message } from '../../types'
import { renderMarkdown } from '../../utils/markdown'
import SvgIcon from '../icons/SvgIcon.vue'

/** 组件属性：要渲染的消息对象 */
const props = defineProps<{
  message: Message
}>()

/** 组件事件 */
const emit = defineEmits<{
  (e: 'copy-message', messageId: string): void
  (e: 'delete-message', messageId: string): void
  (e: 'regenerate-message', messageId: string): void
  (e: 'follow-up', messageId: string): void
}>()

/** 渲染后的 Markdown HTML */
const renderedContent = ref('')

/** 思考面板是否折叠（true = 折叠, false = 展开） */
const thinkingCollapsed = ref(false)

/** 消息内容变化时重新渲染 Markdown */
function updateRendered(): void {
  renderedContent.value = renderMarkdown(props.message.content)
}

watch(() => props.message.content, updateRendered, { immediate: true })

/**
 * 代码复制按钮点击处理（事件委托）
 * 通过模板 @click 绑定在 .message-body 上实现委托，
 * 这样流式输出过程中动态新增的代码块复制按钮也能正常响应点击。
 * @param event - 点击事件
 */
function handleCopyCode(event: Event): void {
  const target = event.target as HTMLElement
  if (!target.classList.contains('code-copy-btn')) return
  const code = target.getAttribute('data-code')
  if (!code) return
  navigator.clipboard.writeText(code).then(() => {
    target.textContent = '已复制'
    setTimeout(() => { target.textContent = '复制' }, 2000)
  }).catch(() => {
    target.textContent = '复制失败'
    setTimeout(() => { target.textContent = '复制' }, 2000)
  })
}

/** 复制整条消息内容 */
function handleCopyMessage(): void {
  navigator.clipboard.writeText(props.message.content).catch(() => {
    // silently fail
  })
}

/**
 * 格式化时间戳为 HH:MM 格式
 * @param ts - 毫秒时间戳
 */
function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
  })
}
</script>

<style lang="less" scoped>
// ===================== 气泡容器 =====================

.message-bubble {
  display: flex;
  gap: 12px;
  padding: 20px 24px;
  animation: fadeIn 0.2s ease;

  &.user {
    flex-direction: row-reverse;
    background: var(--msg-user-bg);
  }

  &.assistant {
    background: var(--msg-ai-bg);
  }
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(4px); }
  to { opacity: 1; transform: translateY(0); }
}

// ===================== 头像 =====================

.message-avatar {
  flex-shrink: 0;
}

.avatar {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.user-avatar {
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: #fff;
}

.ai-avatar {
  background: linear-gradient(135deg, var(--accent-color), #06b6d4);
  color: #fff;
}

// ===================== 消息主体 =====================

.message-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.user .message-main {
  align-items: flex-end;
}

.message-body {
  min-width: 0;
}

.message-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}

.user .message-header {
  flex-direction: row-reverse;
}

.message-role {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
}

.message-time {
  font-size: 11px;
  color: var(--text-tertiary);
}

.error-badge {
  font-size: 11px;
  color: #ef4444;
  background: #fee2e2;
  padding: 1px 6px;
  border-radius: 4px;
}

// ===================== 思考面板 =====================

.thinking-panel {
  margin-bottom: 12px;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  overflow: hidden;
}

.thinking-toggle {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  padding: 8px 12px;
  border: none;
  cursor: pointer;
  background: var(--hover-bg);
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 500;
  transition: background 0.15s;

  &:hover {
    background: var(--active-bg);
  }

  .svg-icon {
    transition: transform 0.2s;

    &.rotated {
      transform: rotate(90deg);
    }
  }
}

.thinking-indicator {
  margin-left: auto;
  color: var(--accent-color);
  font-size: 11px;
}

.thinking-content {
  padding: 12px;
  font-size: 12px;
  line-height: 1.6;
  color: var(--text-secondary);
  white-space: pre-wrap;
  word-break: break-word;
  max-height: 260px;
  overflow-y: auto;
  border-top: 1px solid var(--border-color);
  background: var(--msg-ai-bg);
}

// ===================== 附件缩略图 =====================

.attachment-preview-row {
  display: flex;
  gap: 8px;
  margin-bottom: 10px;
  flex-wrap: wrap;
}

.attachment-thumb {
  position: relative;
  width: 64px;
  height: 64px;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid var(--border-color);
  background: var(--hover-bg);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
}

.file-thumb {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-tertiary);
}

.att-name {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  font-size: 9px;
  padding: 2px 4px;
  background: rgba(0, 0, 0, 0.6);
  color: #fff;
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

// ===================== 操作按钮栏 =====================

.message-actions {
  display: flex;
  gap: 4px;
  margin-top: 8px;
  opacity: 0;
  transition: opacity 0.15s;
}

.message-bubble:hover .message-actions {
  opacity: 1;
}

.action-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 6px;
  border: none;
  cursor: pointer;
  color: var(--text-tertiary);
  background: transparent;
  transition: all 0.15s;

  &:hover {
    background: var(--hover-bg);
    color: var(--text-secondary);
  }

  &.danger:hover {
    background: #fee2e2;
    color: #ef4444;
  }
}

// ===================== 流式光标 =====================

.streaming-cursor {
  display: inline-block;
  margin-left: 2px;
  vertical-align: middle;
}

.cursor-dot {
  display: inline-block;
  width: 6px;
  height: 14px;
  background: var(--accent-color);
  border-radius: 2px;
  animation: blink 0.8s infinite;
}

@keyframes blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.2; }
}

// ===================== 错误提示 =====================

.error-message {
  margin-top: 8px;
  padding: 8px 12px;
  border-radius: 6px;
  background: #fef2f2;
  color: #dc2626;
  font-size: 12px;
  border: 1px solid #fecaca;
}

// ===================== 响应式 =====================

@media (max-width: 768px) {
  .message-bubble {
    padding: 14px 16px;
  }
}
</style>

<!-- ==================== 全局样式（Markdown 渲染） ==================== -->
<style lang="less">
/**
 * Markdown 渲染全局样式
 * 注意：使用不加 scoped 的 <style> 块，因为内容通过 v-html 注入
 * 覆盖 markdown-it 输出的默认样式
 */

.message-content.markdown-body {
  font-size: 14px;
  line-height: 1.75;
  color: var(--text-primary);
  word-break: break-word;

  // 标题
  h1, h2, h3, h4 {
    margin: 16px 0 8px;
    font-weight: 600;
    line-height: 1.4;
    color: var(--text-primary);
  }

  h1 { font-size: 1.4em; }
  h2 { font-size: 1.25em; }
  h3 { font-size: 1.1em; }

  p {
    margin: 8px 0;
  }

  // 列表
  ul, ol {
    padding-left: 20px;
    margin: 8px 0;
  }

  li {
    margin: 4px 0;
  }

  // 表格
  table {
    width: 100%;
    border-collapse: collapse;
    margin: 12px 0;
    font-size: 13px;
  }

  th, td {
    border: 1px solid var(--border-color);
    padding: 8px 12px;
    text-align: left;
  }

  th {
    background: var(--hover-bg);
    font-weight: 600;
  }

  // 引用块
  blockquote {
    border-left: 3px solid var(--accent-color);
    margin: 10px 0;
    padding: 6px 14px;
    color: var(--text-secondary);
    background: var(--hover-bg);
    border-radius: 0 6px 6px 0;
  }

  // 链接
  a {
    color: var(--accent-color);
    text-decoration: none;

    &:hover {
      text-decoration: underline;
    }
  }

  strong {
    font-weight: 600;
  }

  // ==================== 代码块 ====================

  .code-block-wrapper {
    position: relative;
    margin: 12px 0;
    border-radius: 8px;
    overflow: hidden;
    background: #1e1e2e;
  }

  .code-lang {
    position: absolute;
    top: 0;
    left: 0;
    padding: 4px 10px;
    font-size: 11px;
    color: #a6adc8;
    background: rgba(255, 255, 255, 0.05);
    border-radius: 0 0 6px 0;
    z-index: 1;
  }

  .code-copy-btn {
    position: absolute;
    top: 4px;
    right: 4px;
    padding: 3px 10px;
    font-size: 11px;
    color: #a6adc8;
    background: rgba(255, 255, 255, 0.08);
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 4px;
    cursor: pointer;
    z-index: 1;
    transition: all 0.15s;

    &:hover {
      background: rgba(255, 255, 255, 0.16);
      color: #fff;
    }
  }

  pre {
    margin: 0;
    padding: 40px 16px 16px;
    overflow-x: auto;
    font-size: 13px;
    line-height: 1.6;
  }

  pre code {
    font-family: 'JetBrains Mono', 'Fira Code', 'Cascadia Code', 'Consolas', monospace;
    background: none !important;
    padding: 0 !important;
  }

  // 行内代码
  code {
    font-family: 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
    font-size: 0.9em;
    padding: 2px 6px;
    border-radius: 4px;
    background: var(--inline-code-bg);
  }

  // 分隔线
  hr {
    border: none;
    border-top: 1px solid var(--border-color);
    margin: 16px 0;
  }

  // 图片
  img {
    max-width: 100%;
    border-radius: 8px;
    margin: 8px 0;
  }
}
</style>
