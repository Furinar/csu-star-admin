<script setup lang="ts">
import { MdEditor, MdPreview } from 'md-editor-v3'
import { NButton, NInput, NPopconfirm, NSelect, NTag, useMessage } from 'naive-ui'
import { computed, reactive, ref, watch } from 'vue'

import {
  deleteWikiDoc,
  getWikiDoc,
  publishWikiDoc,
  unpublishWikiDoc,
  updateWikiDoc,
  uploadWikiImage,
} from '@/api'
import { usePreferencesStore } from '@/stores'
import { formatDateTime, resolveErrorMessage } from '@/utils/admin'

import type { AdminWikiCategoryItem, AdminWikiDocDetail } from '@/types/admin'

import 'md-editor-v3/lib/style.css'

const props = defineProps<{
  docId: string
  canEdit: boolean
  categories: AdminWikiCategoryItem[]
}>()

const emit = defineEmits<{
  changed: []
  deleted: []
}>()

const message = useMessage()
const preferences = usePreferencesStore()

const loading = ref(false)
const saving = ref(false)
const doc = ref<AdminWikiDocDetail | null>(null)
const form = reactive({
  title: '',
  slug: '',
  category_id: '' as string,
  content: '',
})

const dirty = computed(() => {
  if (!doc.value) return false
  return (
    form.title !== doc.value.title ||
    form.slug !== doc.value.slug ||
    form.category_id !== (doc.value.category_id ?? '') ||
    form.content !== doc.value.content
  )
})

const categoryOptions = computed(() => [
  { label: '板块直属(无分类)', value: '' },
  ...props.categories
    .filter((c) => !!doc.value && c.section === doc.value.section)
    .map((c) => ({ label: c.name, value: c.id })),
])

async function loadDoc() {
  loading.value = true
  try {
    const detail = await getWikiDoc(props.docId)
    doc.value = detail
    form.title = detail.title
    form.slug = detail.slug
    form.category_id = detail.category_id ?? ''
    form.content = detail.content
  } catch (error) {
    message.error(resolveErrorMessage(error))
  } finally {
    loading.value = false
  }
}

watch(() => props.docId, loadDoc, { immediate: true })

async function saveDoc() {
  if (!doc.value) return
  if (!form.title.trim() || !form.slug.trim()) {
    message.warning('标题与 slug 不能为空')
    return
  }
  saving.value = true
  try {
    await updateWikiDoc(doc.value.id, {
      title: form.title.trim(),
      slug: form.slug.trim(),
      content: form.content,
      // 空字符串 = 移到板块直属
      // 有分类选项时才提交 category_id（无分组板块恒为板块直属）
      category_id:
        categoryOptions.value.length > 1 ? form.category_id : undefined,
    })
    message.success('已保存')
    await loadDoc()
    emit('changed')
  } catch (error) {
    message.error(resolveErrorMessage(error))
  } finally {
    saving.value = false
  }
}

async function togglePublish() {
  if (!doc.value) return
  saving.value = true
  try {
    if (doc.value.is_published) {
      await unpublishWikiDoc(doc.value.id)
      message.success('已下架,前台不再可见')
    } else {
      await publishWikiDoc(doc.value.id)
      message.success('已发布')
    }
    await loadDoc()
    emit('changed')
  } catch (error) {
    message.error(resolveErrorMessage(error))
  } finally {
    saving.value = false
  }
}

async function removeDoc() {
  if (!doc.value) return
  try {
    await deleteWikiDoc(doc.value.id)
    message.success('文档已删除')
    emit('deleted')
  } catch (error) {
    message.error(resolveErrorMessage(error))
  }
}

async function onUploadImg(files: File[], callback: (urls: string[]) => void) {
  try {
    const results = await Promise.all(files.map((file) => uploadWikiImage(file)))
    callback(results.map((r) => r.url))
  } catch (error) {
    message.error(resolveErrorMessage(error))
  }
}

defineExpose({ dirty })
</script>

<template>
  <div
    v-if="doc"
    class="flex h-full min-h-0 flex-col gap-3"
  >
    <div class="flex flex-wrap items-center gap-2">
      <NInput
        v-model:value="form.title"
        :disabled="!props.canEdit"
        placeholder="标题"
        class="w-52"
        maxlength="128"
      />
      <NInput
        v-model:value="form.slug"
        :disabled="!props.canEdit"
        placeholder="slug(链接标识)"
        class="w-52"
        maxlength="128"
      />
      <NSelect
        v-if="categoryOptions.length > 1"
        v-model:value="form.category_id"
        :disabled="!props.canEdit"
        :options="categoryOptions"
        class="w-48"
      />
      <NTag
        :type="doc.is_published ? 'success' : 'warning'"
        size="small"
      >
        {{ doc.is_published ? '已发布' : '草稿' }}
      </NTag>
      <span class="text-xs text-neutral-400">更新于 {{ formatDateTime(doc.updated_at) }}</span>

      <div
        v-if="props.canEdit"
        class="ml-auto flex items-center gap-2"
      >
        <NButton
          size="small"
          :type="doc.is_published ? 'warning' : 'success'"
          secondary
          :loading="saving"
          @click="togglePublish"
        >
          {{ doc.is_published ? '下架' : '发布' }}
        </NButton>
        <NPopconfirm @positive-click="removeDoc">
          <template #trigger>
            <NButton
              size="small"
              type="error"
              secondary
            >
              删除
            </NButton>
          </template>
          确认删除「{{ doc.title }}」?前台将立即不可见。
        </NPopconfirm>
        <NButton
          size="small"
          type="primary"
          :loading="saving"
          :disabled="!dirty"
          @click="saveDoc"
        >
          保存
        </NButton>
      </div>
    </div>

    <MdEditor
      v-if="props.canEdit"
      v-model="form.content"
      class="min-h-0 flex-1"
      :theme="preferences.isDark ? 'dark' : 'light'"
      :toolbars-exclude="['github', 'save', 'htmlPreview']"
      placeholder="Markdown 正文…"
      @on-upload-img="onUploadImg"
    />
    <MdPreview
      v-else
      :model-value="form.content"
      class="min-h-0 flex-1 overflow-auto rounded-lg border border-neutral-200 dark:border-neutral-700"
      :theme="preferences.isDark ? 'dark' : 'light'"
    />
  </div>
  <div
    v-else
    class="flex h-full items-center justify-center text-neutral-400"
  >
    {{ loading ? '加载中…' : '加载失败' }}
  </div>
</template>
