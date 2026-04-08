<script setup lang="ts">
defineProps<{
  title: string
  description?: string
}>()
</script>

<template>
  <div class="mb-4 flex flex-col gap-1">
    <h1 class="text-xl font-semibold text-naive-text1">{{ title }}</h1>
    <p
      v-if="description"
      class="text-sm text-naive-text3"
    >
      {{ description }}
    </p>
  </div>
</template>
