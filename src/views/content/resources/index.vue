<script setup lang="tsx">
import { NButton, NCard, NDataTable, NInput, NModal, NSelect, useMessage } from 'naive-ui'
import { computed, h, reactive, ref } from 'vue'

import { deleteResource, listResources } from '@/api'
import EnumTag from '@/components/admin/EnumTag.vue'
import PageIntro from '@/components/admin/PageIntro.vue'
import { useAdminTable } from '@/composables'
import { resourceStatusDict, resourceTypeDict } from '@/constants'
import { resolveErrorMessage } from '@/utils/admin'
import { dateTimeColumn, enumColumn, idColumn, textColumn, userColumn } from '@/utils/table-columns'

import type { AdminResourceItem } from '@/types/admin'
import type { DataTableColumns } from 'naive-ui'

defineOptions({
  name: 'ContentResources',
})

const message = useMessage()
const deleting = ref(false)

const { filters, loading, pagination, refresh, rows, search } = useAdminTable(listResources, {
  keyword: '',
  resource_type: '',
  status: '',
})

const deleteModal = reactive({
  show: false,
  row: null as AdminResourceItem | null,
  reason: '',
})

const columns = computed<DataTableColumns<AdminResourceItem>>(() => [
  idColumn('资源ID', 'id'),
  textColumn('标题', 'title', { minWidth: 200 }),
  textColumn('课程', 'course_name', { minWidth: 150 }),
  userColumn('上传者', (row) => ({
    brief: { id: row.uploader_id, nickname: row.uploader_name },
    fallbackId: row.uploader_id,
  }), { width: 130 }),
  enumColumn('类型', 'resource_type', resourceTypeDict, { width: 90 }),
  {
    key: 'status',
    render: (row) => h(EnumTag, { dict: resourceStatusDict, value: row.status }),
    title: '状态',
    width: 100,
  },
  { key: 'downloads', title: '下载', width: 80 },
  { key: 'views', title: '浏览', width: 80 },
  { key: 'likes', title: '点赞', width: 80 },
  { key: 'comment_count', title: '评论', width: 80 },
  dateTimeColumn('创建时间', 'created_at'),
  {
    title: '操作',
    key: 'actions',
    width: 100,
    render: (row) =>
      h(
        NButton,
        {
          size: 'small',
          secondary: true,
          type: 'error',
          disabled: row.status === 'deleted',
          onClick: () => openDeleteModal(row),
        },
        { default: () => '删除' },
      ),
  },
])

function openDeleteModal(row: AdminResourceItem) {
  deleteModal.show = true
  deleteModal.row = row
  deleteModal.reason = ''
}

function closeDeleteModal() {
  if (deleting.value) return
  deleteModal.show = false
  deleteModal.row = null
  deleteModal.reason = ''
}

async function removeResource() {
  if (!deleteModal.row) return
  const reason = deleteModal.reason.trim()
  if (!reason) {
    message.warning('请填写删除理由')
    return
  }

  try {
    deleting.value = true
    await deleteResource(deleteModal.row.id, reason)
    message.success('资源已删除')
    closeDeleteModal()
    await refresh()
  } catch (error) {
    message.error(resolveErrorMessage(error))
  } finally {
    deleting.value = false
  }
}
</script>

<template>
  <div class="flex h-full flex-col gap-4 overflow-auto p-4">
    <PageIntro
      title="资源管理"
      description="查看资源状态、活跃度，并执行资源删除。"
    />

    <NCard class="rounded-xl">
      <div class="flex flex-wrap items-center gap-3">
        <NInput
          v-model:value="filters.keyword"
          clearable
          placeholder="搜索资源标题、课程或上传者"
          class="w-72"
        />
        <NSelect
          v-model:value="filters.status"
          clearable
          placeholder="状态"
          class="w-40"
          :options="resourceStatusDict.options()"
        />
        <NSelect
          v-model:value="filters.resource_type"
          clearable
          placeholder="资源类型"
          class="w-40"
          :options="resourceTypeDict.options()"
        />
        <NButton
          type="primary"
          @click="search"
        >
          查询
        </NButton>
      </div>
    </NCard>

    <NCard
      title="资源列表"
      class="rounded-xl"
    >
      <NDataTable
        remote
        :loading="loading"
        :columns="columns"
        :data="rows"
        :pagination="pagination"
        :scroll-x="1560"
      />
    </NCard>

    <NModal
      v-model:show="deleteModal.show"
      preset="card"
      title="删除资源"
      class="max-w-xl"
      :closable="!deleting"
      :mask-closable="!deleting"
      @close="closeDeleteModal"
    >
      <div class="space-y-4">
        <div class="rounded-lg bg-neutral-100 p-3 text-sm dark:bg-neutral-850">
          <div>资源标题：{{ deleteModal.row?.title || '—' }}</div>
          <div class="mt-1">上传者：{{ deleteModal.row?.uploader_name || '—' }}</div>
        </div>
        <div class="text-sm text-neutral-500">
          删除后资源会从前台隐藏，并尝试清理已上传文件。请填写删除理由，系统会同步通知上传者。
        </div>
        <NInput
          v-model:value="deleteModal.reason"
          type="textarea"
          placeholder="请输入删除理由"
          :autosize="{ minRows: 4, maxRows: 8 }"
        />
        <div class="flex justify-end gap-3">
          <NButton @click="closeDeleteModal">
            取消
          </NButton>
          <NButton
            type="error"
            :loading="deleting"
            @click="removeResource"
          >
            确认删除
          </NButton>
        </div>
      </div>
    </NModal>
  </div>
</template>
