<script setup lang="ts">
import { legacyStatusDict } from '@/constants/legacy-status'

import EnumTag from './EnumTag.vue'

/**
 * @deprecated 请改用 `<EnumTag :dict="xxxDict" />`。
 *
 * 本组件把六个互不相干的后端枚举（举报/纠错/反馈/用户/资源/课程教师/补录状态）
 * 压进了同一份映射表，导致 `approved` 无法根据上下文区分含义。
 * 保留它只是为了让迁移可以一页一页做，Phase D 结束后连同 legacy-status.ts 一并删除。
 */
defineProps<{ value?: null | string }>()
</script>

<template>
  <EnumTag
    :dict="legacyStatusDict"
    :value="value"
  />
</template>
