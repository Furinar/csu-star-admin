<script setup lang="tsx">
import { NButton, NCard, NDataTable, NInput, NModal, NSelect, NSpace, NTag, NText, useMessage } from 'naive-ui'
import { computed, h, reactive, ref } from 'vue'

import { handleReport, listReports } from '@/api'
import EnumTag from '@/components/admin/EnumTag.vue'
import PageIntro from '@/components/admin/PageIntro.vue'
import { useAdminTable } from '@/composables'
import { reportStatusDict, reportTargetStatusDictOf, reportTargetTypeDict } from '@/constants'
import { formatDateTime, resolveErrorMessage } from '@/utils/admin'
import { dateTimeColumn, enumColumn, idColumn, textColumn, userColumn } from '@/utils/table-columns'

import type { AdminReportItem, ReportHandlePayload } from '@/types/admin'
import type { DataTableColumns } from 'naive-ui'

defineOptions({
  name: 'ModerationReports',
})

const message = useMessage()
const saving = ref(false)

const { filters, loading, pagination, refresh, rows, search } = useAdminTable(listReports, {
  status: '',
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
  idColumn('举报ID', 'id'),
  userColumn('提交用户', (row) => ({ brief: row.user, fallbackId: row.user_id })),
  enumColumn('目标类型', 'target_type', reportTargetTypeDict, { width: 130 }),
  idColumn('目标ID', 'target_id'),
  {
    ellipsis: { tooltip: true },
    key: 'target_preview',
    minWidth: 240,
    render: (row) => renderPreviewText(row),
    title: '被举报内容',
  },
  // reason 是自由文本，后端不做枚举校验，只能原样展示
  textColumn('原因', 'reason', { minWidth: 160 }),
  {
    key: 'status',
    render: (row) => h(EnumTag, { dict: reportStatusDict, value: row.status }),
    title: '状态',
    width: 100,
  },
  userColumn('处理人', (row) => ({ brief: row.processor, fallbackId: row.processor_id }), {
    width: 150,
  }),
  dateTimeColumn('提交时间', 'created_at'),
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
    await refresh()
  } catch (error) {
    message.error(resolveErrorMessage(error))
  } finally {
    saving.value = false
  }
}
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
          :options="reportStatusDict.options()"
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
      class="rounded-xl"
      title="举报列表"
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
            {{
              [
                actionModal.row?.target_preview?.status
                  ? reportTargetStatusDictOf(actionModal.row.target_type).label(actionModal.row.target_preview.status)
                  : '',
                actionModal.row?.target_preview?.created_at ? formatDateTime(actionModal.row.target_preview.created_at) : '',
              ]
                .filter(Boolean)
                .join(' · ')
            }}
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
