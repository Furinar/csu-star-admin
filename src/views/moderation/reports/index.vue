<script setup lang="tsx">
import { NButton, NCard, NDataTable, NInput, NModal, NSelect, NSpace, NTag, NText, useMessage } from 'naive-ui'
import { computed, h, onMounted, reactive, ref } from 'vue'

import { handleReport, listReports } from '@/api'
import PageIntro from '@/components/admin/PageIntro.vue'
import StatusTag from '@/components/admin/StatusTag.vue'
import { formatDateTime, resolveErrorMessage } from '@/utils/admin'

import type { AdminReportItem, ReportHandlePayload } from '@/types/admin'
import type { DataTableColumns } from 'naive-ui'

defineOptions({
  name: 'ModerationReports',
})

const message = useMessage()
const loading = ref(false)
const saving = ref(false)
const rows = ref<AdminReportItem[]>([])
const total = ref(0)
const filters = reactive({
  status: '',
  page: 1,
  size: 10,
})

const actionModal = reactive<{
  show: boolean
  row: AdminReportItem | null
  action: ReportHandlePayload['action']
  remark: string
}>({
  show: false,
  row: null,
  action: 'resolve',
  remark: '',
})

function renderPreviewText(row: AdminReportItem) {
  const preview = row.target_preview
  if (!preview) return '—'
  const meta = [preview.subtitle, preview.author_name].filter(Boolean).join(' · ')
  return [preview.title, meta, preview.content].filter(Boolean).join('\n')
}

const columns = computed<DataTableColumns<AdminReportItem>>(() => [
  { title: '举报ID', key: 'id', width: 160 },
  {
    title: '提交用户',
    key: 'user',
    minWidth: 140,
    render: (row) => row.user?.nickname || row.user_id,
  },
  { title: '目标类型', key: 'target_type', width: 130 },
  { title: '目标ID', key: 'target_id', width: 160 },
  {
    title: '被举报内容',
    key: 'target_preview',
    minWidth: 260,
    ellipsis: { tooltip: true },
    render: (row) => renderPreviewText(row),
  },
  { title: '原因', key: 'reason', minWidth: 180, ellipsis: { tooltip: true } },
  {
    title: '状态',
    key: 'status',
    width: 110,
    render: (row) => h(StatusTag, { value: row.status }),
  },
  {
    title: '提交时间',
    key: 'created_at',
    width: 170,
    render: (row) => formatDateTime(row.created_at),
  },
  {
    title: '操作',
    key: 'actions',
    width: 170,
    render: (row) => {
      if (row.status !== 'pending') {
        return h(NText, { depth: 3 }, { default: () => '已处理' })
      }
      return h(
        NSpace,
        { size: 8 },
        {
          default: () => [
            h(
              NButton,
              {
                size: 'small',
                type: 'primary',
                onClick: () => openAction(row, 'resolve'),
              },
              { default: () => '通过' },
            ),
            h(
              NButton,
              {
                size: 'small',
                secondary: true,
                type: 'warning',
                onClick: () => openAction(row, 'dismiss'),
              },
              { default: () => '驳回' },
            ),
          ],
        },
      )
    },
  },
])

function openAction(row: AdminReportItem, action: ReportHandlePayload['action']) {
  actionModal.show = true
  actionModal.row = row
  actionModal.action = action
  actionModal.remark = ''
}

function closeAction() {
  actionModal.show = false
  actionModal.row = null
  actionModal.remark = ''
}

async function loadReports() {
  loading.value = true
  try {
    const data = await listReports(filters)
    rows.value = data.items
    total.value = data.total
  } catch (error) {
    message.error(resolveErrorMessage(error))
  } finally {
    loading.value = false
  }
}

async function submitAction() {
  if (!actionModal.row) return
  saving.value = true
  try {
    await handleReport(actionModal.row.id, {
      action: actionModal.action,
      remark: actionModal.remark || undefined,
    })
    message.success('处理成功')
    closeAction()
    await loadReports()
  } catch (error) {
    message.error(resolveErrorMessage(error))
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  void loadReports()
})
</script>

<template>
  <div class="flex h-full flex-col gap-4 overflow-auto p-4">
    <PageIntro
      title="举报处理"
      description="审核员和管理员可统一处理用户提交的举报。"
    />

    <NCard class="rounded-xl">
      <div class="flex flex-wrap items-center gap-3">
        <NSelect
          v-model:value="filters.status"
          placeholder="状态筛选"
          clearable
          class="w-44"
          :options="[
            { label: '待处理', value: 'pending' },
            { label: '已解决', value: 'resolved' },
            { label: '已驳回', value: 'dismissed' },
          ]"
        />
        <NButton
          type="primary"
          @click="loadReports"
        >
          查询
        </NButton>
      </div>
    </NCard>

    <NCard
      class="rounded-xl"
      title="举报列表"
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
            loadReports()
          },
          onUpdatePageSize: (size: number) => {
            filters.size = size
            filters.page = 1
            loadReports()
          },
        }"
      />
    </NCard>

    <NModal
      v-model:show="actionModal.show"
      preset="card"
      title="处理举报"
      class="max-w-xl"
    >
      <div class="space-y-4">
        <NTag
          :type="actionModal.action === 'resolve' ? 'success' : 'warning'"
          :bordered="false"
        >
          {{ actionModal.action === 'resolve' ? '标记为已解决' : '标记为已驳回' }}
        </NTag>
        <div class="rounded-lg bg-neutral-100 p-3 text-sm dark:bg-neutral-850">
          <div>举报原因：{{ actionModal.row?.reason || '—' }}</div>
          <div class="mt-1">详情说明：{{ actionModal.row?.description || '—' }}</div>
        </div>
        <div class="rounded-lg bg-neutral-100 p-3 text-sm dark:bg-neutral-850">
          <div class="font-medium">{{ actionModal.row?.target_preview?.title || '被举报内容' }}</div>
          <div
            v-if="actionModal.row?.target_preview?.subtitle || actionModal.row?.target_preview?.author_name"
            class="mt-1 text-neutral-500"
          >
            {{ [actionModal.row?.target_preview?.subtitle, actionModal.row?.target_preview?.author_name].filter(Boolean).join(' · ') }}
          </div>
          <div class="mt-2 whitespace-pre-wrap">{{ actionModal.row?.target_preview?.content || '暂无可展示内容' }}</div>
          <div
            v-if="actionModal.row?.target_preview?.status || actionModal.row?.target_preview?.created_at"
            class="mt-2 text-xs text-neutral-500"
          >
            {{ [actionModal.row?.target_preview?.status, actionModal.row?.target_preview?.created_at ? formatDateTime(actionModal.row.target_preview.created_at) : ''].filter(Boolean).join(' · ') }}
          </div>
        </div>
        <NInput
          v-model:value="actionModal.remark"
          type="textarea"
          placeholder="可选填写处理备注"
          :autosize="{ minRows: 4, maxRows: 8 }"
        />
        <div class="flex justify-end gap-3">
          <NButton @click="closeAction">取消</NButton>
          <NButton
            type="primary"
            :loading="saving"
            @click="submitAction"
          >
            确认处理
          </NButton>
        </div>
      </div>
    </NModal>
  </div>
</template>
