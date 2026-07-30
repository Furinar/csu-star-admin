<script setup lang="tsx">
import { NButton, NCard, NDataTable, NInput, NModal, NSelect, useMessage } from 'naive-ui'
import { computed, h, reactive, ref } from 'vue'

import { listFeedbacks, replyFeedback } from '@/api'
import EnumTag from '@/components/admin/EnumTag.vue'
import PageIntro from '@/components/admin/PageIntro.vue'
import { useAdminTable } from '@/composables'
import { feedbackStatusDict, feedbackTypeDict } from '@/constants'
import { formatDateTime, resolveErrorMessage } from '@/utils/admin'
import { dateTimeColumn, enumColumn, idColumn, textColumn, userColumn } from '@/utils/table-columns'

import type { AdminFeedbackItem } from '@/types/admin'
import type { DataTableColumns } from 'naive-ui'

defineOptions({
  name: 'ModerationFeedbacks',
})

const message = useMessage()
const saving = ref(false)

const { filters, loading, pagination, refresh, rows, search } = useAdminTable(listFeedbacks, {
  status: '',
})

const replyModal = reactive({
  show: false,
  row: null as AdminFeedbackItem | null,
  reply: '',
  status: 'resolved',
})

const columns = computed<DataTableColumns<AdminFeedbackItem>>(() => [
  idColumn('反馈ID', 'id'),
  enumColumn('类型', 'type', feedbackTypeDict, { width: 100 }),
  textColumn('标题', 'title', { minWidth: 200 }),
  userColumn('用户', (row) => ({ brief: row.user, fallbackId: row.user_id }), { width: 150 }),
  {
    key: 'status',
    render: (row) => h(EnumTag, { dict: feedbackStatusDict, value: row.status }),
    title: '状态',
    width: 100,
  },
  {
    key: 'attachments',
    // 用户上传的证据此前完全不可见，回复时无从判断
    render: (row) => (row.attachments?.length ? `${row.attachments.length} 个` : '—'),
    title: '附件',
    width: 80,
  },
  userColumn('回复人', (row) => ({ brief: row.replier, fallbackId: row.replied_by }), {
    width: 150,
  }),
  dateTimeColumn('提交时间', 'created_at'),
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
          :options="feedbackStatusDict.options()"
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
      title="反馈列表"
    >
      <NDataTable
        remote
        :loading="loading"
        :columns="columns"
        :data="rows"
        :pagination="pagination"
        :scroll-x="1400"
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
          <div
            v-if="replyModal.row.attachments?.length"
            class="mt-3 space-y-1"
          >
            <div class="text-xs opacity-60">附件</div>
            <a
              v-for="(item, index) in replyModal.row.attachments"
              :key="index"
              :href="item"
              target="_blank"
              rel="noopener noreferrer"
              class="block truncate text-xs underline"
            >
              {{ item }}
            </a>
          </div>
        </div>
        <div
          v-if="replyModal.row.replied_at"
          class="text-xs opacity-60"
        >
          上次回复：{{ replyModal.row.replier?.nickname || replyModal.row.replied_by || '—' }} ·
          {{ formatDateTime(replyModal.row.replied_at) }}
        </div>
        <NSelect
          v-model:value="replyModal.status"
          :options="feedbackStatusDict.options(['processing', 'resolved', 'closed'])"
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
