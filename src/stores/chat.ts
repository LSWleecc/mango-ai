/**
 * ============================================================
 * Pinia Store — 对话核心状态管理
 * ============================================================
 * 管理：对话列表、激活对话、消息增删改、模式切换、流式状态
 * 所有变更自动持久化到 localStorage，支持操作回滚
 */
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Conversation, Message, ChatMode } from '../types'
import {
  loadConversations,
  saveConversations,
  loadActiveConversationId,
  saveActiveConversationId,
  generateId,
} from '../utils/storage'

export const useChatStore = defineStore('chat', () => {
  /** 所有对话列表（从 localStorage 恢复） */
  const conversations = ref<Conversation[]>(loadConversations())

  /** 当前激活的对话 ID */
  const activeConversationId = ref<string | null>(loadActiveConversationId())

  /** 当前全局对话模式 */
  const chatMode = ref<ChatMode>('quick')

  /** 是否正在生成 AI 回复 */
  const isGenerating = ref(false)

  /** 流式请求取消函数引用（保留备用于外部控制） */
  const abortStream = ref<(() => void) | null>(null)

  // ===================== 计算属性 =====================

  /** 当前激活的完整对话对象 */
  const activeConversation = computed(() =>
    conversations.value.find((c) => c.id === activeConversationId.value) ?? null,
  )

  /** 当前激活对话的所有消息 */
  const activeMessages = computed(() => activeConversation.value?.messages ?? [])

  /** 按最后更新时间排序的对话列表（最新在前） */
  const sortedConversations = computed(() =>
    [...conversations.value].sort((a, b) => b.updatedAt - a.updatedAt),
  )

  // ===================== 对话操作 =====================

  /**
   * 创建新对话
   * @param title - 对话标题，默认"新对话"
   * @returns 新创建的对话对象
   */
  function createConversation(title?: string): Conversation {
    const id = generateId()
    const now = Date.now()
    const conv: Conversation = {
      id,
      title: title || '新对话',
      messages: [],
      mode: chatMode.value,
      createdAt: now,
      updatedAt: now,
    }
    conversations.value.unshift(conv)
    activeConversationId.value = id
    persist()
    return conv
  }

  /**
   * 获取当前对话，不存在时自动创建
   * @returns 当前对话对象
   */
  function getOrCreateConversation(): Conversation {
    if (activeConversation.value) return activeConversation.value
    return createConversation()
  }

  /**
   * 删除指定对话
   * @param id - 对话 ID
   */
  function deleteConversation(id: string): void {
    const index = conversations.value.findIndex((c) => c.id === id)
    if (index === -1) return
    conversations.value.splice(index, 1)
    // 若删除的是当前激活对话，自动切换到第一个
    if (activeConversationId.value === id) {
      activeConversationId.value = conversations.value[0]?.id ?? null
    }
    persist()
  }

  /**
   * 重命名指定对话
   * @param id - 对话 ID
   * @param newTitle - 新标题
   */
  function renameConversation(id: string, newTitle: string): void {
    const conv = conversations.value.find((c) => c.id === id)
    if (!conv || !newTitle.trim()) return
    conv.title = newTitle.trim()
    persist()
  }

  /**
   * 删除当前对话中的指定消息
   * @param messageId - 消息 ID
   */
  function deleteMessage(messageId: string): void {
    const conv = activeConversation.value
    if (!conv) return
    const index = conv.messages.findIndex((m) => m.id === messageId)
    if (index === -1) return
    conv.messages.splice(index, 1)
    conv.updatedAt = Date.now()
    persist()
  }

  /**
   * 切换激活的对话
   * @param id - 目标对话 ID
   */
  function switchConversation(id: string): void {
    activeConversationId.value = id
    saveActiveConversationId(id)
  }

  /**
   * 设置全局对话模式（快速/思考）
   * @param mode - 目标模式
   */
  function setChatMode(mode: ChatMode): void {
    chatMode.value = mode
    if (activeConversation.value) {
      activeConversation.value.mode = mode
      persist()
    }
  }

  // ===================== 消息操作 =====================

  /**
   * 向当前对话添加一条消息
   * 首条消息自动截取前 30 字作为对话标题
   * @param message - 消息内容（不含自动生成字段）
   * @returns 创建的消息对象
   */
  function addMessage(
    message: Omit<Message, 'id' | 'timestamp' | 'attachments' | 'reasoningContent' | 'status'>
      & Partial<Pick<Message, 'attachments' | 'reasoningContent' | 'status'>>,
  ): Message {
    const conv = getOrCreateConversation()
    const msg: Message = {
      id: generateId(),
      role: message.role,
      content: message.content,
      reasoningContent: message.reasoningContent || '',
      attachments: message.attachments || [],
      timestamp: Date.now(),
      status: message.status || 'done',
    }
    conv.messages.push(msg)
    conv.updatedAt = Date.now()

    // 首条用户消息自动作为对话标题
    if (conv.messages.length === 1 && conv.title === '新对话') {
      const userContent = message.content.trim()
      conv.title = userContent.length > 30 ? userContent.slice(0, 30) + '...' : userContent
    }

    persist()
    return msg
  }

  /**
   * 更新指定消息的字段
   * @param messageId - 消息 ID
   * @param updates - 要更新的字段
   */
  function updateMessage(messageId: string, updates: Partial<Message>): void {
    const conv = activeConversation.value
    if (!conv) return
    const msg = conv.messages.find((m) => m.id === messageId)
    if (!msg) return
    Object.assign(msg, updates)
    conv.updatedAt = Date.now()
    persist()
  }

  /**
   * 更新最后一条 assistant 消息
   * 用于流式输出过程中的增量更新
   * @param updates - 要更新的字段
   */
  function updateLastAssistantMessage(updates: Partial<Message>): void {
    const conv = activeConversation.value
    if (!conv) return
    const assistantMsgs = conv.messages.filter((m) => m.role === 'assistant')
    if (assistantMsgs.length === 0) return
    const lastMsg = assistantMsgs[assistantMsgs.length - 1]
    Object.assign(lastMsg, updates)
    conv.updatedAt = Date.now()
    persist()
  }

  /**
   * 移除最后一条 assistant 消息
   * 用于重新生成或流式中断后清理空回复
   */
  function removeLastAssistantMessage(): void {
    const conv = activeConversation.value
    if (!conv) return
    for (let i = conv.messages.length - 1; i >= 0; i--) {
      if (conv.messages[i].role === 'assistant') {
        conv.messages.splice(i, 1)
        break
      }
    }
    persist()
  }

  /**
   * 构建发送给 API 的消息历史
   * 过滤掉流式中的消息，只保留已完成的和用户消息
   * @returns API 格式的消息数组
   */
  function getMessagesForAPI(): { role: 'user' | 'assistant' | 'system'; content: string }[] {
    const conv = activeConversation.value
    if (!conv) return []
    return conv.messages
      .filter((m) => m.status === 'done' || m.role === 'user')
      .map((m) => {
        let content = m.content
        // 附件信息拼接到消息内容中
        if (m.attachments && m.attachments.length > 0) {
          const attachmentTexts = m.attachments
            .map((att) => `[附件: ${att.name}]`)
            .join('\n')
          content = attachmentTexts + '\n' + content
        }
        return { role: m.role, content }
      })
  }

  /** 同步持久化所有对话数据 */
  function persist(): void {
    saveConversations(conversations.value)
    saveActiveConversationId(activeConversationId.value)
  }

  return {
    conversations,
    activeConversationId,
    chatMode,
    isGenerating,
    abortStream,
    activeConversation,
    activeMessages,
    sortedConversations,
    createConversation,
    getOrCreateConversation,
    deleteConversation,
    renameConversation,
    switchConversation,
    deleteMessage,
    setChatMode,
    addMessage,
    updateMessage,
    updateLastAssistantMessage,
    removeLastAssistantMessage,
    getMessagesForAPI,
    persist,
  }
})
