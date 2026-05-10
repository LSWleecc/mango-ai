/**
 * ============================================================
 * 应用入口 main.ts
 * ============================================================
 * 初始化 Vue3 实例，注册 Pinia / Vue Router / Element Plus 插件
 */
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import ElementPlus from 'element-plus'

/** Element Plus 组件库样式 */
import 'element-plus/dist/index.css'
/** highlight.js 代码高亮主题（深色） */
import 'highlight.js/styles/github-dark.css'

import router from './router'
import App from './App.vue'
import './style.less'

const app = createApp(App)

/** 注册 Pinia（全局状态管理） */
app.use(createPinia())
/** 注册 Vue Router（页面路由） */
app.use(router)
/** 注册 Element Plus（UI 组件库） */
app.use(ElementPlus)

app.mount('#app')
