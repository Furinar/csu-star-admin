<script setup lang="tsx">
import { NButton, NCard, NDataTable, NDrawer, NDrawerContent, NInput, NSelect, useMessage } from 'naive-ui'
import { computed, h, onMounted, reactive, ref } from 'vue'

import { listAuditLogs } from '@/api'
import JsonPreview from '@/components/admin/JsonPreview.vue'
import PageIntro from '@/components/admin/PageIntro.vue'
import { formatDateTime, resolveErrorMessage, roleLabel } from '@/utils/admin'

import type { AdminAuditLogItem } from '@/types/admin'
import type { DataTableColumns } from 'naive-ui'

defineOptions({
  name: 'SystemAuditLogs',
})

const message = useMessage()
const loading = ref(false)
const rows = ref<AdminAuditLogItem[]>([])
const total = ref(0)
const filters = reactive({
  action: '',
  operator_id: '',
  target_type: '',
  page: 1,
  size: 10,
})
const detail = reactive({
  show: false,
  row: null as AdminAuditLogItem | null,
})

const columns = computed<DataTableColumns<AdminAuditLogItem>>(() => [
  { title: '日志ID', key: 'id', width: 160 },
  { title: '动作', key: 'action', width: 150 },
  { title: '对象类型', key: 'target_type', width: 140 },
  { title: '对象ID', key: 'target_id', width: 160 },
  {
    title: '操作人',
    key: 'operator',
    minWidth: 180,
    render: (row) =>
      row.operator?.nickname
        ? `${row.operator.nickname} · ${roleLabel(row.operator.role || null)}`
        : row.operator_id,
  },
  {
    title: '时间',
    key: 'created_at',
    width: 170,
    render: (row) => formatDateTime(row.created_at),
  },
  {
    title: '详情',
    key: 'detail',
    width: 100,
    render: (row) =>
      h(
        NButton,
        { size: 'small', secondary: true, onClick: () => (detail.show = true, detail.row = row) },
        { default: () => '查看' },
      ),
  },
])

async function loadAuditLogs() {
  loading.value = true
  try {
    const data = await listAuditLogs(filters)
    rows.value = data.items
    total.value = data.total
  } catch (error) {
    message.error(resolveErrorMessage(error))
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  void loadAuditLogs()
})
</script>

<template>
  <div class="flex h-full flex-col gap-4 overflow-auto p-4">
    <PageIntro
      title="审计日志"
      description="追踪后台关键操作，查看对象变更与处理原因。"
    />

    <NCard class="rounded-xl">
      <div class="flex flex-wrap items-center gap-3">
        <NInput
          v-model:value="filters.action"
          clearable
          placeholder="动作"
          class="w-40"
        />
        <NInput
          v-model:value="filters.target_type"
          clearable
          placeholder="对象类型"
          class="w-40"
        />
        <NInput
          v-model:value="filters.operator_id"
          clearable
          placeholder="操作人 ID"
          class="w-44"
        />
        <NButton
          type="primary"
          @click="loadAuditLogs"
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
        :pagination="{
          page: filters.page,
          pageSize: filters.size,
          itemCount: total,
          onUpdatePage: (page: number) => {
            filters.page = page
            loadAuditLogs()
          },
          onUpdatePageSize: (size: number) => {
            filters.size = size
            filters.page = 1
            loadAuditLogs()
          },
        }"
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
            <div>动作：{{ detail.row.action }}</div>
            <div>对象类型：{{ detail.row.target_type }}</div>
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
