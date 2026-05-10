/**
 * ChatMain.vue — 主对话消息列表区
 * 展示当前激活对话的所有消息，空状态时显示引导提示
 * 流式输出时自动滚动到底部，用户上滑时暂停跟随并显示回底箭头
 * 遵循 template → script setup → style 三段式规范
 */
<template>
  <div class="chat-view" ref="chatContainer" @scroll="handleScroll">
    <!-- 空状态：引导提示 -->
    <div v-if="!chatStore.activeConversation || chatStore.activeMessages.length === 0" class="empty-state">
      <div class="empty-icon">
        <SvgIcon name="ai-logo" :size="48" :stroke-width="1.2" />
      </div>
      <h2>Mangoo AI 智能助手</h2>
      <p>选择对话模式，开始与 AI 交流</p>
      <div class="feature-hints">
        <div class="hint-item">
          <SvgIcon name="activity" :size="20" />
          <span>快速响应 · 即时回答</span>
        </div>
        <div class="hint-item">
          <SvgIcon name="clock" :size="20" />
          <span>深度思考 · 推理过程可见</span>
        </div>
        <div class="hint-item">
          <SvgIcon name="file" :size="20" />
          <span>支持文件上传 · Markdown 渲染</span>
        </div>
      </div>
    </div>

    <!-- 消息列表 -->
    <div v-else class="messages-wrapper">
      <div v-for="msg in chatStore.activeMessages" :key="msg.id">
        <MessageBubble
          :message="msg"
          @copy-message="(id: string) => emit('copy-message', id)"
          @delete-message="(id: string) => emit('delete-message', id)"
          @regenerate-message="(id: string) => emit('regenerate-message', id)"
          @follow-up="(id: string) => emit('follow-up', id)"
        />
      </div>
    </div>

    <!-- 回底箭头：用户不在底部时悬浮展示 -->
    <transition name="arrow-fade">
      <button
        v-if="!isAtBottom && chatStore.activeMessages.length > 0"
        class="scroll-to-bottom-btn"
        @click="handleScrollToBottom"
      >
        <SvgIcon name="chevron-down" :size="20" />
      </button>
    </transition>
  </div>
</template>

<script setup lang="ts">
/**
 * ChatMain 组件逻辑
 * - 空状态引导 / 消息列表 条件渲染
 * - 流式输出时自动滚动到底部（autoFollow 控制）
 * - 用户上滑时暂停自动跟随，显示回底箭头
 * - 点击回底箭头：平滑滚到底部，恢复自动跟随
 */
import { ref, watch, nextTick, onMounted } from 'vue'
import { useChatStore } from '../../stores/chat'
import MessageBubble from './MessageBubble.vue'
import SvgIcon from '../icons/SvgIcon.vue'

const chatStore = useChatStore()

/** 对话容器的 DOM 引用 */
const chatContainer = ref<HTMLElement | null>(null)

/** 用户是否处于底部附近（距离底部 80px 内视为在底部） */
const isAtBottom = ref(true)

/** 是否自动跟随流式输出滚到底部（用户上滑后置 false，回底后置 true） */
const autoFollow = ref(true)

/** 上一次滚动位置（用于判断滚动方向） */
let lastScrollTop = 0

/**
 * 滚动到对话底部
 * @param smooth - 是否使用平滑滚动动画
 */
function scrollToBottom(smooth = false): void {
  if (!chatContainer.value) return
  nextTick(() => {
    if (!chatContainer.value) return
    chatContainer.value.scrollTo({
      top: chatContainer.value.scrollHeight,
      behavior: smooth ? 'smooth' : 'auto',
    })
  })
}

/**
 * 监听滚动事件，更新 isAtBottom 和 autoFollow 状态
 * - 滚到底部：恢复自动跟随
 * - 向上滚动（用户主动上滑）：暂停自动跟随，显示回底箭头
 */
function handleScroll(): void {
  if (!chatContainer.value) return
  const { scrollTop, scrollHeight, clientHeight } = chatContainer.value
  const atBottom = scrollHeight - scrollTop - clientHeight < 80
  isAtBottom.value = atBottom

  if (atBottom) {
    autoFollow.value = true
  } else if (scrollTop < lastScrollTop) {
    // 用户主动向上滚动 → 暂停自动跟随
    autoFollow.value = false
  }

  lastScrollTop = scrollTop
}

/**
 * 点击回底箭头：
 * - 平滑滚动到底部
 * - 恢复自动跟随（若 AI 仍在流式输出则继续跟新内容）
 */
function handleScrollToBottom(): void {
  autoFollow.value = true
  scrollToBottom(true)
}

/** 消息数量变化时（新增消息）强制滚动到底部 */
watch(
  () => chatStore.activeMessages.length,
  () => scrollToBottom(false),
)

/**
 * 监听最后一条消息内容变化（流式输出增量更新）
 * autoFollow 守卫：用户上滑查看历史时暂停跟随，避免打断回读
 */
watch(
  () => {
    const msgs = chatStore.activeMessages
    return msgs.length > 0 ? msgs[msgs.length - 1].content : ''
  },
  () => {
    if (autoFollow.value) scrollToBottom(false)
  },
)

/** 挂载后滚动到底部（恢复上次会话位置） */
onMounted(() => {
  scrollToBottom(false)
})

defineProps<{
  isGenerating: boolean
}>()

const emit = defineEmits<{
  (e: 'copy-message', messageId: string): void
  (e: 'delete-message', messageId: string): void
  (e: 'regenerate-message', messageId: string): void
  (e: 'follow-up', messageId: string): void
}>()
</script>

<style lang="less" scoped>
.chat-view {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  background: var(--main-bg);
  position: relative;
}

// ===================== 空状态引导 =====================

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  text-align: center;
  padding: 40px 20px;

  h2 {
    font-size: 22px;
    font-weight: 700;
    color: var(--text-primary);
    margin: 0 0 6px;
  }

  p {
    font-size: 14px;
    color: var(--text-tertiary);
    margin: 0 0 32px;
  }
}

.empty-icon {
  color: var(--accent-color);
  margin-bottom: 20px;
  opacity: 0.7;
}

.feature-hints {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.hint-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 20px;
  border-radius: 10px;
  background: var(--hover-bg);
  color: var(--text-secondary);
  font-size: 13px;

  svg {
    flex-shrink: 0;
    color: var(--accent-color);
  }
}

.messages-wrapper {
  padding-bottom: 20px;
}

// ===================== 回底箭头按钮 =====================

.scroll-to-bottom-btn {
  position: sticky;
  bottom: 16px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 1px solid var(--border-color);
  background: var(--main-bg);
  color: var(--text-secondary);
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  transition: all 0.15s;
  z-index: 10;

  &:hover {
    background: var(--hover-bg);
    color: var(--text-primary);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
  }

  &:active {
    transform: translateX(-50%) scale(0.95);
  }
}

// 箭头淡入淡出动画
.arrow-fade-enter-active,
.arrow-fade-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.arrow-fade-enter-from,
.arrow-fade-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(8px);
}

// ===================== 响应式 =====================

@media (max-width: 768px) {
  .empty-state h2 {
    font-size: 18px;
  }
}
</style>
