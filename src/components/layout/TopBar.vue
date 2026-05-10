/**
 * TopBar.vue — 顶部工具栏
 * 提供快速模式 / 思考模式切换，显示生成状态和 API Key 配置状态
 * 遵循 template → script setup → style 三段式规范
 */
<template>
  <header class="top-bar">
    <div class="mode-switcher">
      <!-- 快速模式按钮 -->
      <button
        class="mode-btn"
        :class="{ active: chatStore.chatMode === 'quick' }"
        @click="handleModeSwitch('quick')"
      >
        <SvgIcon name="activity" :size="16" />
        <span>快速模式</span>
      </button>

      <!-- 思考模式按钮 -->
      <button
        class="mode-btn"
        :class="{ active: chatStore.chatMode === 'thinking' }"
        @click="handleModeSwitch('thinking')"
      >
        <SvgIcon name="clock" :size="16" />
        <span>思考模式</span>
      </button>
    </div>

    <div class="top-bar-right">
      <!-- AI 正在生成中的提示 -->
      <span v-if="chatStore.isGenerating" class="generating-badge">
        <span class="pulse-dot" />
        生成中...
      </span>
      <!-- 未配置 API Key 的警告 -->
      <span v-if="!settingsStore.isConfigured" class="warning-badge">
        未配置 API Key
      </span>
    </div>
  </header>
</template>

<script setup lang="ts">
/**
 * TopBar 组件逻辑
 * - 快捷模式 / 思考模式切换
 * - 生成中状态指示器
 * - 未配置 API Key 时显示警告
 */
import { useChatStore } from '../../stores/chat'
import { useSettingsStore } from '../../stores/settings'
import type { ChatMode } from '../../types'
import SvgIcon from '../icons/SvgIcon.vue'

const chatStore = useChatStore()
const settingsStore = useSettingsStore()

/**
 * 切换对话模式
 * @param mode - 目标模式（quick / thinking）
 */
function handleModeSwitch(mode: ChatMode): void {
  chatStore.setChatMode(mode)
}
</script>

<style lang="less" scoped>
.top-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  height: 52px;
  border-bottom: 1px solid var(--border-color);
  flex-shrink: 0;
  background: var(--main-bg);
}

// ===================== 模式切换器 =====================

.mode-switcher {
  display: flex;
  gap: 4px;
  background: var(--hover-bg);
  border-radius: 10px;
  padding: 3px;
}

.mode-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  border-radius: 8px;
  border: none;
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
  color: var(--text-secondary);
  background: transparent;
  transition: all 0.15s;

  &:hover {
    color: var(--text-primary);
  }

  &.active {
    background: var(--main-bg);
    color: var(--accent-color);
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
  }
}

// ===================== 右侧状态区 =====================

.top-bar-right {
  display: flex;
  align-items: center;
  gap: 10px;
}

.generating-badge {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--accent-color);
}

// 脉冲动画点
.pulse-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--accent-color);
  animation: pulse 1.2s infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.3; }
}

.warning-badge {
  font-size: 12px;
  color: #f59e0b;
  background: #fef3c7;
  padding: 3px 10px;
  border-radius: 6px;
}

// ===================== 响应式 =====================

@media (max-width: 768px) {
  .top-bar {
    padding: 0 12px;
    height: 46px;
  }
}
</style>
