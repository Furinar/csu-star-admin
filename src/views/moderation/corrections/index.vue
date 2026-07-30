<script setup lang="tsx">
import { NAlert, NButton, NCard, NDataTable, NDrawer, NDrawerContent, NInput, NSelect, NText, useMessage } from 'naive-ui'
import { computed, h, reactive, ref } from 'vue'

import { handleCorrection, listCorrections } from '@/api'
import EnumTag from '@/components/admin/EnumTag.vue'
import PageIntro from '@/components/admin/PageIntro.vue'
import { useAdminTable } from '@/composables'
import {
  correctionFieldDictOf,
  correctionStatusDict,
  correctionTargetTypeDict,
} from '@/constants'
import { formatDateTime, resolveErrorMessage } from '@/utils/admin'
import { dateTimeColumn, enumColumn, idColumn, userColumn } from '@/utils/table-columns'

import type { AdminCorrectionItem, CorrectionHandlePayload } from '@/types/admin'
import type { DataTableColumns } from 'naive-ui'

defineOptions({
  name: 'ModerationCorrections',
})

const message = useMessage()
const saving = ref(false)

const { filters, loading, pagination, refresh, rows, search } = useAdminTable(listCorrections, {
  status: '',
})

const detail = reactive<{
  action: CorrectionHandlePayload['action']
  remark: string
  row: AdminCorrectionItem | null
  show: boolean
}>({
  action: 'approve',
  remark: '',
  row: null,
  show: false,
})

/** 有中文名（如学院）时优先显示中文名，否则显示原始值。 */
function displayValue(raw?: null | string, display?: null | string) {
  if (display) return display
  return raw && raw.trim() !== '' ? raw : '（空）'
}

function fieldLabel(row: AdminCorrectionItem) {
  return correctionFieldDictOf(row.target_type).label(row.field)
}

const columns = computed<DataTableColumns<AdminCorrectionItem>>(() => [
  idColumn('纠错ID', 'id'),
  userColumn('提交人', (row) => ({ brief: row.user, fallbackId: row.user_id })),
  enumColumn('目标类型', 'target_type', correctionTargetTypeDict, { width: 100 }),
  idColumn('目标ID', 'target_id'),
  {
    key: 'field',
    // 字段名按目标类型取字典：'name' 对课程是「课程名称」、对教师是「教师姓名」
    render: (row) => fieldLabel(row),
    title: '纠错字段',
    width: 120,
  },
  {
    ellipsis: { tooltip: true },
    key: 'current_value',
    // 只给「建议值」而不给「当前值」，审核员无从判断这条建议是否该采纳
    render: (row) => displayValue(row.current_value, row.current_value_display),
    title: '当前值',
    minWidth: 160,
  },
  {
    ellipsis: { tooltip: true },
    key: 'suggested_value',
    render: (row) => displayValue(row.suggested_value, row.suggested_value_display),
    title: '建议值',
    minWidth: 160,
  },
  {
    key: 'status',
    render: (row) => h(EnumTag, { dict: correctionStatusDict, value: row.status }),
    title: '状态',
    width: 100,
  },
  userColumn('处理人', (row) => ({ brief: row.processor, fallbackId: row.processor_id }), {
    width: 150,
  }),
  dateTimeColumn('提交时间', 'created_at'),
  {
    key: 'actions',
    render: (row) =>
      h(
        NButton,
        {
          onClick: () => openDetail(row),
          secondary: true,
          size: 'small',
        },
        { default: () => '查看' },
      ),
    title: '操作',
    width: 90,
  },
])

function openDetail(row: AdminCorrectionItem) {
  detail.show = true
  detail.row = row
  detail.action = 'approve'
  detail.remark = ''
}

function closeDetail() {
  detail.show = false
  detail.row = null
  detail.remark = ''
}

function approveCurrent() {
  detail.action = 'approve'
  void submitAction()
}

function rejectCurrent() {
  detail.action = 'reject'
  void submitAction()
}

async function submitAction() {
  if (!detail.row || detail.row.status !== 'pending') return
  saving.value = true
  try {
    await handleCorrection(detail.row.id, {
      action: detail.action,
      remark: detail.remark || undefined,
    })
    message.success(detail.action === 'approve' ? '已采纳' : '已拒绝')
    closeDetail()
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
      title="纠错处理"
      description="对比当前值与建议值，核对无误后执行采纳或拒绝。"
    />

    <NCard class="rounded-xl">
      <div class="flex flex-wrap items-center gap-3">
        <NSelect
          v-model:value="filters.status"
          placeholder="状态筛选"
          clearable
          class="w-44"
          :options="correctionStatusDict.options()"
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
      title="纠错列表"
    >
      <NDataTable
        remote
        :loading="loading"
        :columns="columns"
        :data="rows"
        :pagination="pagination"
        :scroll-x="1500"
      />
    </NCard>

    <NDrawer
      v-model:show="detail.show"
      :width="560"
    >
      <NDrawerContent title="纠错详情">
        <div
          v-if="detail.row"
          class="space-y-4"
        >
          <NAlert
            v-if="detail.row.target_missing"
            type="warning"
            :bordered="false"
          >
            纠错目标已被删除，当前值不可用，采纳将会失败。
          </NAlert>

          <div class="grid grid-cols-2 gap-3 text-sm">
            <div>目标类型：{{ correctionTargetTypeDict.label(detail.row.target_type) }}</div>
            <div>纠错字段：{{ fieldLabel(detail.row) }}</div>
            <div>目标 ID：{{ detail.row.target_id }}</div>
            <div>状态：<EnumTag :dict="correctionStatusDict" :value="detail.row.status" /></div>
            <div>提交人：{{ detail.row.user?.nickname || detail.row.user_id }}</div>
            <div>提交时间：{{ formatDateTime(detail.row.created_at) }}</div>
          </div>

          <NCard
            size="small"
            title="修改对比"
          >
            <div class="space-y-2 text-sm">
              <div>
                <div class="text-xs opacity-60">当前值</div>
                <div class="whitespace-pre-wrap break-all">
                  {{ displayValue(detail.row.current_value, detail.row.current_value_display) }}
                </div>
              </div>
              <div class="text-center text-xs opacity-60">↓</div>
              <div>
                <div class="text-xs opacity-60">建议值</div>
                <div class="whitespace-pre-wrap break-all font-medium">
                  {{ displayValue(detail.row.suggested_value, detail.row.suggested_value_display) }}
                </div>
              </div>
            </div>
          </NCard>

          <div
            v-if="detail.row.status !== 'pending'"
            class="grid grid-cols-2 gap-3 text-sm"
          >
            <div>处理人：{{ detail.row.processor?.nickname || detail.row.processor_id || '—' }}</div>
            <div>处理时间：{{ formatDateTime(detail.row.processed_at) }}</div>
            <div class="col-span-2">处理备注：{{ detail.row.process_note || '—' }}</div>
          </div>

          <NInput
            v-if="detail.row.status === 'pending'"
            v-model:value="detail.remark"
            type="textarea"
            placeholder="可选填写审核备注"
            :autosize="{ minRows: 4, maxRows: 8 }"
          />

          <div class="flex justify-end gap-3">
            <NButton @click="closeDetail">关闭</NButton>
            <template v-if="detail.row.status === 'pending'">
              <NButton
                secondary
                type="warning"
                :loading="saving && detail.action === 'reject'"
                @click="rejectCurrent"
              >
                拒绝
              </NButton>
              <NButton
                type="primary"
                :loading="saving && detail.action === 'approve'"
                @click="approveCurrent"
              >
                采纳
              </NButton>
            </template>
          </div>
        </div>
        <NText
          v-else
          depth="3"
        >
          暂无数据
        </NText>
      </NDrawerContent>
    </NDrawer>
  </div>
</template>
