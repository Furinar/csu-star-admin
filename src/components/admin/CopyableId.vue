<script setup lang="ts">
import { NTooltip, useMessage } from 'naive-ui'
import { ref } from 'vue'

/**
 * 雪花 ID 展示。
 *
 * 后端所有 ID 都是 19 位雪花号，此前各表把它原样铺在 160px 宽的列里，
 * 既读不出信息又占满版面。这里改成截断显示 + 悬停看全量 + 点击复制，
 * 让 ID 从噪音变成「能粘到筛选框里去查」的可用信息。
 */
const props = withDefaults(defineProps<{ value?: null | string; empty?: string }>(), {
  empty: '—',
  value: null,
})

const message = useMessage()
const copied = ref(false)

async function copy() {
  if (!props.value) return
  try {
    await navigator.clipboard.writeText(props.value)
    copied.value = true
    message.success('已复制')
    setTimeout(() => (copied.value = false), 1500)
  } catch {
    // 非 HTTPS 或用户拒绝授权时 clipboard 不可用，静默降级即可，ID 仍可手动选中
    message.warning('当前环境不支持自动复制，请手动选中')
  }
}
</script>

<template>
  <span v-if="!value">{{ empty }}</span>
  <NTooltip
    v-else
    trigger="hover"
  >
    <template #trigger>
      <button
        type="button"
        class="cursor-pointer font-mono text-xs tabular-nums underline decoration-dotted underline-offset-2 opacity-80 transition hover:opacity-100"
        @click="copy"
      >
        {{ copied ? '已复制' : `…${value.slice(-6)}` }}
      </button>
    </template>
    {{ value }}（点击复制）
  </NTooltip>
</template>
