<script setup lang="tsx">
import { NButton, NCard, NDataTable, NDescriptions, NDescriptionsItem, NDrawer, NDrawerContent, NInput, NSelect, useMessage } from 'naive-ui'
import { computed, h, reactive, ref } from 'vue'

import {
  approveSupplementRequest,
  getSupplementRequest,
  listSupplementRequests,
  rejectSupplementRequest,
} from '@/api'
import EnumTag from '@/components/admin/EnumTag.vue'
import PageIntro from '@/components/admin/PageIntro.vue'
import { useAdminTable } from '@/composables'
import { supplementRequestTypeDict, supplementStatusDict } from '@/constants'
import { courseTypeLabel, formatDateTime, resolveErrorMessage } from '@/utils/admin'
import { dateTimeColumn, enumColumn, idColumn, userColumn } from '@/utils/table-columns'

import type { SupplementRequestItem } from '@/types/admin'
import type { DataTableColumns } from 'naive-ui'

defineOptions({
  name: 'ModerationSupplements',
})

const message = useMessage()
const actionLoading = ref(false)

const { filters, loading, pagination, refresh, rows, search } = useAdminTable(
  listSupplementRequests,
  { keyword: '', request_type: '', status: '' },
)

const detail = reactive({
  show: false,
  item: null as SupplementRequestItem | null,
  reviewNote: '',
})

const columns = computed<DataTableColumns<SupplementRequestItem>>(() => [
  idColumn('申请ID', 'id'),
  enumColumn('申请类型', 'request_type', supplementRequestTypeDict, { width: 100 }),
  userColumn('申请人', (row) => ({ brief: row.user, fallbackId: row.user_id }), { width: 150 }),
  {
    ellipsis: { tooltip: true },
    key: 'content',
    minWidth: 220,
    render: (row) =>
      row.request_type === 'teacher'
        ? `${row.teacher_name || '—'} / ${row.department_name || '未知学院'}`
        : `${row.course_name || '—'} / ${courseTypeLabel(row.course_type)}`,
    title: '申请内容',
  },
  {
    key: 'status',
    render: (row) => h(EnumTag, { dict: supplementStatusDict, value: row.status }),
    title: '状态',
    width: 100,
  },
  userColumn('审核人', (row) => ({ fallbackId: row.reviewed_by }), { width: 130 }),
  dateTimeColumn('提交时间', 'created_at'),
  {
    title: '操作',
    key: 'actions',
    width: 100,
    render: (row) =>
      h(
        NButton,
        { size: 'small', secondary: true, onClick: () => openDetail(row.id) },
        { default: () => '查看' },
      ),
  },
])

async function openDetail(id: string) {
  actionLoading.value = true
  try {
    detail.item = await getSupplementRequest(id)
    detail.reviewNote = detail.item.review_note || ''
    detail.show = true
  } catch (error) {
    message.error(resolveErrorMessage(error))
  } finally {
    actionLoading.value = false
  }
}

function closeDetail() {
  detail.show = false
  detail.item = null
  detail.reviewNote = ''
}

async function approveCurrent() {
  if (!detail.item) return
  actionLoading.value = true
  try {
    detail.item = await approveSupplementRequest(detail.item.id, detail.reviewNote || undefined)
    message.success('审核通过')
    await refresh()
  } catch (error) {
    message.error(resolveErrorMessage(error))
  } finally {
    actionLoading.value = false
  }
}

async function rejectCurrent() {
  if (!detail.item) return
  actionLoading.value = true
  try {
    detail.item = await rejectSupplementRequest(detail.item.id, detail.reviewNote)
    message.success('已驳回补录申请')
    await refresh()
  } catch (error) {
    message.error(resolveErrorMessage(error))
  } finally {
    actionLoading.value = false
  }
}
</script>

<template>
  <div class="flex h-full flex-col gap-4 overflow-auto p-4">
    <PageIntro
      title="补录审核"
      description="审核老师与课程补录申请，支持查看详情、通过与驳回。"
    />

    <NCard class="rounded-xl">
      <div class="flex flex-wrap items-center gap-3">
        <NSelect
          v-model:value="filters.status"
          clearable
          placeholder="状态"
          class="w-40"
          :options="supplementStatusDict.options()"
        />
        <NSelect
          v-model:value="filters.request_type"
          clearable
          placeholder="申请类型"
          class="w-40"
          :options="supplementRequestTypeDict.options()"
        />
        <NInput
          v-model:value="filters.keyword"
          clearable
          placeholder="搜索申请人、申请内容或联系方式"
          class="w-72"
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
      title="补录申请列表"
      class="rounded-xl"
    >
      <NDataTable
        remote
        :loading="loading"
        :columns="columns"
        :data="rows"
        :pagination="pagination"
        :scroll-x="1280"
      />
    </NCard>

    <NDrawer
      v-model:show="detail.show"
      :width="560"
    >
      <NDrawerContent title="补录申请详情">
        <div
          v-if="detail.item"
          class="space-y-4"
        >
          <NDescriptions
            bordered
            :column="1"
            label-placement="left"
          >
            <NDescriptionsItem label="申请类型">
              {{ supplementRequestTypeDict.label(detail.item.request_type) }}
            </NDescriptionsItem>
            <NDescriptionsItem label="申请人">{{ detail.item.user?.nickname || detail.item.user_id }}</NDescriptionsItem>
            <NDescriptionsItem label="状态">
              <EnumTag
                :dict="supplementStatusDict"
                :value="detail.item.status"
              />
            </NDescriptionsItem>
            <NDescriptionsItem label="联系方式">{{ detail.item.contact }}</NDescriptionsItem>
            <NDescriptionsItem
              v-if="detail.item.request_type === 'teacher'"
              label="老师姓名"
            >
              {{ detail.item.teacher_name || '—' }}
            </NDescriptionsItem>
            <NDescriptionsItem
              v-if="detail.item.request_type === 'teacher'"
              label="学院"
            >
              {{ detail.item.department_name || '—' }}
            </NDescriptionsItem>
            <NDescriptionsItem
              v-if="detail.item.request_type === 'course'"
              label="课程名称"
            >
              {{ detail.item.course_name || '—' }}
            </NDescriptionsItem>
            <NDescriptionsItem
              v-if="detail.item.request_type === 'course'"
              label="课程类型"
            >
              {{ courseTypeLabel(detail.item.course_type) }}
            </NDescriptionsItem>
            <NDescriptionsItem label="备注">{{ detail.item.remark || '—' }}</NDescriptionsItem>
            <NDescriptionsItem label="提交时间">{{ formatDateTime(detail.item.created_at) }}</NDescriptionsItem>
            <NDescriptionsItem
              v-if="detail.item.status !== 'pending'"
              label="审核时间"
            >
              {{ formatDateTime(detail.item.reviewed_at) }}
            </NDescriptionsItem>
            <NDescriptionsItem
              v-if="detail.item.approved_target_id"
              label="已创建记录"
            >
              {{ detail.item.approved_target_type }} · {{ detail.item.approved_target_id }}
            </NDescriptionsItem>
          </NDescriptions>

          <NInput
            v-model:value="detail.reviewNote"
            type="textarea"
            placeholder="填写审核备注；拒绝时必填"
            :autosize="{ minRows: 4, maxRows: 8 }"
          />

          <div class="flex justify-end gap-3">
            <NButton @click="closeDetail">关闭</NButton>
            <template v-if="detail.item.status === 'pending'">
              <NButton
                secondary
                type="warning"
                :loading="actionLoading"
                @click="rejectCurrent"
              >
                驳回
              </NButton>
              <NButton
                type="primary"
                :loading="actionLoading"
                @click="approveCurrent"
              >
                通过
              </NButton>
            </template>
          </div>
        </div>
      </NDrawerContent>
    </NDrawer>
  </div>
</template>
