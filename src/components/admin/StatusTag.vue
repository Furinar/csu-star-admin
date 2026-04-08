<script setup lang="ts">
import { NTag } from 'naive-ui'
import { computed } from 'vue'

const props = defineProps<{
  value?: string | null
}>()

const type = computed(() => {
  switch (props.value) {
    case 'approved':
    case 'accepted':
    case 'resolved':
    case 'active':
      return 'success'
    case 'pending':
    case 'processing':
      return 'warning'
    case 'rejected':
    case 'dismissed':
    case 'closed':
    case 'banned':
    case 'deleted':
      return 'error'
    default:
      return 'default'
  }
})

const label = computed(() => {
  switch (props.value) {
    case 'accepted':
      return '已采纳'
    case 'approved':
      return '已通过'
    case 'resolved':
      return '已解决'
    case 'processing':
      return '处理中'
    case 'dismissed':
      return '已驳回'
    case 'rejected':
      return '已拒绝'
    case 'closed':
      return '已关闭'
    case 'active':
      return '正常'
    case 'banned':
      return '封禁'
    case 'deleted':
      return '已删除'
    case 'pending':
      return '待处理'
    default:
      return props.value || '—'
  }
})
</script>

<template>
  <NTag
    size="small"
    :type="type"
    :bordered="false"
  >
    {{ label }}
  </NTag>
</template>
