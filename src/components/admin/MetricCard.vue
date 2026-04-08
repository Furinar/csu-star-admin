<script setup lang="ts">
defineProps<{
  label: string
  value: string | number
  hint?: string
  icon?: string
}>()
</script>

<template>
  <div class="rounded-xl border border-naive-border bg-naive-card p-4 transition-[border-color,background-color]">
    <div class="flex items-start justify-between gap-3">
      <div class="space-y-1.5">
        <p class="text-xs tracking-wide text-naive-text3 uppercase">{{ label }}</p>
        <p class="text-2xl font-semibold text-naive-text1">{{ value }}</p>
        <p
          v-if="hint"
          class="text-xs text-naive-text3"
        >
          {{ hint }}
        </p>
      </div>
      <div
        v-if="icon"
        class="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary"
      >
        <span
          class="iconify text-xl"
          :class="icon"
        />
      </div>
    </div>
  </div>
</template>
