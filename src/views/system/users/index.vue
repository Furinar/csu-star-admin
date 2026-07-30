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
import { computed, h, reactive, ref } from 'vue'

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
import EnumTag from '@/components/admin/EnumTag.vue'
import JsonPreview from '@/components/admin/JsonPreview.vue'
import PageIntro from '@/components/admin/PageIntro.vue'
import { useAdminTable } from '@/composables'
import {
  banSourceDict,
  notificationResultDict,
  userRoleDict,
  userStatusDict,
  violationScopeDict,
} from '@/constants'
import { formatDateTime, resolveErrorMessage, trimOrUndefined } from '@/utils/admin'
import { sha256Hex } from '@/utils/crypto'
import { dateTimeColumn, enumColumn, idColumn, textColumn } from '@/utils/table-columns'

import type {
  AdminUserItem,
  AdminUserViolationItem,
  NotificationResult,
  UserRole,
} from '@/types/admin'
import type { DataTableColumns } from 'naive-ui'

defineOptions({
  name: 'SystemUsers',
})

const message = useMessage()
const acting = ref(false)

const { filters, loading, pagination, refresh, rows, search } = useAdminTable(listUsers, {
  keyword: '',
  role: '',
  status: '',
})

const actionModal = reactive({
  show: false,
  type: 'ban' as 'ban' | 'points' | 'notify',
  row: null as AdminUserItem | null,
  reason: '',
  delta: 0,
  title: '',
  result: 'inform' as NotificationResult,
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
  role: 'user' as UserRole,
})
const editModal = reactive({
  show: false,
  id: '',
  email: '',
  password: '',
  nickname: '',
})

const columns = computed<DataTableColumns<AdminUserItem>>(() => [
  idColumn('用户ID', 'id'),
  textColumn('昵称', 'nickname', { minWidth: 120 }),
  {
    ellipsis: { tooltip: true },
    key: 'email',
    // 邮箱是否已验证此前完全不可见，管理员无从判断一个账号是否可用
    render: (row) =>
      h('span', { class: row.email_verified ? '' : 'opacity-60' }, [
        row.email || '—',
        row.email && !row.email_verified ? h('span', { class: 'ml-1 text-xs' }, '（未验证）') : null,
      ]),
    minWidth: 200,
    title: '邮箱',
  },
  {
    key: 'student_id',
    render: (row) => row.student_id || '—',
    title: '学号',
    width: 110,
  },
  enumColumn('角色', 'role', userRoleDict, { plain: true, width: 90 }),
  {
    key: 'status',
    render: (row) => h(EnumTag, { dict: userStatusDict, value: row.status }),
    title: '状态',
    width: 90,
  },
  // 措辞是「管理员处罚」而非「管理员」：与相邻的「角色」列区分开
  enumColumn('处罚来源', 'ban_source', banSourceDict, {
    emptyFallback: '无处罚',
    plain: true,
    width: 110,
  }),
  { key: 'violation_count', title: '违规次数', width: 90 },
  {
    key: 'ban_until',
    // 不再用 status === 'banned' 卡住：已解封但到期时间还在未来的用户必须看得见
    render: (row) => formatBanUntil(row),
    title: '封禁到期',
    width: 160,
  },
  textColumn('封禁理由', 'ban_reason', { minWidth: 140 }),
  { key: 'points', title: '积分', width: 80 },
  { key: 'free_download_count', title: '免费次数', width: 90 },
  dateTimeColumn('最后登录', 'last_login_at'),
  dateTimeColumn('创建时间', 'created_at'),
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

function formatBanUntil(row: AdminUserItem) {
  if (row.status !== 'banned' && !row.ban_until) return '—'
  // 管理员手动封禁 ban_until 恒为空，表示永久
  if (!row.ban_until) return '永久'
  return formatDateTime(row.ban_until)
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
  enumColumn('范围', 'scope', violationScopeDict, { width: 130 }),
  textColumn('触发键', 'trigger_key', { minWidth: 120 }),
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

async function handleUnban(id: string) {
  try {
    await unbanUser(id)
    message.success('用户已解封')
    await refresh()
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
    await refresh()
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
    await search()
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
    await refresh()
  } catch (error) {
    message.error(resolveErrorMessage(error))
  } finally {
    acting.value = false
  }
}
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
          :options="userRoleDict.options()"
        />
        <NSelect
          v-model:value="filters.status"
          clearable
          placeholder="状态"
          class="w-40"
          :options="userStatusDict.options()"
        />
        <NButton
          type="primary"
          @click="search"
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
        :pagination="pagination"
        :scroll-x="2400"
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
          :options="userRoleDict.options()"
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
          :options="notificationResultDict.options()"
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
