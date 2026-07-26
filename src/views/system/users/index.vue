<script setup lang="tsx">
import {
  NButton,
  NCard,
  NDataTable,
  NInput,
  NInputNumber,
  NModal,
  NSelect,
  useMessage,
} from 'naive-ui'
import { computed, h, onMounted, reactive, ref } from 'vue'

import {
  adjustUserPoints,
  banUser,
  createAdminUser,
  listUserViolations,
  listUsers,
  sendUserNotification,
  unbanUser,
  updateAdminUser,
} from '@/api'
import JsonPreview from '@/components/admin/JsonPreview.vue'
import PageIntro from '@/components/admin/PageIntro.vue'
import StatusTag from '@/components/admin/StatusTag.vue'
import { formatDateTime, resolveErrorMessage, roleLabel, trimOrUndefined } from '@/utils/admin'
import { sha256Hex } from '@/utils/crypto'

import type { AdminUserItem, AdminUserViolationItem } from '@/types/admin'
import type { DataTableColumns } from 'naive-ui'

defineOptions({
  name: 'SystemUsers',
})

const message = useMessage()
const loading = ref(false)
const acting = ref(false)
const rows = ref<AdminUserItem[]>([])
const total = ref(0)
const filters = reactive({
  status: '',
  role: '',
  keyword: '',
  page: 1,
  size: 10,
})
const actionModal = reactive({
  show: false,
  type: 'ban' as 'ban' | 'points' | 'notify',
  row: null as AdminUserItem | null,
  reason: '',
  delta: 0,
  title: '',
  result: 'inform' as 'inform' | 'approved' | 'rejected',
})
const violationModal = reactive({
  show: false,
  loading: false,
  row: null as AdminUserItem | null,
  items: [] as AdminUserViolationItem[],
  total: 0,
  page: 1,
  size: 10,
})
const createModal = reactive({
  show: false,
  email: '',
  password: '',
  nickname: '',
  avatar_url: '',
  role: 'user' as 'user' | 'auditor' | 'admin',
})
const editModal = reactive({
  show: false,
  id: '',
  email: '',
  password: '',
  nickname: '',
})

const columns = computed<DataTableColumns<AdminUserItem>>(() => [
  { title: '用户ID', key: 'id', width: 160 },
  { title: '昵称', key: 'nickname', width: 140 },
  { title: '邮箱', key: 'email', minWidth: 220 },
  {
    title: '学号',
    key: 'student_id',
    width: 120,
    render: (row) => row.student_id || '—',
  },
  {
    title: '角色',
    key: 'role',
    width: 100,
    render: (row) => roleLabel(row.role),
  },
  {
    title: '状态',
    key: 'status',
    width: 100,
    render: (row) => h(StatusTag, { value: row.status }),
  },
  {
    title: '处罚来源',
    key: 'ban_source',
    width: 110,
    render: (row) => banSourceLabel(row.ban_source),
  },
  {
    title: '违规次数',
    key: 'violation_count',
    width: 100,
  },
  {
    title: '封禁到期',
    key: 'ban_until',
    width: 170,
    render: (row) => (row.status === 'banned' ? formatBanUntil(row.ban_until) : '—'),
  },
  { title: '积分', key: 'points', width: 90 },
  { title: '免费次数', key: 'free_download_count', width: 90 },
  {
    title: '创建时间',
    key: 'created_at',
    width: 170,
    render: (row) => formatDateTime(row.created_at),
  },
  {
    title: '操作',
    key: 'actions',
    width: 460,
    render: (row) => [
      h(
        NButton,
        {
          size: 'small',
          secondary: true,
          style: 'margin-right: 8px;',
          onClick: () => openEditModal(row),
        },
        { default: () => '编辑' },
      ),
      h(
        NButton,
        {
          size: 'small',
          secondary: true,
          style: 'margin-right: 8px;',
          onClick: () => openViolations(row),
        },
        { default: () => '违规记录' },
      ),
      h(
        NButton,
        {
          size: 'small',
          secondary: true,
          style: 'margin-right: 8px;',
          onClick: () => openPoints(row),
        },
        { default: () => '调分' },
      ),
      h(
        NButton,
        {
          size: 'small',
          secondary: true,
          style: 'margin-right: 8px;',
          onClick: () => openNotify(row),
        },
        { default: () => '通知' },
      ),
      row.status === 'banned'
        ? h(
            NButton,
            {
              size: 'small',
              secondary: true,
              type: 'success',
              onClick: () => handleUnban(row.id),
            },
            { default: () => '解封' },
          )
        : h(
            NButton,
            {
              size: 'small',
              secondary: true,
              type: 'warning',
              onClick: () => openBan(row),
            },
            { default: () => '封禁' },
          ),
    ],
  },
])

function openBan(row: AdminUserItem) {
  actionModal.show = true
  actionModal.type = 'ban'
  actionModal.row = row
  actionModal.reason = ''
  actionModal.delta = 0
  actionModal.title = ''
  actionModal.result = 'inform'
}

function openPoints(row: AdminUserItem) {
  actionModal.show = true
  actionModal.type = 'points'
  actionModal.row = row
  actionModal.reason = ''
  actionModal.delta = 0
  actionModal.title = ''
  actionModal.result = 'inform'
}

function openNotify(row: AdminUserItem) {
  actionModal.show = true
  actionModal.type = 'notify'
  actionModal.row = row
  actionModal.reason = ''
  actionModal.delta = 0
  actionModal.title = ''
  actionModal.result = 'inform'
}

function closeModal() {
  actionModal.show = false
  actionModal.row = null
  actionModal.reason = ''
  actionModal.delta = 0
  actionModal.title = ''
  actionModal.result = 'inform'
}

function banSourceLabel(source?: string | null) {
  if (source === 'system') return '系统'
  if (source === 'admin') return '管理员'
  return '—'
}

function formatBanUntil(value?: string | null) {
  if (!value) return '永久'
  return formatDateTime(value)
}

async function openViolations(row: AdminUserItem) {
  violationModal.show = true
  violationModal.row = row
  violationModal.page = 1
  violationModal.items = []
  violationModal.total = 0
  await loadViolations()
}

function closeViolationModal() {
  violationModal.show = false
  violationModal.row = null
  violationModal.items = []
  violationModal.total = 0
}

function openCreateModal() {
  createModal.show = true
  createModal.email = ''
  createModal.password = ''
  createModal.nickname = ''
  createModal.avatar_url = ''
  createModal.role = 'user'
}

function closeCreateModal() {
  createModal.show = false
  createModal.email = ''
  createModal.password = ''
  createModal.nickname = ''
  createModal.avatar_url = ''
  createModal.role = 'user'
}

function openEditModal(row: AdminUserItem) {
  editModal.show = true
  editModal.id = row.id
  editModal.email = row.email || ''
  editModal.password = ''
  editModal.nickname = row.nickname || ''
}

function closeEditModal() {
  editModal.show = false
  editModal.id = ''
  editModal.email = ''
  editModal.password = ''
  editModal.nickname = ''
}

async function loadViolations() {
  if (!violationModal.row) return
  violationModal.loading = true
  try {
    const data = await listUserViolations(violationModal.row.id, {
      page: violationModal.page,
      size: violationModal.size,
    })
    violationModal.items = data.items
    violationModal.total = data.total
  } catch (error) {
    message.error(resolveErrorMessage(error))
  } finally {
    violationModal.loading = false
  }
}

const violationColumns = computed<DataTableColumns<AdminUserViolationItem>>(() => [
  { title: '时间', key: 'created_at', width: 170, render: (row) => formatDateTime(row.created_at) },
  { title: '范围', key: 'scope', width: 140 },
  { title: '处罚级别', key: 'penalty_level', width: 90 },
  {
    title: '封禁时长',
    key: 'ban_duration_seconds',
    width: 120,
    render: (row) => formatPenaltyDuration(row.ban_duration_seconds),
  },
  { title: '原因', key: 'reason', minWidth: 220 },
  {
    title: '证据',
    key: 'evidence',
    minWidth: 260,
    render: (row) => h(JsonPreview, { value: row.evidence || null }),
  },
])

function formatPenaltyDuration(seconds: number) {
  if (!seconds) return '永久'
  if (seconds % 86400 === 0) return `${seconds / 86400}天`
  if (seconds % 3600 === 0) return `${seconds / 3600}小时`
  return `${seconds}秒`
}

async function loadUsers() {
  loading.value = true
  try {
    const data = await listUsers(filters)
    rows.value = data.items
    total.value = data.total
  } catch (error) {
    message.error(resolveErrorMessage(error))
  } finally {
    loading.value = false
  }
}

async function handleUnban(id: string) {
  try {
    await unbanUser(id)
    message.success('用户已解封')
    await loadUsers()
  } catch (error) {
    message.error(resolveErrorMessage(error))
  }
}

async function submitAction() {
  if (!actionModal.row) return
  acting.value = true
  try {
    if (actionModal.type === 'ban') {
      await banUser(actionModal.row.id, actionModal.reason)
      message.success('用户已封禁')
    } else if (actionModal.type === 'points') {
      await adjustUserPoints(actionModal.row.id, {
        delta: actionModal.delta,
        reason: actionModal.reason,
      })
      message.success('积分已调整')
    } else {
      await sendUserNotification(actionModal.row.id, {
        title: actionModal.title,
        content: actionModal.reason,
        result: actionModal.result,
      })
      message.success('通知已发送')
    }
    closeModal()
    await loadUsers()
  } catch (error) {
    message.error(resolveErrorMessage(error))
  } finally {
    acting.value = false
  }
}

async function submitCreateUser() {
  if (!createModal.email.trim()) {
    message.error('请输入邮箱地址')
    return
  }
  if (!createModal.password.trim()) {
    message.error('请输入初始密码')
    return
  }
  acting.value = true
  try {
    const password = await sha256Hex(createModal.password)
    await createAdminUser({
      email: createModal.email.trim(),
      password,
      nickname: trimOrUndefined(createModal.nickname),
      avatar_url: trimOrUndefined(createModal.avatar_url),
      role: createModal.role,
    })
    message.success('用户已创建')
    closeCreateModal()
    filters.page = 1
    await loadUsers()
  } catch (error) {
    message.error(resolveErrorMessage(error))
  } finally {
    acting.value = false
  }
}

async function submitEditUser() {
  if (!editModal.id) return
  if (!editModal.email.trim()) {
    message.error('请输入账号邮箱')
    return
  }
  if (!editModal.nickname.trim()) {
    message.error('请输入用户昵称')
    return
  }
  acting.value = true
  try {
    const password = trimOrUndefined(editModal.password)
    await updateAdminUser(editModal.id, {
      email: editModal.email.trim(),
      nickname: editModal.nickname.trim(),
      password: password ? await sha256Hex(password) : undefined,
    })
    message.success('用户信息已更新')
    closeEditModal()
    await loadUsers()
  } catch (error) {
    message.error(resolveErrorMessage(error))
  } finally {
    acting.value = false
  }
}

onMounted(() => {
  void loadUsers()
})
</script>

<template>
  <div class="flex h-full flex-col gap-4 overflow-auto p-4">
    <PageIntro
      title="用户管理"
      description="管理员可筛选用户、修改账号资料、查看系统风控违规记录、封禁解封账号、手动调整积分，并向单个用户发送系统通知。"
    />

    <NCard class="rounded-xl">
      <div class="flex flex-wrap items-center gap-3">
        <NInput
          v-model:value="filters.keyword"
          clearable
          placeholder="搜索昵称或邮箱"
          class="w-72"
        />
        <NSelect
          v-model:value="filters.role"
          clearable
          placeholder="角色"
          class="w-40"
          :options="[
            { label: '普通用户', value: 'user' },
            { label: '审核员', value: 'auditor' },
            { label: '管理员', value: 'admin' },
          ]"
        />
        <NSelect
          v-model:value="filters.status"
          clearable
          placeholder="状态"
          class="w-40"
          :options="[
            { label: '正常', value: 'active' },
            { label: '封禁', value: 'banned' },
          ]"
        />
        <NButton
          type="primary"
          @click="loadUsers"
        >
          查询
        </NButton>
        <NButton
          secondary
          type="primary"
          @click="openCreateModal"
        >
          手动注册用户
        </NButton>
      </div>
    </NCard>

    <NCard
      title="用户列表"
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
            loadUsers()
          },
          onUpdatePageSize: (size: number) => {
            filters.size = size
            filters.page = 1
            loadUsers()
          },
        }"
      />
    </NCard>

    <NModal
      v-model:show="createModal.show"
      preset="card"
      title="手动注册用户"
      class="max-w-xl"
      @after-leave="closeCreateModal"
    >
      <div class="space-y-4">
        <div class="rounded-lg bg-neutral-100 p-3 text-sm dark:bg-neutral-850">
          创建后邮箱默认视为已验证。可用邮箱域名由服务端的账号邮箱策略决定。
        </div>
        <NInput
          v-model:value="createModal.email"
          placeholder="请输入邮箱，例如 user@qq.com"
        />
        <NInput
          v-model:value="createModal.password"
          type="password"
          show-password-on="mousedown"
          placeholder="请输入初始密码，至少 8 位"
        />
        <NInput
          v-model:value="createModal.nickname"
          placeholder="请输入昵称，不填则自动生成"
        />
        <NInput
          v-model:value="createModal.avatar_url"
          placeholder="请输入头像地址，可选"
        />
        <NSelect
          v-model:value="createModal.role"
          :options="[
            { label: '普通用户', value: 'user' },
            { label: '审核员', value: 'auditor' },
            { label: '管理员', value: 'admin' },
          ]"
        />
        <div class="flex justify-end gap-3">
          <NButton @click="closeCreateModal">取消</NButton>
          <NButton
            type="primary"
            :loading="acting"
            @click="submitCreateUser"
          >
            确认创建
          </NButton>
        </div>
      </div>
    </NModal>

    <NModal
      v-model:show="editModal.show"
      preset="card"
      title="编辑用户"
      class="max-w-xl"
      @after-leave="closeEditModal"
    >
      <div class="space-y-4">
        <div class="rounded-lg bg-neutral-100 p-3 text-sm dark:bg-neutral-850">
          支持修改用户昵称、账号邮箱和密码。密码留空时不会变更。
        </div>
        <NInput
          v-model:value="editModal.email"
          placeholder="请输入邮箱，例如 user@qq.com"
        />
        <NInput
          v-model:value="editModal.nickname"
          placeholder="请输入用户昵称"
        />
        <NInput
          v-model:value="editModal.password"
          type="password"
          show-password-on="mousedown"
          placeholder="请输入新密码，留空则不修改"
        />
        <div class="flex justify-end gap-3">
          <NButton @click="closeEditModal">取消</NButton>
          <NButton
            type="primary"
            :loading="acting"
            @click="submitEditUser"
          >
            保存修改
          </NButton>
        </div>
      </div>
    </NModal>

    <NModal
      v-model:show="actionModal.show"
      preset="card"
      :title="
        actionModal.type === 'ban'
          ? '封禁用户'
          : actionModal.type === 'points'
            ? '调整积分'
            : '发送通知'
      "
      class="max-w-xl"
    >
      <div class="space-y-4">
        <div class="rounded-lg bg-neutral-100 p-3 text-sm dark:bg-neutral-850">
          当前用户：{{ actionModal.row?.nickname || '—' }}
        </div>
        <NInputNumber
          v-if="actionModal.type === 'points'"
          v-model:value="actionModal.delta"
          class="w-full"
          placeholder="输入积分变化值，可正可负"
        />
        <NInput
          v-if="actionModal.type === 'notify'"
          v-model:value="actionModal.title"
          placeholder="请输入通知标题"
        />
        <NSelect
          v-if="actionModal.type === 'notify'"
          v-model:value="actionModal.result"
          :options="[
            { label: '通知', value: 'inform' },
            { label: '通过', value: 'approved' },
            { label: '拒绝', value: 'rejected' },
          ]"
        />
        <NInput
          v-model:value="actionModal.reason"
          type="textarea"
          :placeholder="
            actionModal.type === 'ban'
              ? '请输入封禁原因'
              : actionModal.type === 'points'
                ? '请输入调分原因'
                : '请输入通知内容'
          "
          :autosize="{ minRows: 4, maxRows: 8 }"
        />
        <div class="flex justify-end gap-3">
          <NButton @click="closeModal">取消</NButton>
          <NButton
            type="primary"
            :loading="acting"
            @click="submitAction"
          >
            确认
          </NButton>
        </div>
      </div>
    </NModal>

    <NModal
      v-model:show="violationModal.show"
      preset="card"
      title="系统违规记录"
      class="max-w-6xl"
      @after-leave="closeViolationModal"
    >
      <div class="space-y-4">
        <div class="rounded-lg bg-neutral-100 p-3 text-sm dark:bg-neutral-850">
          当前用户：{{ violationModal.row?.nickname || '—' }}，累计违规：{{
            violationModal.row?.violation_count ?? 0
          }}
          次
        </div>
        <NDataTable
          remote
          :loading="violationModal.loading"
          :columns="violationColumns"
          :data="violationModal.items"
          :pagination="{
            page: violationModal.page,
            pageSize: violationModal.size,
            itemCount: violationModal.total,
            onUpdatePage: (page: number) => {
              violationModal.page = page
              loadViolations()
            },
            onUpdatePageSize: (size: number) => {
              violationModal.size = size
              violationModal.page = 1
              loadViolations()
            },
          }"
        />
      </div>
    </NModal>
  </div>
</template>
