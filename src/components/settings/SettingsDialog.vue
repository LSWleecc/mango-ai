<!--
  SettingsDialog.vue — 全局设置弹窗
  提供 API Key、模型配置、主题、生成参数等设置项
  遵循 template → script setup → style 三段式规范
-->
<template>
  <el-dialog
    v-model="dialogVisible"
    title="设置"
    width="520px"
    :close-on-click-modal="false"
    destroy-on-close
    class="settings-dialog"
  >
    <el-form label-position="top" size="default">
      <!-- API Key 配置 -->
      <el-form-item label="API Key">
        <el-input
          v-model="local.apiKey"
          type="password"
          show-password
          placeholder="输入你的 DeepSeek API Key"
        />
      </el-form-item>

      <!-- API 基础地址 -->
      <el-form-item label="API 地址">
        <el-input
          v-model="local.baseURL"
          placeholder="https://api.deepseek.com"
        />
      </el-form-item>

      <!-- 主题切换 -->
      <el-form-item label="主题">
        <div class="theme-toggle">
          <span class="theme-option" :class="{ active: local.theme === 'light' }">
            <SvgIcon name="sun" :size="16" />
            浅色
          </span>
          <el-switch
            :model-value="local.theme === 'dark'"
            inline-prompt
            active-text="深"
            inactive-text="浅"
            @change="(val: boolean) => local.theme = val ? 'dark' : 'light'"
          />
          <span class="theme-option" :class="{ active: local.theme === 'dark' }">
            <SvgIcon name="moon" :size="16" />
            深色
          </span>
        </div>
      </el-form-item>

      <!-- 最大 Token 数 -->
      <el-form-item label="最大 Token 数">
        <div class="slider-row">
          <el-slider
            v-model="local.maxTokens"
            :min="256"
            :max="32768"
            :step="256"
            show-input
            class="param-slider"
          />
        </div>
      </el-form-item>

      <!-- 温度参数 -->
      <el-form-item label="Temperature (随机性)">
        <div class="slider-row">
          <el-slider
            v-model="local.temperature"
            :min="0"
            :max="2"
            :step="0.1"
            show-input
            class="param-slider"
          />
        </div>
      </el-form-item>
    </el-form>

    <!-- 底部操作 -->
    <template #footer>
      <el-button @click="dialogVisible = false">取消</el-button>
      <el-button type="primary" @click="handleSave">保存设置</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
/**
 * SettingsDialog 组件逻辑
 * - 本地编辑副本，避免直接修改 store
 * - 保存时同步回 store + 立即应用主题
 * - 组件销毁时不自动保存（取消 = 丢弃修改）
 */
import { reactive, watch } from 'vue'
import type { Settings } from '../../types'
import { useSettingsStore } from '../../stores/settings'
import SvgIcon from '../icons/SvgIcon.vue'

/** 弹窗可见性（v-model 双向绑定） */
const dialogVisible = defineModel<boolean>('visible', { required: true })

const settingsStore = useSettingsStore()

/** 本地设置副本（编辑期间不污染 store） */
const local = reactive<Settings>({
  apiKey: settingsStore.apiKey,
  baseURL: settingsStore.baseURL,
  modelName: settingsStore.modelName,
  thinkingModelName: settingsStore.thinkingModelName,
  theme: settingsStore.theme,
  maxTokens: settingsStore.maxTokens,
  temperature: settingsStore.temperature,
})

/** 打开弹窗时，从 store 同步最新值到本地副本 */
watch(dialogVisible, (visible) => {
  if (visible) {
    local.apiKey = settingsStore.apiKey
    local.baseURL = settingsStore.baseURL
    local.theme = settingsStore.theme
    local.maxTokens = settingsStore.maxTokens
    local.temperature = settingsStore.temperature
  }
})

/** 保存设置：写入 store → 持久化 → 应用主题 → 关闭弹窗 */
function handleSave(): void {
  settingsStore.updateSettings({ ...local })
  settingsStore.applyTheme()
  dialogVisible.value = false
}
</script>

<style lang="less" scoped>
.settings-dialog {
  // 主题切换行
  .theme-toggle {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .theme-option {
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 13px;
    color: var(--text-tertiary);
    transition: color 0.15s;

    &.active {
      color: var(--accent-color);
    }
  }

  // 滑块行
  .slider-row {
    width: 100%;
  }

  .param-slider {
    width: 100%;
  }
}
</style>
