<script setup lang="tsx">
import { NButton, NCard, NDataTable, NDrawer, NDrawerContent, NInput, NSelect, NSpace, NText, useMessage } from 'naive-ui'
import { computed, h, onMounted, reactive, ref } from 'vue'

import { handleCorrection, listCorrections } from '@/api'
import JsonPreview from '@/components/admin/JsonPreview.vue'
import PageIntro from '@/components/admin/PageIntro.vue'
import StatusTag from '@/components/admin/StatusTag.vue'
import { formatDateTime, resolveErrorMessage } from '@/utils/admin'

import type { AdminCorrectionItem, CorrectionHandlePayload } from '@/types/admin'
import type { DataTableColumns } from 'naive-ui'

defineOptions({
  name: 'ModerationCorrections',
})

const message = useMessage()
const loading = ref(false)
const saving = ref(false)
const rows = ref<AdminCorrectionItem[]>([])
const total = ref(0)
const filters = reactive({
  status: '',
  page: 1,
  size: 10,
})
const detail = reactive<{
  show: boolean
  row: AdminCorrectionItem | null
  action: CorrectionHandlePayload['action']
  remark: string
}>({
  show: false,
  row: null,
  action: 'approve',
  remark: '',
})

const columns = computed<DataTableColumns<AdminCorrectionItem>>(() => [
  { title: '纠错ID', key: 'id', width: 160 },
  { title: '目标类型', key: 'target_type', width: 120 },
  { title: '目标ID', key: 'target_id', width: 160 },
  { title: '字段', key: 'field', width: 140 },
  { title: '建议值', key: 'suggested_value', minWidth: 220, ellipsis: { tooltip: true } },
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
    width: 100,
    render: (row) =>
      h(
        NButton,
        {
          size: 'small',
          secondary: true,
          onClick: () => openDetail(row),
        },
        { default: () => '查看' },
      ),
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

async function loadCorrections() {
  loading.value = true
  try {
    const data = await listCorrections(filters)
    rows.value = data.items
    total.value = data.total
  } catch (error) {
    message.error(resolveErrorMessage(error))
  } finally {
    loading.value = false
  }
}

async function submitAction() {
  if (!detail.row || detail.row.status !== 'pending') return
  saving.value = true
  try {
    await handleCorrection(detail.row.id, {
      action: detail.action,
      remark: detail.remark || undefined,
    })
    message.success('处理成功')
    closeDetail()
    await loadCorrections()
  } catch (error) {
    message.error(resolveErrorMessage(error))
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  void loadCorrections()
})
</script>

<template>
  <div class="flex h-full flex-col gap-4 overflow-auto p-4">
    <PageIntro
      title="纠错处理"
      description="查看纠错建议，核对建议值后执行采纳或拒绝。"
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
            { label: '已采纳', value: 'accepted' },
            { label: '已拒绝', value: 'rejected' },
          ]"
        />
        <NButton
          type="primary"
          @click="loadCorrections"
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
        :pagination="{
          page: filters.page,
          pageSize: filters.size,
          itemCount: total,
          onUpdatePage: (page: number) => {
            filters.page = page
            loadCorrections()
          },
          onUpdatePageSize: (size: number) => {
            filters.size = size
            filters.page = 1
            loadCorrections()
          },
        }"
      />
    </NCard>

    <NDrawer
      v-model:show="detail.show"
      :width="520"
    >
      <NDrawerContent title="纠错详情">
        <div
          v-if="detail.row"
          class="space-y-4"
        >
          <div class="grid grid-cols-2 gap-3 text-sm">
            <div>目标类型：{{ detail.row.target_type }}</div>
            <div>目标 ID：{{ detail.row.target_id }}</div>
            <div>纠错字段：{{ detail.row.field }}</div>
            <div>状态：<StatusTag :value="detail.row.status" /></div>
          </div>

          <NCard
            size="small"
            title="建议值"
          >
            <div class="whitespace-pre-wrap break-all text-sm">{{ detail.row.suggested_value }}</div>
          </NCard>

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
