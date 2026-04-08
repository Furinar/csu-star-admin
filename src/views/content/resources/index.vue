<script setup lang="tsx">
import { NButton, NCard, NDataTable, NInput, NModal, NSelect, useMessage } from 'naive-ui'
import { computed, h, onMounted, reactive, ref } from 'vue'

import { deleteResource, listResources } from '@/api'
import PageIntro from '@/components/admin/PageIntro.vue'
import StatusTag from '@/components/admin/StatusTag.vue'
import { formatDateTime, resolveErrorMessage } from '@/utils/admin'

import type { AdminResourceItem } from '@/types/admin'
import type { DataTableColumns } from 'naive-ui'

defineOptions({
  name: 'ContentResources',
})

const message = useMessage()
const loading = ref(false)
const deleting = ref(false)
const rows = ref<AdminResourceItem[]>([])
const total = ref(0)
const filters = reactive({
  status: '',
  keyword: '',
  resource_type: '',
  page: 1,
  size: 10,
})
const deleteModal = reactive({
  show: false,
  row: null as AdminResourceItem | null,
  reason: '',
})

const columns = computed<DataTableColumns<AdminResourceItem>>(() => [
  { title: '资源ID', key: 'id', width: 160 },
  { title: '标题', key: 'title', minWidth: 220 },
  { title: '课程', key: 'course_name', minWidth: 160 },
  { title: '上传者', key: 'uploader_name', width: 140 },
  { title: '类型', key: 'resource_type', width: 120 },
  {
    title: '状态',
    key: 'status',
    width: 110,
    render: (row) => h(StatusTag, { value: row.status }),
  },
  { title: '下载', key: 'downloads', width: 80 },
  { title: '浏览', key: 'views', width: 80 },
  { title: '点赞', key: 'likes', width: 80 },
  {
    title: '创建时间',
    key: 'created_at',
    width: 170,
    render: (row) => formatDateTime(row.created_at),
  },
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

async function loadResources() {
  loading.value = true
  try {
    const data = await listResources(filters)
    rows.value = data.items
    total.value = data.total
  } catch (error) {
    message.error(resolveErrorMessage(error))
  } finally {
    loading.value = false
  }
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
    await loadResources()
  } catch (error) {
    message.error(resolveErrorMessage(error))
  } finally {
    deleting.value = false
  }
}

onMounted(() => {
  void loadResources()
})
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
          :options="[
            { label: '草稿', value: 'draft' },
            { label: '待审核', value: 'pending' },
            { label: '已通过', value: 'approved' },
            { label: '已拒绝', value: 'rejected' },
            { label: '已删除', value: 'deleted' },
          ]"
        />
        <NInput
          v-model:value="filters.resource_type"
          clearable
          placeholder="资源类型"
          class="w-40"
        />
        <NButton
          type="primary"
          @click="loadResources"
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
        :pagination="{
          page: filters.page,
          pageSize: filters.size,
          itemCount: total,
          onUpdatePage: (page: number) => {
            filters.page = page
            loadResources()
          },
          onUpdatePageSize: (size: number) => {
            filters.size = size
            filters.page = 1
            loadResources()
          },
        }"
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
