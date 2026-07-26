<script setup lang="tsx">
import { NButton, NCard, NDataTable, NDrawer, NDrawerContent, NInput, NSelect } from 'naive-ui'
import { computed, h, reactive } from 'vue'

import { listAuditLogs } from '@/api'
import CopyableId from '@/components/admin/CopyableId.vue'
import JsonPreview from '@/components/admin/JsonPreview.vue'
import PageIntro from '@/components/admin/PageIntro.vue'
import { useAdminTable } from '@/composables'
import { auditActionDict, auditActionLabel, auditTargetTypeDict } from '@/constants'
import { formatDateTime } from '@/utils/admin'
import { dateTimeColumn, enumColumn, idColumn, userColumn } from '@/utils/table-columns'

import type { AdminAuditLogItem } from '@/types/admin'
import type { DataTableColumns } from 'naive-ui'

defineOptions({
  name: 'SystemAuditLogs',
})

const { filters, loading, pagination, rows, search } = useAdminTable(listAuditLogs, {
  action: '',
  operator_id: '',
  target_type: '',
})

const detail = reactive({
  row: null as AdminAuditLogItem | null,
  show: false,
})

const columns = computed<DataTableColumns<AdminAuditLogItem>>(() => [
  idColumn('日志ID', 'id'),
  {
    key: 'action',
    // action 单独一列不足以表意：后端把 approve 复用在了十余种操作上，
    // 必须结合 target_type 才能说清「这条日志到底干了什么」。
    render: (row) => auditActionLabel(row.action, row.target_type),
    title: '动作',
    width: 130,
  },
  enumColumn('对象类型', 'target_type', auditTargetTypeDict, { width: 130 }),
  {
    key: 'target_name',
    minWidth: 160,
    render: (row) =>
      row.target_name ? row.target_name : h(CopyableId, { empty: '—', value: row.target_id }),
    title: '操作对象',
  },
  userColumn('操作人', (row) => ({ brief: row.operator, fallbackId: row.operator_id })),
  dateTimeColumn('时间', 'created_at'),
  {
    key: 'detail',
    render: (row) =>
      h(
        NButton,
        {
          onClick: () => {
            detail.row = row
            detail.show = true
          },
          secondary: true,
          size: 'small',
        },
        { default: () => '查看' },
      ),
    title: '详情',
    width: 90,
  },
])
</script>

<template>
  <div class="flex h-full flex-col gap-4 overflow-auto p-4">
    <PageIntro
      title="审计日志"
      description="追踪后台关键操作，查看对象变更与处理原因。"
    />

    <NCard class="rounded-xl">
      <div class="flex flex-wrap items-center gap-3">
        <NSelect
          v-model:value="filters.action"
          clearable
          placeholder="动作"
          class="w-44"
          :options="auditActionDict.options()"
        />
        <NSelect
          v-model:value="filters.target_type"
          clearable
          placeholder="对象类型"
          class="w-44"
          :options="auditTargetTypeDict.options()"
        />
        <NInput
          v-model:value="filters.operator_id"
          clearable
          placeholder="操作人 ID"
          class="w-44"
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
      title="审计日志列表"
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

    <NDrawer
      v-model:show="detail.show"
      :width="620"
    >
      <NDrawerContent title="日志详情">
        <div
          v-if="detail.row"
          class="space-y-4"
        >
          <div class="grid grid-cols-2 gap-3 text-sm">
            <div>动作：{{ auditActionLabel(detail.row.action, detail.row.target_type) }}</div>
            <div>对象类型：{{ auditTargetTypeDict.label(detail.row.target_type) }}</div>
            <div>操作对象：{{ detail.row.target_name || '—' }}</div>
            <div>对象 ID：{{ detail.row.target_id }}</div>
            <div>时间：{{ formatDateTime(detail.row.created_at) }}</div>
          </div>
          <NCard
            size="small"
            title="旧值"
          >
            <JsonPreview :value="detail.row.old_values || null" />
          </NCard>
          <NCard
            size="small"
            title="新值"
          >
            <JsonPreview :value="detail.row.new_values || null" />
          </NCard>
          <NCard
            size="small"
            title="原因"
          >
            <div class="whitespace-pre-wrap break-all text-sm">
              {{ detail.row.reason || '—' }}
            </div>
          </NCard>
        </div>
      </NDrawerContent>
    </NDrawer>
  </div>
</template>
