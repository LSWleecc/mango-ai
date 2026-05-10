/**
 * InputArea.vue — 底部输入区域（豆包 AI 风格）
 * 功能：
 *   - 文本输入（Enter 发送 / Shift+Enter 换行）
 *   - 附件上传（图片/文档，拖拽选择，Base64 编码，进度条）
 *   - 发送 / 停止生成 / 重新生成 按钮
 *   - 核心 SSE 流式请求逻辑
 * 遵循 template → script setup → style 三段式规范
 */
<template>
  <div class="input-area">
    <!-- 附件预览栏 -->
    <div v-if="attachments.length > 0" class="attachment-bar">
      <div
        v-for="att in attachments"
        :key="att.id"
        class="attachment-chip"
      >
        <!-- 缩略图 -->
        <div class="att-preview">
          <img v-if="att.previewUrl" :src="att.previewUrl" :alt="att.name" />
          <SvgIcon v-else name="file" :size="16" />
        </div>
        <!-- 文件信息 -->
        <span class="att-info">
          <span class="att-name">{{ att.name }}</span>
          <span class="att-size">{{ formatSize(att.size) }}</span>
        </span>
        <!-- 上传进度条 -->
        <div v-if="att.uploadProgress < 100" class="upload-progress">
          <div class="progress-fill" :style="{ width: att.uploadProgress + '%' }" />
        </div>
        <!-- 删除按钮 -->
        <button class="att-remove" @click="removeAttachment(att.id)">
          <SvgIcon name="close" :size="12" />
        </button>
      </div>
    </div>

    <!-- 输入框容器：文本区 + 底部工具栏一体化 -->
    <div class="input-box" :class="{ focused: isFocused }">
      <!-- 隐藏的文件选择器 -->
      <input
        ref="fileInputRef"
        type="file"
        multiple
        hidden
        :accept="ALLOWED_TYPES.join(',')"
        @change="handleFileChange"
      />

      <!-- 文本输入区 -->
      <textarea
        ref="textareaRef"
        v-model="inputText"
        class="input-textarea"
        placeholder="输入消息，Enter 发送，Shift+Enter 换行"
        :disabled="chatStore.isGenerating"
        @keydown="handleKeydown"
        @focus="isFocused = true"
        @blur="isFocused = false"
      />

      <!-- 底部工具栏（内嵌在输入框底部） -->
      <div class="input-toolbar">
        <!-- 左侧：上传按钮 -->
        <el-tooltip content="上传文件 (图片/文档)" placement="top">
          <button class="toolbar-btn upload-btn" @click="triggerFileUpload">
            <SvgIcon name="attach" :size="18" />
          </button>
        </el-tooltip>

        <!-- 右侧：操作按钮组 -->
        <div class="toolbar-actions">
          <!-- 生成中：显示停止按钮 -->
          <template v-if="chatStore.isGenerating">
            <el-tooltip content="停止生成" placement="top">
              <button class="toolbar-btn stop-btn" @click="handleStop">
                <SvgIcon name="stop" :size="18" />
              </button>
            </el-tooltip>
          </template>

          <!-- 非生成中：重新生成 + 发送 -->
          <template v-else>
            <el-tooltip v-if="chatStore.activeMessages.length > 0" content="重新生成" placement="top">
              <button class="toolbar-btn regenerate-btn" @click="handleRegenerate" :disabled="!canSend">
                <SvgIcon name="refresh" :size="16" />
              </button>
            </el-tooltip>

            <el-tooltip content="发送 (Enter)" placement="top">
              <button
                class="toolbar-btn send-btn"
                :class="{ active: canSend }"
                :disabled="!canSend"
                @click="handleSend"
              >
                <SvgIcon name="send" :size="18" />
              </button>
            </el-tooltip>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * InputArea 组件逻辑
 * - 文本输入管理
 * - 附件上传/删除（FileReader → Base64 + 进度条）
 * - SSE 流式发送核心流程
 * - 停止生成 / 重新生成
 */
import { ref, computed, watch, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import type { Attachment } from '../../types'
import { useChatStore } from '../../stores/chat'
import { useSettingsStore } from '../../stores/settings'
import { streamChat, cancelCurrentStream } from '../../utils/stream'
import { generateId } from '../../utils/storage'
import SvgIcon from '../icons/SvgIcon.vue'

/** 单个文件最大上传限制：20MB */
const MAX_FILE_SIZE = 20 * 1024 * 1024

/** 允许上传的 MIME 类型列表 */
const ALLOWED_TYPES = [
  'image/png', 'image/jpeg', 'image/gif', 'image/webp',
  'text/plain', 'application/pdf', 'application/json',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/markdown', 'text/csv',
]

const chatStore = useChatStore()
const settingsStore = useSettingsStore()

/** 输入的文本内容 */
const inputText = ref('')

/** 待发送的附件列表 */
const attachments = ref<Attachment[]>([])

/** 隐藏的文件选择器 DOM 引用 */
const fileInputRef = ref<HTMLInputElement | null>(null)

/** 文本输入框 DOM 引用 */
const textareaRef = ref<HTMLTextAreaElement | null>(null)

/** 输入框是否获得焦点 */
const isFocused = ref(false)

/** 计算属性：是否可以发送（有内容 且 非生成中） */
const canSend = computed(() => {
  return (inputText.value.trim().length > 0 || attachments.value.length > 0)
    && !chatStore.isGenerating
})

/**
 * 键盘事件处理
 * Enter 发送消息，Shift+Enter 换行
 */
function handleKeydown(event: KeyboardEvent): void {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault()
    handleSend()
  }
}

/** 触发隐藏的文件选择器点击 */
function triggerFileUpload(): void {
  fileInputRef.value?.click()
}

/**
 * 文件选择变更处理
 * 逐个校验文件类型和大小，通过后进入 Base64 编码流程
 */
function handleFileChange(event: Event): void {
  const input = event.target as HTMLInputElement
  const files = input.files
  if (!files) return

  for (let i = 0; i < files.length; i++) {
    const file = files[i]
    if (!ALLOWED_TYPES.includes(file.type)) {
      ElMessage.warning(`不支持的文件类型: ${file.name}`)
      continue
    }
    if (file.size > MAX_FILE_SIZE) {
      ElMessage.warning(`文件过大 (最大 20MB): ${file.name}`)
      continue
    }
    addAttachment(file)
  }
  input.value = ''
}

/**
 * 添加附件：创建 Attachment 对象，通过 FileReader 读取为 Base64
 * @param file - 用户选择的文件
 */
function addAttachment(file: File): void {
  const id = generateId()
  const attachment: Attachment = {
    id,
    name: file.name,
    type: file.type,
    size: file.size,
    base64: '',
    previewUrl: '',
    uploadProgress: 0,
  }
  attachments.value.push(attachment)

  const reader = new FileReader()
  reader.onprogress = (e) => {
    if (e.lengthComputable) {
      attachment.uploadProgress = Math.round((e.loaded / e.total) * 100)
    }
  }
  reader.onload = () => {
    const result = reader.result as string
    attachment.base64 = result.split(',')[1] || result
    attachment.previewUrl = attachment.type.startsWith('image/') ? result : ''
    attachment.uploadProgress = 100
  }
  reader.onerror = () => {
    ElMessage.error(`文件读取失败: ${file.name}`)
    removeAttachment(id)
  }
  reader.readAsDataURL(file)
}

/**
 * 从附件列表移除指定附件
 * @param id - 附件 ID
 */
function removeAttachment(id: string): void {
  const index = attachments.value.findIndex((a) => a.id === id)
  if (index !== -1) {
    attachments.value.splice(index, 1)
  }
}

/**
 * 格式化文件大小为可读字符串
 * @param bytes - 文件字节数
 */
function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes}B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)}MB`
}

/**
 * 核心发送逻辑
 * 1. 校验 API Key 配置
 * 2. 添加用户消息到对话
 * 3. 创建空的 assistant 消息（streaming 状态）
 * 4. 发起 SSE 流式请求，逐 delta 更新 assistant 消息
 * 5. 请求完成或出错后更新状态
 */
async function handleSend(): Promise<void> {
  if (!canSend.value) return
  if (!settingsStore.isConfigured) {
    ElMessage.warning('请先在设置中配置 API Key')
    return
  }

  const userContent = inputText.value.trim()
  const userAttachments = [...attachments.value]

  inputText.value = ''
  attachments.value = []

  chatStore.addMessage({
    role: 'user',
    content: userContent,
    attachments: userAttachments,
  })

  const assistantMsg = chatStore.addMessage({
    role: 'assistant',
    content: '',
    status: 'streaming',
  })

  chatStore.isGenerating = true

  try {
    const model = chatStore.chatMode === 'thinking'
      ? settingsStore.thinkingModelName
      : settingsStore.modelName

    const apiMessages = chatStore.getMessagesForAPI()

    // API 要求消息序列必须以 user 结尾，过滤尾部无对应 user 的 assistant 消息
    const filteredMessages = apiMessages.filter((m, idx, arr) => {
      if (m.role === 'assistant' && (idx === arr.length - 1 || arr[idx + 1]?.role !== 'user')) {
        return idx === arr.length - 1
      }
      return true
    })

    // 创建 SSE 流式生成器
    const generator = streamChat(
      settingsStore.apiKey,
      settingsStore.baseURL,
      model,
      filteredMessages,
      settingsStore.maxTokens,
      settingsStore.temperature,
    )

    // 逐 token 消费流式响应
    for await (const delta of generator) {
      // 思考内容增量（思考模式专属）
      if (delta.reasoning_content) {
        chatStore.updateMessage(assistantMsg.id, {
          reasoningContent: (assistantMsg.reasoningContent || '') + delta.reasoning_content,
        })
      }
      // 普通文本内容增量
      if (delta.content) {
        chatStore.updateMessage(assistantMsg.id, {
          content: assistantMsg.content + delta.content,
        })
      }
    }

    // 流结束后的状态收尾
    if (assistantMsg.content.length === 0 && assistantMsg.reasoningContent.length === 0) {
      chatStore.updateMessage(assistantMsg.id, {
        content: '模型返回了空响应，请重试。',
        status: 'done',
      })
    } else {
      chatStore.updateMessage(assistantMsg.id, { status: 'done' })
    }
  } catch (error: unknown) {
    const err = error as Error & { name?: string }
    if (err.name === 'AbortError') {
      // 用户主动中止流：有内容则保留，无内容则删除空回复
      if (assistantMsg.content || assistantMsg.reasoningContent) {
        chatStore.updateMessage(assistantMsg.id, { status: 'done' })
      } else {
        chatStore.removeLastAssistantMessage()
      }
    } else {
      // 网络错误 / API 错误：将错误信息展示在消息气泡中
      chatStore.updateMessage(assistantMsg.id, {
        content: err.message || '请求失败',
        status: 'error',
      })
    }
  } finally {
    chatStore.isGenerating = false
  }
}

/** 中止当前流式生成 */
function handleStop(): void {
  cancelCurrentStream()
  chatStore.isGenerating = false
  chatStore.updateLastAssistantMessage({ status: 'done' })
}

/** 重新生成：移除上次 AI 回复后重新发送 */
function handleRegenerate(): void {
  cancelCurrentStream()
  chatStore.removeLastAssistantMessage()
  chatStore.isGenerating = false
  handleSend()
}

/** 切换对话时清空输入区 */
watch(
  () => chatStore.activeConversationId,
  () => {
    inputText.value = ''
    attachments.value = []
  },
)

/** 聚焦输入框（由外部通过 ref 调用） */
function focusInput(): void {
  nextTick(() => {
    textareaRef.value?.focus()
  })
}

/** 重新生成指定 AI 消息：移除该消息后重新发送 */
function regenerateFromMessage(messageId: string): void {
  cancelCurrentStream()
  const conv = chatStore.activeConversation
  if (!conv) return
  const index = conv.messages.findIndex((m) => m.id === messageId)
  if (index === -1) return
  // 移除该消息及之后的所有消息
  conv.messages.splice(index)
  conv.updatedAt = Date.now()
  chatStore.persist()
  chatStore.isGenerating = false
  handleSend()
}

defineExpose({
  focusInput,
  regenerateFromMessage,
  handleRegenerate,
})
</script>

<style lang="less" scoped>
.input-area {
  border-top: 1px solid var(--border-color);
  background: var(--main-bg);
  padding: 12px 20px 16px;
}

// ===================== 附件预览栏 =====================

.attachment-bar {
  display: flex;
  gap: 8px;
  margin-bottom: 10px;
  flex-wrap: wrap;
}

.attachment-chip {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 28px 6px 8px;
  border-radius: 8px;
  background: var(--hover-bg);
  border: 1px solid var(--border-color);
  max-width: 220px;
}

.att-preview {
  width: 36px;
  height: 36px;
  border-radius: 6px;
  overflow: hidden;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--active-bg);
  color: var(--text-tertiary);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
}

.att-info {
  display: flex;
  flex-direction: column;
  min-width: 0;

  .att-name {
    font-size: 11px;
    color: var(--text-primary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .att-size {
    font-size: 10px;
    color: var(--text-tertiary);
  }
}

.upload-progress {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: var(--border-color);
  border-radius: 0 0 8px 8px;
  overflow: hidden;

  .progress-fill {
    height: 100%;
    background: var(--accent-color);
    transition: width 0.2s;
  }
}

.att-remove {
  position: absolute;
  top: 4px;
  right: 4px;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  border: none;
  cursor: pointer;
  background: rgba(0, 0, 0, 0.4);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.15s;

  &:hover {
    background: rgba(239, 68, 68, 0.8);
  }
}

// ===================== 输入框容器（一体化设计） =====================

.input-box {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--border-color);
  border-radius: 16px;
  background: var(--input-bg);
  transition: border-color 0.2s, box-shadow 0.2s;
  overflow: hidden;

  &.focused {
    border-color: var(--accent-color);
    box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.08);
  }
}

// ===================== 文本输入区 =====================

.input-textarea {
  width: 100%;
  resize: none;
  padding: 14px 16px 8px;
  font-size: 14px;
  line-height: 1.6;
  font-family: inherit;
  color: var(--text-primary);
  background: transparent;
  border: none;
  outline: none;
  min-height: 72px;
  max-height: 200px;

  &:disabled {
    opacity: 0.5;
  }

  &::placeholder {
    color: var(--text-tertiary);
  }
}

// ===================== 底部工具栏（内嵌） =====================

.input-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 10px 10px;
}

.toolbar-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-left: auto;
}

.toolbar-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: 8px;
  border: none;
  cursor: pointer;
  transition: all 0.15s;
  background: transparent;
  color: var(--text-tertiary);

  &:hover {
    background: var(--hover-bg);
  }

  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
}

// 上传按钮
.upload-btn {
  &:hover {
    color: var(--accent-color);
  }
}

// 发送按钮
.send-btn {
  &.active {
    background: var(--accent-color);
    color: #fff;

    &:hover {
      background: var(--accent-hover);
    }
  }
}

// 停止按钮
.stop-btn {
  background: #fee2e2;
  color: #ef4444;

  &:hover {
    background: #fecaca;
  }
}

// 重新生成按钮
.regenerate-btn {
  &:hover:not(:disabled) {
    color: var(--accent-color);
  }
}

// ===================== 响应式 =====================

@media (max-width: 768px) {
  .input-area {
    padding: 10px 12px 12px;
  }

  .input-textarea {
    min-height: 60px;
  }
}
</style>
