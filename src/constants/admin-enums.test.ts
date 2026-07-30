import { describe, expect, it } from 'vitest'

import {
  announcementPublishDict,
  auditActionLabel,
  banSourceDict,
  correctionFieldDictOf,
  courseCorrectionFieldDict,
  enabledDict,
  entityStatusDict,
  reportTargetStatusDictOf,
  resourceStatusDict,
  supplementStatusDict,
  teacherCorrectionFieldDict,
  tlsModeDict,
  userRoleDict,
  userRoleFullDict,
} from './admin-enums'
import { defineDict } from './dict'

describe('字典基础行为', () => {
  const dict = defineDict('demo', {
    a: { label: '甲', type: 'success' },
    b: { label: '乙' },
  })

  it('空值与未映射值必须可区分', () => {
    // 「没有值」用兜底文案
    expect(dict.label(null)).toBe('—')
    expect(dict.label('')).toBe('—')
    expect(dict.label(undefined, '无')).toBe('无')
    // 「有值但不认识」必须显式标注，而不是静默把原始码透传给用户
    expect(dict.label('zzz')).toBe('zzz（未识别）')
    expect(dict.tagType('zzz')).toBe('error')
  })

  it('options 与 label 同源，不可能不一致', () => {
    for (const option of dict.options()) {
      expect(option.label).toBe(dict.label(option.value as string))
    }
  })

  it('options 支持收窄为渲染项的子集', () => {
    expect(dict.options(['b'])).toEqual([{ label: '乙', value: 'b' }])
  })
})

describe('修复过的具体缺陷', () => {
  it('UserRole 含后端真实存在的 user，且不含虚构的 student', () => {
    expect(userRoleDict.keys).toContain('user')
    expect(userRoleDict.keys).not.toContain('student')
    expect(userRoleDict.label('user')).toBe('普通用户')
  })

  it('角色与处罚来源的 admin 措辞不同，避免相邻两列同字不同义', () => {
    expect(userRoleDict.label('admin')).toBe('管理员')
    expect(banSourceDict.label('admin')).toBe('管理员处罚')
    expect(userRoleDict.label('admin')).not.toBe(banSourceDict.label('admin'))
  })

  it('空的处罚来源表示「从未被处罚」，与未知来源不同', () => {
    expect(banSourceDict.label('', '无处罚')).toBe('无处罚')
    expect(banSourceDict.label('mystery', '无处罚')).toBe('mystery（未识别）')
  })

  it('侧边栏长称谓与表格短称谓 key 一致、措辞不同', () => {
    expect(userRoleFullDict.keys).toEqual(userRoleDict.keys)
    expect(userRoleFullDict.label('admin')).toBe('系统管理员')
    // 未知角色不再被渲染成「内容审核员」
    expect(userRoleFullDict.label('someone')).toBe('someone（未识别）')
  })

  it('发布状态用布尔字典，不再借道状态枚举显示「已通过/已关闭」', () => {
    expect(announcementPublishDict.label(true)).toBe('已发布')
    expect(announcementPublishDict.label(false)).toBe('未发布')
  })

  it('approved 在不同命名空间下含义与颜色互相独立', () => {
    expect(resourceStatusDict.label('approved')).toBe('已通过')
    expect(supplementStatusDict.label('approved')).toBe('已通过')
    // 关键是它们是两个独立条目，可以各自演化而不互相牵连
    expect(resourceStatusDict.entries.approved).not.toBe(supplementStatusDict.entries.approved)
    // pending 的措辞本来就不同，正是合并字典时会被抹掉的差异
    expect(resourceStatusDict.label('pending')).toBe('待审核')
    expect(supplementStatusDict.label('pending')).toBe('待处理')
  })

  it('纠错字段名按目标类型区分：name 对课程和教师含义不同', () => {
    expect(courseCorrectionFieldDict.label('name')).toBe('课程名称')
    expect(teacherCorrectionFieldDict.label('name')).toBe('教师姓名')
    expect(correctionFieldDictOf('course').label('name')).toBe('课程名称')
    expect(correctionFieldDictOf('teacher').label('name')).toBe('教师姓名')
  })

  it('举报预览的 status 与举报自身 status 是不同枚举', () => {
    // 课程走 active/deleted
    expect(reportTargetStatusDictOf('course')).toBe(entityStatusDict)
    // 评价与资源复用 resource_status
    expect(reportTargetStatusDictOf('teacher_evaluation')).toBe(resourceStatusDict)
    expect(reportTargetStatusDictOf('resource').label('deleted')).toBe('已删除')
  })

  it('邮件通道 tls_mode 的表单选项与表格渲染同源', () => {
    // 之前表单下拉框写中文、表格列直接渲染 implicit/starttls
    for (const option of tlsModeDict.options()) {
      expect(option.label).toBe(tlsModeDict.label(option.value as string))
    }
    expect(tlsModeDict.label('implicit')).toBe('隐式 TLS（465）')
    expect(enabledDict.label(true)).toBe('启用')
    expect(enabledDict.label(false)).toBe('停用')
  })

  it('审计日志按 (action, target_type) 消歧', () => {
    // 新数据：后端已改用 create/update
    expect(auditActionLabel('create', 'announcement')).toBe('新建公告')
    expect(auditActionLabel('update', 'course')).toBe('编辑课程')
    expect(auditActionLabel('update', 'feedback')).toBe('回复反馈')
    expect(auditActionLabel('create', 'notification')).toBe('发送通知')
    // approve 现在只剩审核语义
    expect(auditActionLabel('approve', 'report')).toBe('处理举报')
    expect(auditActionLabel('approve', 'correction')).toBe('采纳纠错')
    // 存量数据：approve 仍承载旧含义，必须能读懂并标注
    expect(auditActionLabel('approve', 'course')).toBe('编辑课程（旧）')
    expect(auditActionLabel('approve', 'feedback')).toBe('回复反馈（旧）')
    // 未命中复合表时回落到通用标签
    expect(auditActionLabel('ban', 'user')).toBe('封禁')
    expect(auditActionLabel('approve', null)).toBe('通过/处理')
    // Wiki 审计目标（后端 create/update/delete + wiki_*）
    expect(auditActionLabel('create', 'wiki_document')).toBe('新建 Wiki 文档')
    expect(auditActionLabel('update', 'wiki_category')).toBe('更新 Wiki 分类')
    expect(auditActionLabel('delete', 'wiki_document')).toBe('删除 Wiki 文档')
  })
})
