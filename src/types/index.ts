/**
 * ============================================================
 * 全局类型定义 (TypeScript Interfaces & Types)
 * ============================================================
 * 涵盖：对话、消息、附件、设置、DeepSeek API 请求/响应结构
 * 严格类型定义，禁止 any，确保类型安全
 */

/** 附件元数据 */
export interface Attachment {
  /** 附件唯一标识 */
  id: string
  /** 原始文件名 */
  name: string
  /** MIME 类型，如 image/png */
  type: string
  /** 文件大小（字节） */
  size: number
  /** Base64 编码后的文件数据 */
  base64: string
  /** 图片预览 URL（DataURL），非图片则为空字符串 */
  previewUrl: string
  /** 上传进度百分比 (0-100) */
  uploadProgress: number
}

/** 单条消息（对话中的一轮交互） */
export interface Message {
  /** 消息唯一标识 */
  id: string
  /** 消息发送者角色 */
  role: 'user' | 'assistant' | 'system'
  /** 消息正文内容 */
  content: string
  /** 思考过程内容（思考模式下模型返回的推理链） */
  reasoningContent: string
  /** 随消息附带的上传附件列表 */
  attachments: Attachment[]
  /** 消息创建时间戳（毫秒） */
  timestamp: number
  /** 消息当前状态 */
  status: 'pending' | 'streaming' | 'done' | 'error'
}

/** 对话模式类型 */
export type ChatMode = 'quick' | 'thinking'

/** 一个完整的对话会话 */
export interface Conversation {
  /** 对话唯一标识 */
  id: string
  /** 对话标题（默认为"新对话"，发送首条消息后自动截取） */
  title: string
  /** 对话包含的所有消息 */
  messages: Message[]
  /** 该对话使用的对话模式 */
  mode: ChatMode
  /** 对话创建时间戳 */
  createdAt: number
  /** 对话最后更新时间戳 */
  updatedAt: number
}

/** 用户全局设置 */
export interface Settings {
  /** DeepSeek API Key */
  apiKey: string
  /** API 请求基础地址 */
  baseURL: string
  /** 快速模式使用的模型名称（如 deepseek-chat） */
  modelName: string
  /** 思考模式使用的模型名称（如 deepseek-reasoner） */
  thinkingModelName: string
  /** UI 主题模式 */
  theme: 'light' | 'dark'
  /** 单次请求最大生成 Token 数 */
  maxTokens: number
  /** 生成随机性参数 (0-2) */
  temperature: number
}

// ==================== DeepSeek API 相关类型 ====================

/** DeepSeek API 消息格式（content 可以是字符串或多模态内容数组） */
export interface DeepSeekMessage {
  role: 'user' | 'assistant' | 'system'
  content: string | DeepSeekContentPart[]
}

/** 多模态消息中的单一部分（文本或图片） */
export interface DeepSeekContentPart {
  type: 'text' | 'image_url'
  text?: string
  image_url?: { url: string }
}

/** SSE 流式响应的顶层 JSON 对象 */
export interface DeepSeekChunk {
  id: string
  object: string
  created: number
  model: string
  choices: DeepSeekChoice[]
}

/** 流式响应中的 choice 对象 */
export interface DeepSeekChoice {
  index: number
  delta: DeepSeekDelta
  finish_reason: 'stop' | 'length' | null
}

/** 流式响应中的增量 delta 对象（逐 token 返回） */
export interface DeepSeekDelta {
  /** 首次响应时包含 */
  role?: string
  /** 普通内容增量 */
  content?: string
  /** 思考/推理内容增量（思考模式专属） */
  reasoning_content?: string
}

/** DeepSeek API 错误响应结构 */
export interface DeepSeekStreamError {
  message: string
  type: string
  code: string
}
