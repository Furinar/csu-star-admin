<script setup lang="ts">
import { NButton, NCard, NSpin } from 'naive-ui'
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'

import { getStatistics } from '@/api'
import MetricCard from '@/components/admin/MetricCard.vue'
import PageIntro from '@/components/admin/PageIntro.vue'
import { resolveErrorMessage } from '@/utils/admin'

import type { AdminStatistics } from '@/types/admin'

defineOptions({
  name: 'Dashboard',
})

const loading = ref(false)
const statistics = ref<AdminStatistics | null>(null)
const errorMessage = ref('')

const statCards = computed(() => {
  const data = statistics.value
  if (!data) return []
  return [
    { label: '待处理举报', value: data.pending_reports_count, icon: 'ph--warning-circle' },
    { label: '待处理纠错', value: data.pending_corrections_count, icon: 'ph--pencil-line' },
    {
      // 后端统计的是 pending + processing 两种状态，标签需如实反映
      label: '待处理/处理中反馈',
      value: data.pending_feedbacks_count,
      icon: 'ph--chat-circle-dots',
    },
    {
      label: '待审核补录',
      value: data.pending_supplement_requests_count,
      icon: 'ph--stamp',
    },
    { label: '用户总数', value: data.total_users, icon: 'ph--users-three' },
    { label: '课程总数', value: data.total_courses, icon: 'ph--book-open-text' },
    { label: '教师总数', value: data.total_teachers, icon: 'ph--chalkboard-teacher' },
    { label: '资源总数', value: data.total_resources, icon: 'ph--files' },
    { label: '评价总数', value: data.total_evaluations, icon: 'ph--star' },
    {
      hint: '资源 / 课程 / 教师',
      icon: 'ph--trash',
      label: '已删除内容',
      value: data.deleted_resources_count + data.deleted_courses_count + data.deleted_teachers_count,
    },
  ]
})

async function loadStatistics() {
  loading.value = true
  errorMessage.value = ''
  try {
    statistics.value = await getStatistics()
  } catch (error) {
    errorMessage.value = resolveErrorMessage(error)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  void loadStatistics()
})
</script>

<template>
  <div class="flex h-full flex-col gap-4 overflow-auto p-4">
    <PageIntro
      title="仪表盘"
      description="总览管理后台当前的待处理工作和核心数据。"
    />

    <NSpin :show="loading">
      <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          v-for="item in statCards"
          :key="item.label"
          :label="item.label"
          :value="item.value"
          :icon="item.icon"
        />
      </div>

      <div class="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <NCard
          title="今日新增"
          class="rounded-xl"
        >
          <div class="grid gap-3 md:grid-cols-3">
            <MetricCard
              label="新增用户"
              :value="statistics?.today_new_users ?? 0"
              icon="ph--user-plus"
            />
            <MetricCard
              label="新增资源"
              :value="statistics?.today_new_resources ?? 0"
              icon="ph--file-plus"
            />
            <MetricCard
              label="新增评价"
              :value="statistics?.today_new_evaluations ?? 0"
              icon="ph--star"
            />
          </div>
        </NCard>

        <NCard
          title="快捷入口"
          class="rounded-xl"
        >
          <div class="grid gap-3">
            <RouterLink to="/moderation/reports">
              <NButton block>处理举报</NButton>
            </RouterLink>
            <RouterLink to="/moderation/corrections">
              <NButton block secondary>处理纠错</NButton>
            </RouterLink>
            <RouterLink to="/moderation/supplements">
              <NButton block secondary>审核补录</NButton>
            </RouterLink>
            <RouterLink to="/system/audit-logs">
              <NButton block tertiary>查看审计日志</NButton>
            </RouterLink>
          </div>
        </NCard>
      </div>

      <NCard
        v-if="errorMessage"
        title="加载失败"
        class="rounded-xl"
      >
        <p class="text-sm text-rose-500">{{ errorMessage }}</p>
      </NCard>
    </NSpin>
  </div>
</template>
