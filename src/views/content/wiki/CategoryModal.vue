<script setup lang="ts">
import { NButton, NInput, NModal } from 'naive-ui'
import { reactive, watch } from 'vue'

const props = defineProps<{
  show: boolean
  mode: 'create' | 'edit'
  initialName?: string
  saving?: boolean
}>()

const emit = defineEmits<{
  'update:show': [value: boolean]
  submit: [name: string]
}>()

const form = reactive({ name: '' })

watch(
  () => props.show,
  (show) => {
    if (show) {
      form.name = props.mode === 'edit' ? (props.initialName ?? '') : ''
    }
  },
)
</script>

<template>
  <NModal
    :show="props.show"
    preset="card"
    :title="props.mode === 'create' ? '新建分类(学院)' : '重命名分类'"
    class="max-w-md"
    @update:show="emit('update:show', $event)"
  >
    <div class="space-y-4">
      <NInput
        v-model:value="form.name"
        placeholder="分类名称,如「计算机学院」"
        maxlength="64"
        @keyup.enter="form.name.trim() && emit('submit', form.name.trim())"
      />
      <div class="flex justify-end gap-3">
        <NButton @click="emit('update:show', false)">取消</NButton>
        <NButton
          type="primary"
          :loading="props.saving"
          :disabled="!form.name.trim()"
          @click="emit('submit', form.name.trim())"
        >
          保存
        </NButton>
      </div>
    </div>
  </NModal>
</template>
