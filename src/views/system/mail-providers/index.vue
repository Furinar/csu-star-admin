<script setup lang="tsx">
import {
  NAlert,
  NButton,
  NCard,
  NDataTable,
  NForm,
  NFormItem,
  NInput,
  NInputNumber,
  NModal,
  NSelect,
  NSpace,
  NSwitch,
  NTag,
  useDialog,
  useMessage,
} from 'naive-ui'
import { computed, h, onMounted, reactive, ref } from 'vue'

import {
  createMailProvider,
  deleteMailProvider,
  listMailProviders,
  testMailProvider,
  updateMailProvider,
} from '@/api'
import PageIntro from '@/components/admin/PageIntro.vue'
import { enabledDict, tlsModeDict } from '@/constants'
import { formatDateTime, resolveErrorMessage } from '@/utils/admin'

import type { MailProviderItem, MailProviderKind, MailProviderPayload } from '@/types/admin'
import type { DataTableColumns } from 'naive-ui'

defineOptions({
  name: 'SystemMailProviders',
})

const message = useMessage()
const dialog = useDialog()
const loading = ref(false)
const acting = ref(false)
const rows = ref<MailProviderItem[]>([])
const preflightErrors = ref<string[]>([])
const preflightWarnings = ref<string[]>([])

/**
 * 各通道类型的默认接入参数。
 * 阿里云邮件推送 DirectMail 与腾讯云邮件推送 SES 都提供 465 隐式 TLS 的 SMTP 端点，
 * 管理员只需要在控制台创建发信地址并设置 SMTP 密码即可。
 */
const KIND_PRESETS: Record<
  MailProviderKind,
  { label: string; host: string; port: number; hint: string }
> = {
  aliyun_dm: {
    label: '阿里云邮件推送（DirectMail）',
    host: 'smtpdm.aliyun.com',
    port: 465,
    hint: '账号填控制台创建的「发信地址」，密码填该发信地址的 SMTP 密码。发信地址必须与发信域名一致，否则会被拒收。',
  },
  tencent_ses: {
    label: '腾讯云邮件推送（SES）',
    host: 'smtp.qcloudmail.com',
    port: 465,
    hint: '账号填控制台创建的「发信地址」，密码填该发信地址的 SMTP 密码。注意这里用的不是 COS 那套 SecretId/SecretKey。',
  },
  custom_smtp: {
    label: '自填 SMTP 邮箱',
    host: '',
    port: 465,
    hint: '任意支持 SMTP 的邮箱。它只会作为云通道全部失败后的兜底使用。',
  },
}

const kindOptions = (Object.keys(KIND_PRESETS) as MailProviderKind[]).map((kind) => ({
  label: KIND_PRESETS[kind].label,
  value: kind,
}))

// 下拉选项与表格渲染同源，不会再出现「表单写中文、列表显示英文码」
const tlsOptions = tlsModeDict.options()

const emptyForm = (): MailProviderPayload => ({
  name: '',
  kind: 'aliyun_dm',
  host: KIND_PRESETS.aliyun_dm.host,
  port: KIND_PRESETS.aliyun_dm.port,
  tls_mode: 'implicit',
  username: '',
  password: '',
  from_email_addr: '',
  from_name: 'CSU Star',
  tier: 0,
  enabled: true,
})

const editModal = reactive({
  show: false,
  id: '' as string,
  form: emptyForm(),
})

const testModal = reactive({
  show: false,
  row: null as MailProviderItem | null,
  to: '',
})

const isCreating = computed(() => editModal.id === '')
const currentHint = computed(() => KIND_PRESETS[editModal.form.kind].hint)

async function load() {
  loading.value = true
  try {
    const result = await listMailProviders()
    rows.value = result.items ?? []
    preflightErrors.value = result.errors ?? []
    preflightWarnings.value = result.warnings ?? []
  } catch (error) {
    message.error(resolveErrorMessage(error))
  } finally {
    loading.value = false
  }
}

function openCreate() {
  editModal.id = ''
  editModal.form = emptyForm()
  editModal.show = true
}

function openEdit(row: MailProviderItem) {
  editModal.id = row.id
  editModal.form = {
    name: row.name,
    kind: row.kind,
    host: row.host,
    port: row.port,
    tls_mode: row.tls_mode,
    username: row.username,
    // 编辑时留空表示不修改密码，后端因此不需要回传明文。
    password: '',
    from_email_addr: row.from_email_addr,
    from_name: row.from_name,
    tier: row.tier,
    enabled: row.enabled,
  }
  editModal.show = true
}

/** 切换通道类型时带出该厂商的默认端点，避免管理员去翻文档。 */
function onKindChange(kind: MailProviderKind) {
  const preset = KIND_PRESETS[kind]
  editModal.form.kind = kind
  if (preset.host) {
    editModal.form.host = preset.host
    editModal.form.port = preset.port
    editModal.form.tls_mode = 'implicit'
  }
}

/** 云厂商要求信封发信人等于已认证的发信地址，这里顺手替管理员同步。 */
function onUsernameBlur() {
  if (!editModal.form.from_email_addr.trim() && editModal.form.username.includes('@')) {
    editModal.form.from_email_addr = editModal.form.username.trim().toLowerCase()
  }
}

function validate(form: MailProviderPayload) {
  if (!form.name.trim()) return '请填写通道名称'
  if (!form.host.trim()) return '请填写 SMTP 服务器地址'
  if (!form.port || form.port < 1 || form.port > 65535) return '端口不合法'
  if (!form.username.trim()) return '请填写认证账号'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.from_email_addr.trim())) return '发信地址格式不正确'
  if (isCreating.value && !form.password?.trim()) return '请填写 SMTP 密码'
  return ''
}

async function submit() {
  const invalid = validate(editModal.form)
  if (invalid) {
    message.error(invalid)
    return
  }

  acting.value = true
  try {
    const payload: MailProviderPayload = {
      ...editModal.form,
      name: editModal.form.name.trim(),
      host: editModal.form.host.trim().toLowerCase(),
      username: editModal.form.username.trim(),
      from_email_addr: editModal.form.from_email_addr.trim().toLowerCase(),
      from_name: editModal.form.from_name?.trim(),
    }
    if (!payload.password?.trim()) {
      delete payload.password
    }

    if (isCreating.value) {
      await createMailProvider(payload)
      message.success('通道已创建')
    } else {
      await updateMailProvider(editModal.id, payload)
      message.success('通道已更新')
    }
    editModal.show = false
    await load()
  } catch (error) {
    message.error(resolveErrorMessage(error))
  } finally {
    acting.value = false
  }
}

function confirmDelete(row: MailProviderItem) {
  dialog.warning({
    title: '删除邮件通道',
    content: `确定要删除「${row.name}」吗？如果这是唯一可用的通道，验证码邮件会回落到配置文件里的兜底通道。`,
    positiveText: '删除',
    negativeText: '取消',
    onPositiveClick: async () => {
      try {
        await deleteMailProvider(row.id)
        message.success('已删除')
        await load()
      } catch (error) {
        message.error(resolveErrorMessage(error))
      }
    },
  })
}

function openTest(row: MailProviderItem) {
  testModal.row = row
  testModal.to = ''
  testModal.show = true
}

async function submitTest() {
  if (!testModal.row) return
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(testModal.to.trim())) {
    message.error('请填写合法的收件地址')
    return
  }

  acting.value = true
  try {
    await testMailProvider(testModal.row.id, testModal.to.trim())
    message.success('测试邮件已发送，请查收')
    testModal.show = false
    await load()
  } catch (error) {
    // 后端会把 SMTP 原始错误放在 detail 里回传——认证失败、发信地址未认证、
    // 超额这几类问题只有原文才有排查价值，所以完整展示。
    message.error(resolveErrorMessage(error), { duration: 8000 })
  } finally {
    acting.value = false
  }
}

const columns = computed<DataTableColumns<MailProviderItem>>(() => [
  {
    title: '通道',
    key: 'name',
    render: (row) =>
      h('div', { class: 'flex flex-col gap-1' }, [
        h('span', { class: 'font-medium' }, row.name),
        h(
          NTag,
          { size: 'small', type: row.is_cloud ? 'success' : 'default', bordered: false },
          { default: () => KIND_PRESETS[row.kind]?.label ?? row.kind },
        ),
      ]),
  },
  {
    title: '服务器',
    key: 'host',
    render: (row) => `${row.host}:${row.port} · ${tlsModeDict.label(row.tls_mode || 'implicit')}`,
  },
  { title: '发信地址', key: 'from_email_addr' },
  {
    title: '优先级',
    key: 'tier',
    render: (row) =>
      h('div', { class: 'flex flex-col gap-1' }, [
        h('span', {}, `tier ${row.tier}`),
        row.is_cloud
          ? h('span', { class: 'text-xs text-naive-text3' }, '云通道优先')
          : h('span', { class: 'text-xs text-naive-text3' }, '云通道全失败后兜底'),
      ]),
  },
  {
    title: '状态',
    key: 'enabled',
    render: (row) =>
      h(
        NTag,
        { bordered: false, size: 'small', type: enabledDict.tagType(row.enabled) },
        { default: () => enabledDict.label(row.enabled) },
      ),
  },
  {
    title: '最近结果',
    key: 'last',
    render: (row) => {
      if (row.last_err && row.last_err_at) {
        return h('div', { class: 'flex flex-col gap-1' }, [
          h('span', { class: 'text-xs text-red-500' }, formatDateTime(row.last_err_at)),
          h('span', { class: 'text-xs text-naive-text3 break-all' }, row.last_err),
        ])
      }
      if (row.last_ok_at) {
        return h('span', { class: 'text-xs text-naive-text3' }, `成功 ${formatDateTime(row.last_ok_at)}`)
      }
      return h('span', { class: 'text-xs text-naive-text3' }, '—')
    },
  },
  {
    title: '操作',
    key: 'actions',
    render: (row) =>
      h(NSpace, { size: 8 }, {
        default: () => [
          h(NButton, { size: 'small', onClick: () => openTest(row) }, { default: () => '测试' }),
          h(NButton, { size: 'small', onClick: () => openEdit(row) }, { default: () => '编辑' }),
          h(
            NButton,
            { size: 'small', type: 'error', quaternary: true, onClick: () => confirmDelete(row) },
            { default: () => '删除' },
          ),
        ],
      }),
  },
])

onMounted(load)
</script>

<template>
  <div>
    <PageIntro
      title="邮件通道"
      description="配置验证码邮件的发信通道。支持阿里云邮件推送（DirectMail）、腾讯云邮件推送（SES）和自填 SMTP 邮箱；只要配置了云厂商通道，就会优先走云通道，自填邮箱仅在云通道全部失败时兜底。此处不配置任何通道时，后端会回落到配置文件里的兜底通道。"
    />

    <NAlert
      v-if="preflightErrors.length"
      type="error"
      title="邮件配置存在问题"
      class="mb-3"
    >
      <div
        v-for="item in preflightErrors"
        :key="item"
      >
        {{ item }}
      </div>
    </NAlert>

    <NAlert
      v-if="preflightWarnings.length"
      type="warning"
      title="配置提醒"
      class="mb-3"
    >
      <div
        v-for="item in preflightWarnings"
        :key="item"
      >
        {{ item }}
      </div>
    </NAlert>

    <NCard>
      <div class="mb-3 flex justify-end">
        <NButton
          type="primary"
          @click="openCreate"
        >
          新增通道
        </NButton>
      </div>

      <NDataTable
        :columns="columns"
        :data="rows"
        :loading="loading"
        :row-key="(row: MailProviderItem) => row.id"
      />
    </NCard>

    <NModal
      v-model:show="editModal.show"
      preset="card"
      style="width: 640px"
      :title="isCreating ? '新增邮件通道' : '编辑邮件通道'"
    >
      <NForm label-placement="top">
        <NFormItem label="通道类型">
          <NSelect
            :value="editModal.form.kind"
            :options="kindOptions"
            @update:value="onKindChange"
          />
        </NFormItem>

        <NAlert
          type="info"
          class="mb-3"
        >
          {{ currentHint }}
        </NAlert>

        <NFormItem label="通道名称">
          <NInput
            v-model:value="editModal.form.name"
            placeholder="用于日志与列表展示，例如 aliyun-directmail"
          />
        </NFormItem>

        <div class="grid grid-cols-2 gap-3">
          <NFormItem label="SMTP 服务器">
            <NInput
              v-model:value="editModal.form.host"
              placeholder="smtpdm.aliyun.com"
            />
          </NFormItem>
          <NFormItem label="端口">
            <NInputNumber
              v-model:value="editModal.form.port"
              :min="1"
              :max="65535"
              class="w-full"
            />
          </NFormItem>
        </div>

        <NFormItem label="传输方式">
          <NSelect
            v-model:value="editModal.form.tls_mode"
            :options="tlsOptions"
          />
        </NFormItem>

        <NFormItem label="认证账号">
          <NInput
            v-model:value="editModal.form.username"
            placeholder="noreply@mail.csustar.wiki"
            @blur="onUsernameBlur"
          />
        </NFormItem>

        <NFormItem :label="isCreating ? 'SMTP 密码' : 'SMTP 密码（留空表示不修改）'">
          <NInput
            v-model:value="editModal.form.password"
            type="password"
            show-password-on="click"
            placeholder="控制台为该发信地址设置的 SMTP 密码"
          />
        </NFormItem>

        <div class="grid grid-cols-2 gap-3">
          <NFormItem label="发信地址">
            <NInput
              v-model:value="editModal.form.from_email_addr"
              placeholder="需与认证账号一致"
            />
          </NFormItem>
          <NFormItem label="发信人名称">
            <NInput
              v-model:value="editModal.form.from_name"
              placeholder="CSU Star"
            />
          </NFormItem>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <NFormItem label="tier（同类型内越小越优先）">
            <NInputNumber
              v-model:value="editModal.form.tier"
              :min="0"
              class="w-full"
            />
          </NFormItem>
          <NFormItem label="启用">
            <NSwitch v-model:value="editModal.form.enabled" />
          </NFormItem>
        </div>
      </NForm>

      <template #footer>
        <div class="flex justify-end gap-2">
          <NButton @click="editModal.show = false">
            取消
          </NButton>
          <NButton
            type="primary"
            :loading="acting"
            @click="submit"
          >
            保存
          </NButton>
        </div>
      </template>
    </NModal>

    <NModal
      v-model:show="testModal.show"
      preset="card"
      style="width: 460px"
      title="发送测试邮件"
    >
      <p class="mb-3 text-sm text-naive-text3">
        将使用「{{ testModal.row?.name }}」这一条通道单独发信，不经过分层兜底，
        因此可以确认这条通道本身是否可用。
      </p>
      <NInput
        v-model:value="testModal.to"
        placeholder="收件地址"
      />

      <template #footer>
        <div class="flex justify-end gap-2">
          <NButton @click="testModal.show = false">
            取消
          </NButton>
          <NButton
            type="primary"
            :loading="acting"
            @click="submitTest"
          >
            发送
          </NButton>
        </div>
      </template>
    </NModal>
  </div>
</template>
