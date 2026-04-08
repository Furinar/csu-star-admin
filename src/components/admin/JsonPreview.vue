<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  value?: Record<string, unknown> | null
}>()

const content = computed(() => {
  if (!props.value) return '—'
  try {
    return JSON.stringify(props.value, null, 2)
  } catch {
    return '—'
  }
})
</script>

<template>
  <pre class="overflow-x-auto rounded-lg bg-neutral-100 p-3 text-xs leading-6 text-neutral-700 dark:bg-neutral-850 dark:text-neutral-250">{{ content }}</pre>
</template>
