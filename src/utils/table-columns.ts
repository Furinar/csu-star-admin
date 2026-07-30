import { NTag } from 'naive-ui'
import { h } from 'vue'

import CopyableId from '@/components/admin/CopyableId.vue'
import EnumTag from '@/components/admin/EnumTag.vue'
import { userRoleDict } from '@/constants'

import { formatDateTime } from './admin'

import type { BoolDict, Dict } from '@/constants/dict'
import type { UserBrief } from '@/types/admin'
import type { DataTableColumn } from 'naive-ui'

/*
 * 一组小工厂，每个都返回普通的 DataTableColumn，调用方可以用 spread 覆盖任意属性。
 * 刻意不做 DSL：列定义仍然是可以直接读懂的对象字面量。
 */

type Extra<T> = Partial<DataTableColumn<T>>

/** 雪花 ID 列。截断 + 悬停看全量 + 点击复制，替代此前 160px 宽的裸 ID。 */
export function idColumn<T>(title: string, key: Extract<keyof T, string>, extra?: Extra<T>) {
  return {
    key,
    render: (row: T) => h(CopyableId, { value: (row[key] ?? null) as null | string }),
    title,
    width: 110,
    ...extra,
  } as DataTableColumn<T>
}

/** 枚举列。plain 为 true 时渲染纯文本而非标签。 */
export function enumColumn<T, K extends string>(
  title: string,
  key: Extract<keyof T, string>,
  dict: Dict<K>,
  extra?: Extra<T> & { emptyFallback?: string; plain?: boolean },
) {
  const { emptyFallback, plain, ...rest } = extra ?? {}
  return {
    key,
    render: (row: T) => {
      const value = (row[key] ?? null) as null | string
      return plain ? dict.label(value, emptyFallback) : h(EnumTag, { dict, emptyFallback, value })
    },
    title,
    width: 130,
    ...rest,
  } as DataTableColumn<T>
}

/** 布尔列。用布尔字典而不是借道状态枚举取色。 */
export function boolColumn<T>(
  title: string,
  key: Extract<keyof T, string>,
  dict: BoolDict,
  extra?: Extra<T>,
) {
  return {
    key,
    render: (row: T) => {
      const value = row[key] as boolean | null | undefined
      return h(
        NTag,
        { bordered: false, size: 'small', type: dict.tagType(value) },
        { default: () => dict.label(value) },
      )
    },
    title,
    width: 110,
    ...extra,
  } as DataTableColumn<T>
}

export function dateTimeColumn<T>(title: string, key: Extract<keyof T, string>, extra?: Extra<T>) {
  return {
    key,
    render: (row: T) => formatDateTime((row[key] ?? null) as null | string),
    title,
    width: 170,
    ...extra,
  } as DataTableColumn<T>
}

/**
 * 用户列。有 UserBrief 就显示「昵称 · 角色」，否则降级成可复制的 ID。
 * 提交人 / 处理人 / 操作人 / 回复人共用同一个实现。
 */
export function userColumn<T>(
  title: string,
  pick: (row: T) => { brief?: null | UserBrief; fallbackId?: null | string },
  extra?: Extra<T> & { emptyFallback?: string },
) {
  const { emptyFallback = '—', ...rest } = extra ?? {}
  return {
    key: `__user_${title}`,
    minWidth: 160,
    render: (row: T) => {
      const { brief, fallbackId } = pick(row)
      if (brief?.nickname) {
        return brief.role ? `${brief.nickname} · ${userRoleDict.label(brief.role)}` : brief.nickname
      }
      return fallbackId ? h(CopyableId, { value: fallbackId }) : emptyFallback
    },
    title,
    ...rest,
  } as DataTableColumn<T>
}

/** 长文本列，默认省略并悬停显示全文。 */
export function textColumn<T>(title: string, key: Extract<keyof T, string>, extra?: Extra<T>) {
  return {
    ellipsis: { tooltip: true },
    key,
    minWidth: 160,
    title,
    ...extra,
  } as DataTableColumn<T>
}
