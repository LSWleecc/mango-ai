/**
 * ============================================================
 * SSE 流式请求工具模块
 * ============================================================
 * 封装对 DeepSeek OpenAI 兼容接口的 SSE 流式调用
 * 使用 AsyncGenerator 逐块 yield delta，支持 AbortController 终止
 */
import type { DeepSeekChunk, DeepSeekDelta } from '../types'

/**
 * 当前活跃的 AbortController 引用
 * 用于在需要时中断正在进行的流式请求
 */
let currentAbortController: AbortController | null = null

/**
 * 取消当前正在进行的 SSE 流式请求
 * 安全处理：无活跃请求时不做任何操作
 */
export function cancelCurrentStream(): void {
  if (currentAbortController) {
    currentAbortController.abort()
    currentAbortController = null
  }
}

/**
 * 发起 SSE 流式聊天请求（AsyncGenerator）
 *
 * @param apiKey - DeepSeek API Key
 * @param baseURL - API 基础地址（末尾斜杠会被自动去除）
 * @param model - 模型名称（deepseek-chat 或 deepseek-reasoner）
 * @param messages - 对话消息历史（不含当前流式回复）
 * @param maxTokens - 最大生成 Token 数
 * @param temperature - 生成随机度 (0-2)
 *
 * @yields DeepSeekDelta - 逐个 token 的增量内容
 * @throws Error - 网络错误、API 错误、鉴权失败等
 */
export async function* streamChat(
  apiKey: string,
  baseURL: string,
  model: string,
  messages: { role: 'user' | 'assistant' | 'system'; content: string }[],
  maxTokens: number,
  temperature: number,
): AsyncGenerator<DeepSeekDelta, void, unknown> {
  // 发起新请求前，取消上一个未完成的流
  cancelCurrentStream()
  currentAbortController = new AbortController()

  // 拼接完整的 API 请求地址（兼容 baseURL 末尾有无斜杠）
  const url = `${baseURL.replace(/\/+$/, '')}/v1/chat/completions`

  // 发送 POST 请求，开启 SSE 流
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      stream: true,
      max_tokens: maxTokens,
      temperature,
    }),
    signal: currentAbortController.signal,
  })

  // 非 2xx 响应统一抛出错误
  if (!response.ok) {
    const errorBody = await response.text().catch(() => '')
    let errorMessage = `HTTP ${response.status}`
    try {
      const parsed = JSON.parse(errorBody)
      errorMessage = parsed.error?.message || parsed.message || errorMessage
    } catch {
      errorMessage = errorBody || errorMessage
    }
    throw new Error(errorMessage)
  }

  // 获取可读流读取器
  const reader = response.body?.getReader()
  if (!reader) throw new Error('无法读取响应流')

  const decoder = new TextDecoder()
  let buffer = ''

  try {
    // 循环读取 SSE 事件流
    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      // 增量解码文本，使用 buffer 缓存跨 chunk 的不完整行
      buffer += decoder.decode(value, { stream: true })
      // 按换行分割，最后一行可能不完整，保留到下一轮 buffer
      const lines = buffer.split('\n')
      buffer = lines.pop() || ''

      for (const line of lines) {
        const trimmed = line.trim()
        // 跳过空行和非 data 行
        if (!trimmed || !trimmed.startsWith('data:')) continue

        // 提取 "data: " 之后的 JSON 负载
        const dataStr = trimmed.slice(5).trim()
        // SSE 协议：[DONE] 标记表示流结束
        if (dataStr === '[DONE]') return

        try {
          const chunk: DeepSeekChunk = JSON.parse(dataStr)
          // 提取第一个 choice 的 delta（DeepSeek 每个 chunk 只有一个 choice）
          const delta = chunk.choices?.[0]?.delta
          if (delta) yield delta
        } catch {
          /* 解析失败的行静默跳过（非 JSON 数据或格式异常） */
          continue
        }
      }
    }
  } finally {
    // 确保读取器被释放，重置 AbortController 引用
    reader.releaseLock()
    currentAbortController = null
  }
}
