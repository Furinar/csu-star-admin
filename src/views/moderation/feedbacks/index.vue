<script setup lang="tsx">
import { NButton, NCard, NDataTable, NInput, NModal, NSelect, useMessage } from 'naive-ui'
import { computed, h, onMounted, reactive, ref } from 'vue'

import { listFeedbacks, replyFeedback } from '@/api'
import PageIntro from '@/components/admin/PageIntro.vue'
import StatusTag from '@/components/admin/StatusTag.vue'
import { formatDateTime, resolveErrorMessage } from '@/utils/admin'

import type { AdminFeedbackItem } from '@/types/admin'
import type { DataTableColumns } from 'naive-ui'

defineOptions({
  name: 'ModerationFeedbacks',
})

const message = useMessage()
const loading = ref(false)
const saving = ref(false)
const rows = ref<AdminFeedbackItem[]>([])
const total = ref(0)
const filters = reactive({
  status: '',
  page: 1,
  size: 10,
})
const replyModal = reactive({
  show: false,
  row: null as AdminFeedbackItem | null,
  reply: '',
  status: 'resolved',
})

const columns = computed<DataTableColumns<AdminFeedbackItem>>(() => [
  { title: '反馈ID', key: 'id', width: 160 },
  { title: '类型', key: 'type', width: 120 },
  { title: '标题', key: 'title', minWidth: 200 },
  { title: '用户', key: 'user', width: 150, render: (row) => row.user?.nickname || row.user_id },
  {
    title: '状态',
    key: 'status',
    width: 120,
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
          type: 'primary',
          secondary: true,
          onClick: () => openReply(row),
        },
        { default: () => row.reply ? '查看回复' : '回复' },
      ),
  },
])

function openReply(row: AdminFeedbackItem) {
  replyModal.show = true
  replyModal.row = row
  replyModal.reply = row.reply || ''
  replyModal.status = row.status === 'closed' ? 'closed' : 'resolved'
}

function closeReply() {
  replyModal.show = false
  replyModal.row = null
  replyModal.reply = ''
  replyModal.status = 'resolved'
}

async function loadFeedbacks() {
  loading.value = true
  try {
    const data = await listFeedbacks(filters)
    rows.value = data.items
    total.value = data.total
  } catch (error) {
    message.error(resolveErrorMessage(error))
  } finally {
    loading.value = false
  }
}

async function submitReply() {
  if (!replyModal.row) return
  saving.value = true
  try {
    await replyFeedback(replyModal.row.id, {
      reply: replyModal.reply,
      status: replyModal.status as 'processing' | 'resolved' | 'closed',
    })
    message.success('回复成功')
    closeReply()
    await loadFeedbacks()
  } catch (error) {
    message.error(resolveErrorMessage(error))
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  void loadFeedbacks()
})
</script>

<template>
  <div class="flex h-full flex-col gap-4 overflow-auto p-4">
    <PageIntro
      title="反馈回复"
      description="集中处理用户反馈，补充回复并推进状态。"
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
            { label: '处理中', value: 'processing' },
            { label: '已解决', value: 'resolved' },
            { label: '已关闭', value: 'closed' },
          ]"
        />
        <NButton
          type="primary"
          @click="loadFeedbacks"
        >
          查询
        </NButton>
      </div>
    </NCard>

    <NCard
      class="rounded-xl"
      title="反馈列表"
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
            loadFeedbacks()
          },
          onUpdatePageSize: (size: number) => {
            filters.size = size
            filters.page = 1
            loadFeedbacks()
          },
        }"
      />
    </NCard>

    <NModal
      v-model:show="replyModal.show"
      preset="card"
      title="反馈回复"
      class="max-w-2xl"
    >
      <div
        v-if="replyModal.row"
        class="space-y-4"
      >
        <div class="rounded-lg bg-neutral-100 p-3 text-sm dark:bg-neutral-850">
          <div class="font-medium">{{ replyModal.row.title }}</div>
          <div class="mt-2 whitespace-pre-wrap">{{ replyModal.row.content }}</div>
        </div>
        <NSelect
          v-model:value="replyModal.status"
          :options="[
            { label: '处理中', value: 'processing' },
            { label: '已解决', value: 'resolved' },
            { label: '已关闭', value: 'closed' },
          ]"
        />
        <NInput
          v-model:value="replyModal.reply"
          type="textarea"
          placeholder="请输入回复内容"
          :autosize="{ minRows: 5, maxRows: 10 }"
        />
        <div class="flex justify-end gap-3">
          <NButton @click="closeReply">取消</NButton>
          <NButton
            type="primary"
            :loading="saving"
            @click="submitReply"
          >
            提交回复
          </NButton>
        </div>
      </div>
    </NModal>
  </div>
</template>
