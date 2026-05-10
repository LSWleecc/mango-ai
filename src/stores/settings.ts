/**
 * ============================================================
 * Pinia Store — 用户全局设置管理
 * ============================================================
 * 管理：API Key、BaseURL、模型名、主题、生成参数
 * 所有变更自动持久化到 localStorage
 */
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Settings } from '../types'
import { loadSettings, saveSettings } from '../utils/storage'

export const useSettingsStore = defineStore('settings', () => {
  /** 从 localStorage 读取初始配置（首次使用时返回默认值） */
  const defaultSettings = loadSettings()

  const apiKey = ref(defaultSettings.apiKey)
  const baseURL = ref(defaultSettings.baseURL)
  const modelName = ref(defaultSettings.modelName)
  const thinkingModelName = ref(defaultSettings.thinkingModelName)
  const theme = ref<'light' | 'dark'>(defaultSettings.theme)
  const maxTokens = ref(defaultSettings.maxTokens)
  const temperature = ref(defaultSettings.temperature)

  /** 计算属性：是否已完成 API Key 配置 */
  const isConfigured = computed(() => apiKey.value.trim().length > 0)

  /**
   * 批量更新设置项（只更新传入的字段）
   * @param partial - 部分 Settings 字段
   */
  function updateSettings(partial: Partial<Settings>): void {
    if (partial.apiKey !== undefined) apiKey.value = partial.apiKey
    if (partial.baseURL !== undefined) baseURL.value = partial.baseURL
    if (partial.modelName !== undefined) modelName.value = partial.modelName
    if (partial.thinkingModelName !== undefined) thinkingModelName.value = partial.thinkingModelName
    if (partial.theme !== undefined) theme.value = partial.theme
    if (partial.maxTokens !== undefined) maxTokens.value = partial.maxTokens
    if (partial.temperature !== undefined) temperature.value = partial.temperature
    persist()
  }

  /** 持久化当前设置到 localStorage */
  function persist(): void {
    saveSettings({
      apiKey: apiKey.value,
      baseURL: baseURL.value,
      modelName: modelName.value,
      thinkingModelName: thinkingModelName.value,
      theme: theme.value,
      maxTokens: maxTokens.value,
      temperature: temperature.value,
    })
  }

  /** 应用当前主题到 document 根元素 */
  function applyTheme(): void {
    document.documentElement.setAttribute('data-theme', theme.value)
  }

  return {
    apiKey,
    baseURL,
    modelName,
    thinkingModelName,
    theme,
    maxTokens,
    temperature,
    isConfigured,
    updateSettings,
    persist,
    applyTheme,
  }
})
