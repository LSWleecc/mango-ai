/**
 * ============================================================
 * localStorage 数据持久化工具模块
 * ============================================================
 * 负责对话列表、激活会话ID、用户设置 的存取操作
 * 统一处理 JSON 序列化/反序列化及异常兜底
 */
import type { Conversation, Settings } from '../types'

/** localStorage 键名常量 */
const CONVERSATIONS_KEY = 'deepseek_conversations'
const SETTINGS_KEY = 'deepseek_settings'
const ACTIVE_CONVERSATION_KEY = 'deepseek_active_conversation'

/**
 * 从 localStorage 加载对话列表
 * 解析失败时返回空数组作为兜底
 */
export function loadConversations(): Conversation[] {
  try {
    const raw = localStorage.getItem(CONVERSATIONS_KEY)
    return raw ? (JSON.parse(raw) as Conversation[]) : []
  } catch {
    return []
  }
}

/**
 * 将对话列表写入 localStorage
 * @param conversations - 要持久化的对话数组
 */
export function saveConversations(conversations: Conversation[]): void {
  localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(conversations))
}

/**
 * 读取上次激活的对话 ID
 * @returns 对话 ID 或 null
 */
export function loadActiveConversationId(): string | null {
  return localStorage.getItem(ACTIVE_CONVERSATION_KEY)
}

/**
 * 保存当前激活的对话 ID
 * @param id - 对话 ID，传 null 则清除记录
 */
export function saveActiveConversationId(id: string | null): void {
  if (id) {
    localStorage.setItem(ACTIVE_CONVERSATION_KEY, id)
  } else {
    localStorage.removeItem(ACTIVE_CONVERSATION_KEY)
  }
}

/**
 * 加载用户全局设置
 * 读取失败或首次使用时返回安全默认值
 * @returns 用户设置对象
 */
export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (raw) return JSON.parse(raw) as Settings
  } catch {
    /* 解析失败，回退到默认配置 */
  }
  return {
    apiKey: '',
    baseURL: 'https://api.deepseek.com',
    modelName: 'deepseek-chat',
    thinkingModelName: 'deepseek-reasoner',
    theme: 'light',
    maxTokens: 4096,
    temperature: 0.7,
  }
}

/**
 * 持久化保存用户设置
 * @param settings - 完整的 Settings 对象
 */
export function saveSettings(settings: Settings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
}

/**
 * 生成全局唯一的短 ID
 * 基于时间戳 + 随机字符串，避免碰撞
 * @returns 唯一 ID 字符串
 */
export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 9)
}
