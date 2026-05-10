/**
 * App.vue — 应用根组件
 * 提供 <router-view /> 渲染，生命周期内应用主题
 * 遵循 template → script setup → style 三段式规范
 */
<template>
  <router-view />
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useSettingsStore } from './stores/settings'

const settingsStore = useSettingsStore()

/** 挂载后应用初始主题 */
onMounted(() => {
  settingsStore.applyTheme()
})
</script>

<style lang="less">
/* 根组件仅包含 <router-view />，不设置额外样式 */
</style>
