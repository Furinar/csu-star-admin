<script setup lang="tsx">
import { NButton, NCard, NDataTable, NInput, NModal, NSelect, NSwitch, NTag, useMessage } from 'naive-ui'
import { computed, h, reactive, ref } from 'vue'

import {
  createAnnouncement,
  deleteAnnouncement,
  listAnnouncements,
  updateAnnouncement,
} from '@/api'
import PageIntro from '@/components/admin/PageIntro.vue'
import { useAdminTable } from '@/composables'
import { announcementPublishDict, announcementTypeDict, pinnedDict } from '@/constants'
import { useUserStore } from '@/stores'
import { resolveErrorMessage } from '@/utils/admin'
import { boolColumn, dateTimeColumn, enumColumn, idColumn, textColumn } from '@/utils/table-columns'

import type { AdminAnnouncementItem, AnnouncementPayload, AnnouncementType } from '@/types/admin'
import type { DataTableColumns } from 'naive-ui'

defineOptions({
  name: 'ContentAnnouncements',
})

const message = useMessage()
const userStore = useUserStore()
const canEdit = computed(() => userStore.user.role === 'admin')
const saving = ref(false)

const { loading, pagination, refresh, rows } = useAdminTable(listAnnouncements, {})

const modal = reactive<{
  show: boolean
  mode: 'create' | 'edit'
  id: string | null
  form: {
    title: string
    content: string
    type: AnnouncementType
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
    idColumn('公告ID', 'id'),
    textColumn('标题', 'title', { minWidth: 220 }),
    enumColumn('类型', 'type', announcementTypeDict, { width: 100 }),
    {
      key: 'is_published',
      // 后端列表是 Unscoped() 查询，软删除的公告也在里面。
      // 已删除必须压过发布状态显示，否则管理员会把一条删掉的公告当成在线公告。
      render: (row) =>
        row.deleted_at
          ? h(NTag, { bordered: false, size: 'small', type: 'error' }, { default: () => '已删除' })
          : h(
              NTag,
              {
                bordered: false,
                size: 'small',
                type: announcementPublishDict.tagType(row.is_published),
              },
              { default: () => announcementPublishDict.label(row.is_published) },
            ),
      title: '发布状态',
      width: 110,
    },
    boolColumn('置顶', 'is_pinned', pinnedDict, { width: 90 }),
    dateTimeColumn('发布时间', 'published_at'),
    dateTimeColumn('过期时间', 'expires_at'),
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
          disabled: !!row.deleted_at,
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
          disabled: !!row.deleted_at,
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
    await refresh()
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
    await refresh()
  } catch (error) {
    message.error(resolveErrorMessage(error))
  }
}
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
        :pagination="pagination"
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
          :options="announcementTypeDict.options()"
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
