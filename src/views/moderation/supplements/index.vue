<script setup lang="tsx">
import { NButton, NCard, NDataTable, NDescriptions, NDescriptionsItem, NDrawer, NDrawerContent, NInput, NSelect, NSpace, useMessage } from 'naive-ui'
import { computed, h, onMounted, reactive, ref } from 'vue'

import {
  approveSupplementRequest,
  getSupplementRequest,
  listSupplementRequests,
  rejectSupplementRequest,
} from '@/api'
import PageIntro from '@/components/admin/PageIntro.vue'
import StatusTag from '@/components/admin/StatusTag.vue'
import { courseTypeLabel, formatDateTime, resolveErrorMessage } from '@/utils/admin'

import type { SupplementRequestItem } from '@/types/admin'
import type { DataTableColumns } from 'naive-ui'

defineOptions({
  name: 'ModerationSupplements',
})

const message = useMessage()
const loading = ref(false)
const actionLoading = ref(false)
const rows = ref<SupplementRequestItem[]>([])
const total = ref(0)
const filters = reactive({
  status: '',
  request_type: '',
  keyword: '',
  page: 1,
  size: 10,
})
const detail = reactive({
  show: false,
  item: null as SupplementRequestItem | null,
  reviewNote: '',
})

const columns = computed<DataTableColumns<SupplementRequestItem>>(() => [
  { title: '申请ID', key: 'id', width: 160 },
  { title: '申请类型', key: 'request_type', width: 110 },
  { title: '申请人', key: 'user', width: 150, render: (row) => row.user?.nickname || row.user_id },
  {
    title: '申请内容',
    key: 'content',
    minWidth: 240,
    render: (row) =>
      row.request_type === 'teacher'
        ? `${row.teacher_name || '—'} / ${row.department_name || '未知学院'}`
        : `${row.course_name || '—'} / ${courseTypeLabel(row.course_type)}`,
  },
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
        { size: 'small', secondary: true, onClick: () => openDetail(row.id) },
        { default: () => '查看' },
      ),
  },
])

async function loadSupplements() {
  loading.value = true
  try {
    const data = await listSupplementRequests(filters)
    rows.value = data.items
    total.value = data.total
  } catch (error) {
    message.error(resolveErrorMessage(error))
  } finally {
    loading.value = false
  }
}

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
    await loadSupplements()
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
    await loadSupplements()
  } catch (error) {
    message.error(resolveErrorMessage(error))
  } finally {
    actionLoading.value = false
  }
}

onMounted(() => {
  void loadSupplements()
})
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
          :options="[
            { label: '待处理', value: 'pending' },
            { label: '已通过', value: 'approved' },
            { label: '已驳回', value: 'rejected' },
          ]"
        />
        <NSelect
          v-model:value="filters.request_type"
          clearable
          placeholder="申请类型"
          class="w-40"
          :options="[
            { label: '老师', value: 'teacher' },
            { label: '课程', value: 'course' },
          ]"
        />
        <NInput
          v-model:value="filters.keyword"
          clearable
          placeholder="搜索申请人、课程、老师或联系方式"
          class="w-72"
        />
        <NButton
          type="primary"
          @click="loadSupplements"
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
        :pagination="{
          page: filters.page,
          pageSize: filters.size,
          itemCount: total,
          onUpdatePage: (page: number) => {
            filters.page = page
            loadSupplements()
          },
          onUpdatePageSize: (size: number) => {
            filters.size = size
            filters.page = 1
            loadSupplements()
          },
        }"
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
            <NDescriptionsItem label="申请类型">{{ detail.item.request_type }}</NDescriptionsItem>
            <NDescriptionsItem label="申请人">{{ detail.item.user?.nickname || detail.item.user_id }}</NDescriptionsItem>
            <NDescriptionsItem label="状态"><StatusTag :value="detail.item.status" /></NDescriptionsItem>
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
              v-if="detail.item.request_type === 'teacher'"
              label="关联课程"
            >
              {{ detail.item.related_course_names?.length ? detail.item.related_course_names.join('、') : (detail.item.related_course_name || '—') }}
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
            <NDescriptionsItem
              v-if="detail.item.request_type === 'course'"
              label="关联教师"
            >
              {{ detail.item.related_teacher_names?.length ? detail.item.related_teacher_names.join('、') : '—' }}
            </NDescriptionsItem>
            <NDescriptionsItem label="备注">{{ detail.item.remark || '—' }}</NDescriptionsItem>
            <NDescriptionsItem label="提交时间">{{ formatDateTime(detail.item.created_at) }}</NDescriptionsItem>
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
