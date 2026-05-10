/**
 * ChatView.vue — 对话主页面
 * 组合 TopBar + Sidebar + ChatMain + InputArea 构成完整对话界面
 * 遵循 template → script setup → style 三段式规范
 */
<template>
  <div class="app-layout">
    <Sidebar />

    <div class="main-area">
      <TopBar />
      <ChatMain
        :is-generating="chatStore.isGenerating"
        @delete-message="handleDeleteMessage"
        @regenerate-message="handleRegenerateFromMessage"
        @follow-up="handleFollowUp"
      />
      <InputArea ref="inputAreaRef" />
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * ChatView 对话主页逻辑
 * - 挂载后恢复上次激活的对话（从 localStorage 读取）
 * - 应用主题设置到 document 根元素
 * - 组合布局组件（Sidebar + TopBar）和对话组件（ChatMain + InputArea）
 */
import { onMounted, ref } from 'vue'
import { useChatStore } from '../../stores/chat'
import { useSettingsStore } from '../../stores/settings'
import { loadActiveConversationId } from '../../utils/storage'

/** 布局组件 */
import Sidebar from '../../components/layout/Sidebar.vue'
import TopBar from '../../components/layout/TopBar.vue'
/** 对话组件 */
import ChatMain from '../../components/chat/ChatMain.vue'
import InputArea from '../../components/chat/InputArea.vue'

const chatStore = useChatStore()
const settingsStore = useSettingsStore()

/** InputArea 组件引用 */
const inputAreaRef = ref<InstanceType<typeof InputArea> | null>(null)

/** 删除指定消息 */
function handleDeleteMessage(messageId: string): void {
  chatStore.deleteMessage(messageId)
}

/** 重新生成：从指定 AI 消息重新发送 */
function handleRegenerateFromMessage(messageId: string): void {
  inputAreaRef.value?.regenerateFromMessage(messageId)
}

/** 追问：聚焦输入框 */
function handleFollowUp(): void {
  inputAreaRef.value?.focusInput()
}

/**
 * 挂载后执行初始化：
 * 1. 应用主题（light / dark）
 * 2. 恢复上次激活的对话（如果仍存在）
 */
onMounted(() => {
  settingsStore.applyTheme()

  const activeId = loadActiveConversationId()
  if (activeId && chatStore.conversations.some((c) => c.id === activeId)) {
    chatStore.switchConversation(activeId)
  }
})
</script>

<style lang="less" scoped>
/**
 * 页面布局：左侧侧边栏 + 右侧主区域（顶栏 + 消息区 + 输入区）
 * 响应式：移动端切换为纵向堆叠布局
 */
.app-layout {
  display: flex;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  background: var(--main-bg);
  color: var(--text-primary);
}

.main-area {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  height: 100vh;
}

// 移动端纵向堆叠
@media (max-width: 768px) {
  .app-layout {
    flex-direction: column;
  }

  .main-area {
    height: auto;
    flex: 1;
  }
}
</style>
