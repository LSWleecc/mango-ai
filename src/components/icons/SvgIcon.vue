/**
 * SvgIcon.vue — 统一 SVG 图标组件
 * 通过 name 属性按需渲染图标，替代项目中所有内联 SVG
 *
 * 用法：<SvgIcon name="send" :size="18" />
 *
 * @prop name  - 图标名称（对应 icons.ts 中的 key）
 * @prop size  - 图标尺寸（像素，默认 24）
 * @prop strokeWidth - 描边宽度（默认 2）
 */
<template>
  <svg
    viewBox="0 0 24 24"
    :width="size"
    :height="size"
    fill="none"
    stroke="currentColor"
    :stroke-width="strokeWidth"
    stroke-linecap="round"
    stroke-linejoin="round"
    class="svg-icon"
    v-html="iconHTML"
  />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import icons from './icons'

const props = withDefaults(
  defineProps<{
    name: string
    size?: number | string
    strokeWidth?: number | string
  }>(),
  {
    size: 24,
    strokeWidth: 2,
  },
)

const iconHTML = computed(() => {
  const icon = icons[props.name]
  if (!icon) {
    console.warn(`[SvgIcon] 未知图标: "${props.name}"`)
    return ''
  }
  return icon.innerHTML
})
</script>

<style lang="less" scoped>
.svg-icon {
  flex-shrink: 0;
  vertical-align: middle;
}
</style>
