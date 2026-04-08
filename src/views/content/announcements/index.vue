<script setup lang="tsx">
import { NButton, NCard, NDataTable, NInput, NModal, NSelect, NSwitch, useMessage } from 'naive-ui'
import { computed, h, onMounted, reactive, ref } from 'vue'

import {
  createAnnouncement,
  deleteAnnouncement,
  listAnnouncements,
  updateAnnouncement,
} from '@/api'
import PageIntro from '@/components/admin/PageIntro.vue'
import StatusTag from '@/components/admin/StatusTag.vue'
import { useUserStore } from '@/stores'
import { formatDateTime, resolveErrorMessage } from '@/utils/admin'

import type { AdminAnnouncementItem, AnnouncementPayload } from '@/types/admin'
import type { DataTableColumns } from 'naive-ui'

defineOptions({
  name: 'ContentAnnouncements',
})

const message = useMessage()
const userStore = useUserStore()
const canEdit = computed(() => userStore.user.role === 'admin')
const loading = ref(false)
const saving = ref(false)
const rows = ref<AdminAnnouncementItem[]>([])
const total = ref(0)
const page = ref(1)
const size = ref(10)
const modal = reactive<{
  show: boolean
  mode: 'create' | 'edit'
  id: string | null
  form: {
    title: string
    content: string
    type: 'notice' | 'maintenance' | 'feature'
    is_pinned: boolean
    is_published: boolean
  }
}>({
  show: false,
  mode: 'create',
  id: null,
  form: {
    title: '',
    content: '',
    type: 'notice',
    is_pinned: false,
    is_published: true,
  },
})

const columns = computed<DataTableColumns<AdminAnnouncementItem>>(() => {
  const base: DataTableColumns<AdminAnnouncementItem> = [
    { title: '公告ID', key: 'id', width: 160 },
    { title: '标题', key: 'title', minWidth: 220 },
    { title: '类型', key: 'type', width: 140 },
    {
      title: '发布状态',
      key: 'is_published',
      width: 110,
      render: (row) => h(StatusTag, { value: row.is_published ? 'approved' : 'closed' }),
    },
    {
      title: '置顶',
      key: 'is_pinned',
      width: 90,
      render: (row) => (row.is_pinned ? '是' : '否'),
    },
    {
      title: '发布时间',
      key: 'published_at',
      width: 170,
      render: (row) => formatDateTime(row.published_at),
    },
  ]

  if (!canEdit.value) {
    return base
  }

  base.push({
    title: '操作',
    key: 'actions',
    width: 170,
    render: (row) => [
      h(
        NButton,
        {
          size: 'small',
          secondary: true,
          style: 'margin-right: 8px;',
          onClick: () => openEdit(row),
        },
        { default: () => '编辑' },
      ),
      h(
        NButton,
        {
          size: 'small',
          type: 'error',
          secondary: true,
          onClick: () => removeAnnouncement(row.id),
        },
        { default: () => '删除' },
      ),
    ],
  })

  return base
})

function resetModal() {
  modal.id = null
  modal.form = {
    title: '',
    content: '',
    type: 'notice',
    is_pinned: false,
    is_published: true,
  }
}

function openCreate() {
  modal.mode = 'create'
  modal.show = true
  resetModal()
}

function openEdit(row: AdminAnnouncementItem) {
  modal.mode = 'edit'
  modal.show = true
  modal.id = row.id
  modal.form = {
    title: row.title,
    content: row.content,
    type: row.type,
    is_pinned: row.is_pinned,
    is_published: row.is_published,
  }
}

async function loadAnnouncements() {
  loading.value = true
  try {
    const data = await listAnnouncements({ page: page.value, size: size.value })
    rows.value = data.items
    total.value = data.total
  } catch (error) {
    message.error(resolveErrorMessage(error))
  } finally {
    loading.value = false
  }
}

async function submitAnnouncement() {
  saving.value = true
  const payload: AnnouncementPayload = { ...modal.form }
  try {
    if (modal.mode === 'create') {
      await createAnnouncement({
        title: modal.form.title,
        content: modal.form.content,
        ...payload,
      })
    } else if (modal.id) {
      await updateAnnouncement(modal.id, payload)
    }
    message.success(modal.mode === 'create' ? '公告已创建' : '公告已更新')
    modal.show = false
    await loadAnnouncements()
  } catch (error) {
    message.error(resolveErrorMessage(error))
  } finally {
    saving.value = false
  }
}

async function removeAnnouncement(id: string) {
  try {
    await deleteAnnouncement(id)
    message.success('公告已删除')
    await loadAnnouncements()
  } catch (error) {
    message.error(resolveErrorMessage(error))
  }
}

onMounted(() => {
  void loadAnnouncements()
})
</script>

<template>
  <div class="flex h-full flex-col gap-4 overflow-auto p-4">
    <PageIntro
      :title="canEdit ? '公告管理' : '公告查看'"
      :description="
        canEdit
          ? '创建、编辑并维护全站公告广播；置顶公告会在首页以非持久提醒展示。'
          : '查看当前平台公告及发布状态。'
      "
    />

    <NCard class="rounded-xl">
      <div class="flex justify-end">
        <NButton
          v-if="canEdit"
          type="primary"
          @click="openCreate"
        >
          新建公告
        </NButton>
      </div>
    </NCard>

    <NCard
      title="公告列表"
      class="rounded-xl"
    >
      <NDataTable
        remote
        :loading="loading"
        :columns="columns"
        :data="rows"
        :pagination="{
          page,
          pageSize: size,
          itemCount: total,
          onUpdatePage: (current: number) => {
            page = current
            loadAnnouncements()
          },
          onUpdatePageSize: (currentSize: number) => {
            size = currentSize
            page = 1
            loadAnnouncements()
          },
        }"
      />
    </NCard>

    <NModal
      v-model:show="modal.show"
      preset="card"
      :title="modal.mode === 'create' ? '新建公告' : '编辑公告'"
      class="max-w-3xl"
    >
      <div class="space-y-4">
        <NInput
          v-model:value="modal.form.title"
          placeholder="公告标题"
        />
        <NSelect
          v-model:value="modal.form.type"
          :options="[
            { label: '通知', value: 'notice' },
            { label: '维护', value: 'maintenance' },
            { label: '功能', value: 'feature' },
          ]"
        />
        <NInput
          v-model:value="modal.form.content"
          type="textarea"
          placeholder="公告内容"
          :autosize="{ minRows: 6, maxRows: 12 }"
        />
        <div
          class="flex items-center justify-between rounded-lg bg-neutral-100 px-4 py-3 dark:bg-neutral-850"
        >
          <span>置顶显示</span>
          <NSwitch v-model:value="modal.form.is_pinned" />
        </div>
        <div
          class="flex items-center justify-between rounded-lg bg-neutral-100 px-4 py-3 dark:bg-neutral-850"
        >
          <span>立即发布</span>
          <NSwitch v-model:value="modal.form.is_published" />
        </div>
        <div class="flex justify-end gap-3">
          <NButton @click="modal.show = false">取消</NButton>
          <NButton
            type="primary"
            :loading="saving"
            @click="submitAnnouncement"
          >
            保存
          </NButton>
        </div>
      </div>
    </NModal>
  </div>
</template>
