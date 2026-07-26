import { defineDict } from './dict'

/**
 * @deprecated 过渡期专用，随 StatusTag.vue 一起删除。
 *
 * 逐字转录自重构前 StatusTag.vue 的 switch，只为在迁移过程中保持渲染结果不变。
 * 不要往这里加新值——新枚举应当有自己的字典。
 */
export const legacyStatusDict = defineDict('legacy_status', {
  accepted: { label: '已采纳', type: 'success' },
  active: { label: '正常', type: 'success' },
  approved: { label: '已通过', type: 'success' },
  banned: { label: '封禁', type: 'error' },
  closed: { label: '已关闭', type: 'error' },
  deleted: { label: '已删除', type: 'error' },
  dismissed: { label: '已驳回', type: 'error' },
  pending: { label: '待处理', type: 'warning' },
  processing: { label: '处理中', type: 'warning' },
  rejected: { label: '已拒绝', type: 'error' },
  resolved: { label: '已解决', type: 'success' },
})
