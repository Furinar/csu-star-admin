<script setup lang="ts">
import { computed } from 'vue'

import CollapseTransition from './CollapseTransition.vue'

import type { CollapseTransitionTriggerProps, CollapseTransitionTriggerSlots } from './interface'

const {
  defaultCollapsed,
  direction = 'horizontal',
  type = 'transition',
  displayDirective = 'show',
  contentTag = 'div',
  renderContent = true,
  ...props
} = defineProps<CollapseTransitionTriggerProps>()

defineSlots<CollapseTransitionTriggerSlots>()

// 可选 v-model；未绑定时用 defaultCollapsed，勿写 default: undefined（vue-tsc 不接受）
const collapsed = defineModel<boolean>()

defineOptions({
  inheritAttrs: false,
})

const mergedCollapsed = computed((): boolean => collapsed.value ?? defaultCollapsed ?? false)

const handleTriggerClick = () => {
  collapsed.value = !mergedCollapsed.value
}
</script>
<template>
  <div>
    <div
      class="cursor-pointer"
      @click="handleTriggerClick"
    >
      <slot
        name="trigger"
        :collapsed="mergedCollapsed"
      />
    </div>
    <CollapseTransition
      v-bind="{
        direction,
        type,
        displayDirective,
        contentTag,
        renderContent,
        ...props,
      }"
      :display="mergedCollapsed"
      ><slot name="default"
    /></CollapseTransition>
  </div>
</template>
