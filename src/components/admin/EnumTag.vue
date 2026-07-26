<script setup lang="ts">
import { NTag } from 'naive-ui'
import { computed } from 'vue'

import type { LabelSource } from '@/constants/dict'

/**
 * 枚举标签。必须显式传入字典，让「approved」在资源状态和补录状态里可以是两种含义、两种颜色。
 * 这是它取代 StatusTag 的原因：后者把六个互不相干的枚举压进了同一个 switch。
 */
const props = withDefaults(
  defineProps<{
    dict: LabelSource
    value?: null | string
    /** value 为空时的兜底文案。用于区分「没有值」和「值不认识」。 */
    emptyFallback?: string
    size?: 'medium' | 'small' | 'tiny'
  }>(),
  { emptyFallback: '—', size: 'small', value: null },
)

const label = computed(() => props.dict.label(props.value, props.emptyFallback))
const type = computed(() => props.dict.tagType(props.value))
</script>

<template>
  <NTag
    :size="size"
    :type="type"
    :bordered="false"
  >
    {{ label }}
  </NTag>
</template>
