import type { SelectOption } from 'naive-ui'

export type DictTagType = 'default' | 'error' | 'info' | 'primary' | 'success' | 'warning'

export interface DictEntry {
  label: string
  /** naive-ui NTag 的 type，不填则渲染为中性标签。 */
  type?: DictTagType
}

/**
 * 渲染标签只需要这两个方法，且都不涉及 key 的具体联合类型。
 * 组件依赖这个窄接口而非 Dict<K>，可以避开 options() 参数逆变导致的
 * 「Dict<'a'|'b'> 不能赋给 Dict<string>」问题。
 */
export interface LabelSource {
  label: (value?: null | string, emptyFallback?: string) => string
  tagType: (value?: null | string) => DictTagType
}

export interface Dict<K extends string> extends LabelSource {
  /** 命名空间，如 'report_status'，只用于开发期告警定位。 */
  readonly name: string
  readonly keys: readonly K[]
  readonly entries: Readonly<Record<K, DictEntry>>
  has: (value: unknown) => value is K
  /** 筛选下拉框的唯一来源。传 subset 可收窄（如只允许流转到部分状态）。 */
  options: (subset?: readonly K[]) => SelectOption[]
}

export type DictKey<D> = D extends Dict<infer K> ? K : never

const EMPTY_LABEL = '—'

/**
 * 建立一个枚举字典。
 *
 * 这层存在的意义是让「筛选下拉框的选项」和「表格列的渲染」共用同一份映射：
 * 之前两者各写各的，已经出现同一个文件里下拉框写「老师/课程」、表格却显示 teacher/course 的矛盾。
 */
export function defineDict<const K extends string>(name: string, entries: Record<K, DictEntry>): Dict<K> {
  const keys = Object.freeze(Object.keys(entries) as K[])
  const frozen = Object.freeze(entries)

  return Object.freeze({
    entries: frozen,
    has: (value: unknown): value is K => typeof value === 'string' && value in frozen,
    keys,
    label: (value?: null | string, emptyFallback = EMPTY_LABEL) => {
      if (value == null || value === '') return emptyFallback
      const hit = frozen[value as K]
      if (hit) return hit.label
      if (import.meta.env.DEV) {
        console.warn(`[dict:${name}] 未映射的枚举值：${JSON.stringify(value)}`)
      }
      return `${value}（未识别）`
    },
    name,
    options: (subset?: readonly K[]) =>
      (subset ?? keys).map((key) => ({ label: frozen[key].label, value: key })),
    tagType: (value?: null | string): DictTagType => {
      if (value == null || value === '') return 'default'
      return frozen[value as K]?.type ?? 'error'
    },
  })
}

/**
 * 布尔字典没有 options()：naive-ui 的 SelectOption.value 只接受 string | number，
 * 布尔值无法直接作为选项值。目前也没有任何布尔型筛选框，需要时再单独设计。
 */
export interface BoolDict {
  readonly name: string
  label: (value?: boolean | null, emptyFallback?: string) => string
  tagType: (value?: boolean | null) => DictTagType
}

/**
 * 布尔字段也需要自己的命名空间。
 *
 * 反例：公告页曾用 `is_published ? 'approved' : 'closed'` 借状态枚举取色，
 * 结果「发布状态」列显示成「已通过 / 已关闭」。布尔值不该借道状态枚举。
 */
export function defineBoolDict(name: string, trueEntry: DictEntry, falseEntry: DictEntry): BoolDict {
  const inner = defineDict(name, { false: falseEntry, true: trueEntry })
  return Object.freeze({
    label: (value?: boolean | null, emptyFallback = EMPTY_LABEL) =>
      value == null ? emptyFallback : inner.label(String(value)),
    name,
    tagType: (value?: boolean | null) => (value == null ? 'default' : inner.tagType(String(value))),
  })
}
