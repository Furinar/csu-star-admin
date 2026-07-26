import { banSourceDict, courseTypeDict, userRoleDict, yesNoDict } from '@/constants'

export function formatDateTime(value?: null | string) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('zh-CN', {
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date)
}

/*
 * 下面几个 label 函数保留原有导出名，内部一律转调字典，
 * 避免同一枚举在 utils 和各组件里各写一份而措辞不一致。
 */

export function roleLabel(role?: null | string) {
  return userRoleDict.label(role, '未知角色')
}

export function courseTypeLabel(value?: null | string) {
  return courseTypeDict.label(value)
}

export function boolLabel(value?: boolean | null) {
  return yesNoDict.label(value)
}

/**
 * 处罚来源。空字符串是后端表示「从未被处罚」的正常取值，
 * 必须与「取到了一个我们不认识的来源」区分开，否则管理员无法判断这行到底有没有处罚记录。
 */
export function banSourceLabel(value?: null | string) {
  return banSourceDict.label(value, '无处罚')
}

/**
 * 后端注册时会把 avatar_url 写成 `identicon:<md5hex>` 哨兵值而非真实 URL。
 * 直接塞进 <img src> 会发一个必然失败的请求并在控制台报错，这里先过滤掉。
 */
export function resolveAvatarUrl(value?: null | string) {
  if (!value || value.startsWith('identicon:')) return ''
  return value
}

export function resolveErrorMessage(error: unknown) {
  if (error instanceof Error && error.message) {
    return error.message
  }
  return '请求失败，请稍后重试'
}

export function trimOrUndefined(value?: null | string) {
  const trimmed = value?.trim()
  return trimmed ? trimmed : undefined
}
