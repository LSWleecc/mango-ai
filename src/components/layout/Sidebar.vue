/**
 * Sidebar.vue — 左侧对话历史栏
 * 展示对话列表，支持新建/切换/删除对话，底部设置入口
 * 遵循 template → script setup → style 三段式规范
 */
<template>
  <aside class="sidebar">
    <!-- 顶部：Logo + 新建按钮 -->
    <div class="sidebar-header">
      <div class="logo-area">
        <SvgIcon name="ai-logo" :size="28" :stroke-width="1.8" class="logo-icon" />
        <span class="logo-text">Mangoo AI</span>
      </div>
      <el-tooltip content="新建对话" placement="bottom">
        <button class="new-chat-btn" @click="handleNewChat" :disabled="!hasApiKey">
          <SvgIcon name="plus" :size="20" />
        </button>
      </el-tooltip>
    </div>

    <!-- 中部：对话列表 -->
    <div class="conversation-list">
      <div
        v-for="conv in chatStore.sortedConversations"
        :key="conv.id"
        class="conversation-item"
        :class="{ active: conv.id === chatStore.activeConversationId }"
        @click="chatStore.switchConversation(conv.id)"
      >
        <div class="conv-icon">
          <SvgIcon name="chat" :size="16" />
        </div>
        <div class="conv-content">
          <span class="conv-title">{{ conv.title }}</span>
          <span class="conv-time">{{ formatTime(conv.updatedAt) }}</span>
        </div>
        <el-popover
          trigger="click"
          placement="bottom-start"
          :width="120"
          :offset="4"
          @click.stop
        >
          <template #reference>
            <button class="conv-menu-btn" @click.stop>
              <SvgIcon name="dots" :size="14" />
            </button>
          </template>
          <div class="conv-popover-actions">
            <button class="popover-action-btn" @click.stop="handleEditChat(conv.id)">
              <SvgIcon name="edit" :size="14" />
              <span>编辑</span>
            </button>
            <button class="popover-action-btn danger" @click.stop="handleDeleteChat(conv.id)">
              <SvgIcon name="trash" :size="14" />
              <span>删除</span>
            </button>
          </div>
        </el-popover>
      </div>

      <!-- 空状态提示 -->
      <div v-if="chatStore.sortedConversations.length === 0" class="empty-list">
        <p>暂无对话记录</p>
        <p class="hint">点击 + 开始新对话</p>
      </div>
    </div>

    <!-- 底部：设置按钮 -->
    <div class="sidebar-footer">
      <button class="settings-btn" @click="emitSettings">
        <SvgIcon name="settings" :size="18" />
        <span>设置</span>
      </button>
    </div>

    <!-- 设置弹窗 -->
    <SettingsDialog v-model:visible="showSettings" />
  </aside>
</template>

<script setup lang="ts">
/**
 * Sidebar 组件逻辑
 * - 新建对话（需先配置 API Key，否则按钮禁用）
 * - 切换 / 删除历史对话
 * - 设置弹窗入口
 */
import { ref, computed } from 'vue'
import { ElMessageBox } from 'element-plus'
import { useChatStore } from '../../stores/chat'
import { useSettingsStore } from '../../stores/settings'
import SettingsDialog from '../settings/SettingsDialog.vue'
import SvgIcon from '../icons/SvgIcon.vue'

const chatStore = useChatStore()
const settingsStore = useSettingsStore()

/** 设置弹窗可见性（v-model 与 SettingsDialog 双向绑定） */
const showSettings = ref(false)

/** 是否已完成 API Key 配置（控制新建对话按钮可用性） */
const hasApiKey = computed(() => settingsStore.isConfigured)

/** 创建新对话并自动切换到该对话 */
function handleNewChat(): void {
  chatStore.createConversation()
}

/**
 * 删除指定对话
 * @param id - 要删除的对话 ID
 */
function handleDeleteChat(id: string): void {
  chatStore.deleteConversation(id)
}

/**
 * 编辑对话标题：弹出输入框，确认后重命名
 * @param id - 目标对话 ID
 */
function handleEditChat(id: string): void {
  const conv = chatStore.conversations.find((c) => c.id === id)
  if (!conv) return
  ElMessageBox.prompt('请输入新的对话名称', '编辑名称', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    inputValue: conv.title,
    inputPlaceholder: '对话名称',
  }).then(({ value }) => {
    if (value && value.trim()) {
      chatStore.renameConversation(id, value.trim())
    }
  }).catch(() => {
    // 用户取消，不做任何操作
  })
}

/**
 * 格式化时间戳为可读日期字符串
 * 今天显示 HH:MM，昨天以前显示 月日
 * @param ts - 毫秒时间戳
 */
function formatTime(ts: number): string {
  const d = new Date(ts)
  const now = new Date()
  const isToday = d.toDateString() === now.toDateString()
  if (isToday) {
    return d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
  }
  return d.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })
}

/** 打开设置弹窗 */
function emitSettings(): void {
  showSettings.value = true
}
</script>

<style lang="less" scoped>
.sidebar {
  width: 260px;
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--sidebar-bg);
  border-right: 1px solid var(--border-color);
  flex-shrink: 0;
  user-select: none;
}

// ===================== 顶部 =====================

.sidebar-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
  border-bottom: 1px solid var(--border-color);
}

.logo-area {
  display: flex;
  align-items: center;
  gap: 8px;
}

.logo-icon {
  color: var(--accent-color);
}

.logo-text {
  font-size: 16px;
  font-weight: 700;
  color: var(--text-primary);
  letter-spacing: -0.3px;
}

.new-chat-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 8px;
  border: none;
  cursor: pointer;
  color: var(--text-secondary);
  background: var(--hover-bg);
  transition: all 0.15s;

  &:hover:not(:disabled) {
    background: var(--accent-color);
    color: #fff;
  }

  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
}

// ===================== 对话列表 =====================

.conversation-list {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}

.conversation-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 10px;
  cursor: pointer;
  transition: background 0.15s;
  margin-bottom: 2px;

  &:hover {
    background: var(--hover-bg);
  }

  &.active {
    background: var(--active-bg);
  }
}

.conv-icon {
  flex-shrink: 0;
  color: var(--text-tertiary);
}

.conv-content {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.conv-title {
  font-size: 13px;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  line-height: 1.3;
}

.conv-time {
  font-size: 11px;
  color: var(--text-tertiary);
}

.conv-menu-btn {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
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
}

// ===================== 对话操作弹窗 =====================

.conv-popover-actions {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.popover-action-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 6px 10px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--text-primary);
  font-size: 13px;
  cursor: pointer;
  transition: background 0.15s;

  &:hover {
    background: var(--hover-bg);
  }

  &.danger {
    color: #ef4444;

    &:hover {
      background: #fee2e2;
    }
  }

  svg {
    flex-shrink: 0;
  }
}

// ===================== 空状态 =====================

.empty-list {
  text-align: center;
  padding: 40px 16px;
  color: var(--text-tertiary);
  font-size: 13px;

  .hint {
    margin-top: 4px;
    font-size: 12px;
  }
}

// ===================== 底部设置 =====================

.sidebar-footer {
  padding: 12px 16px;
  border-top: 1px solid var(--border-color);
}

.settings-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 10px 12px;
  border-radius: 8px;
  border: none;
  cursor: pointer;
  color: var(--text-secondary);
  background: transparent;
  font-size: 13px;
  transition: background 0.15s;

  &:hover {
    background: var(--hover-bg);
  }
}

// ===================== 响应式 =====================

@media (max-width: 768px) {
  .sidebar {
    width: 100%;
    height: auto;
    max-height: 40vh;
    border-right: none;
    border-bottom: 1px solid var(--border-color);
  }
}
</style>
