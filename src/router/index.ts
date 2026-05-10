/**
 * Vue Router 路由配置
 * 使用 createRouter + createWebHashHistory 管理页面路由
 * 当前项目为 SPA 单页面应用，默认路由指向对话主页
 */
import { createRouter, createWebHashHistory, type RouteRecordRaw } from 'vue-router'

/** 对话主页（懒加载，按需引入） */
const ChatPage = () => import('../views/chat/ChatView.vue')

/** 路由表定义 */
const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'chat',
    component: ChatPage,
    meta: { title: 'Mangoo AI 智能助手' },
  },
]

/** 创建路由实例，使用 hash 模式避免部署时的路径问题 */
const router = createRouter({
  history: createWebHashHistory(),
  routes,
})

/** 全局前置守卫：设置页面标题 */
router.beforeEach((to) => {
  document.title = (to.meta.title as string) || 'Mangoo AI 智能助手'
})

export default router
