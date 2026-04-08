import type { UserRole } from '@/types/admin'

export function formatDateTime(value?: string | null) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function roleLabel(role?: UserRole | string | null) {
  switch (role) {
    case 'admin':
      return '管理员'
    case 'auditor':
      return '审核员'
    case 'student':
    case 'user':
      return '普通用户'
    default:
      return role || '未知角色'
  }
}

export function courseTypeLabel(value?: string | null) {
  if (value === 'public') return '公选课'
  if (value === 'non_public') return '非公选课'
  return value || '—'
}

export function boolLabel(value?: boolean | null) {
  if (value == null) return '—'
  return value ? '是' : '否'
}

export function resolveErrorMessage(error: unknown) {
  if (error instanceof Error && error.message) {
    return error.message
  }
  return '请求失败，请稍后重试'
}

export function trimOrUndefined(value?: string | null) {
  const trimmed = value?.trim()
  return trimmed ? trimmed : undefined
}
