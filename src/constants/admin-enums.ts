import { defineBoolDict, defineDict } from './dict'

/*
 * 后端枚举的唯一映射来源。
 *
 * 取值权威：csu-star-backend/internal/model/*.go。新增枚举值时先对照后端常量，
 * 不要凭接口返回样本猜测——漏掉的值会在界面上显示成「xxx（未识别）」的红色标签。
 *
 * 已有措辞一律照抄各页面原来的筛选下拉框，保证这次重构不改变任何既有文案。
 */

/* ---------------- 用户 ---------------- */

/** 表格/筛选用的短称谓。 */
export const userRoleDict = defineDict('user_role', {
  admin: { label: '管理员', type: 'warning' },
  auditor: { label: '审核员', type: 'info' },
  user: { label: '普通用户' },
})

/** 侧边栏个人面板用的长称谓，key 与 userRoleDict 一致、措辞更正式。 */
export const userRoleFullDict = defineDict('user_role_full', {
  admin: { label: '系统管理员', type: 'warning' },
  auditor: { label: '内容审核员', type: 'info' },
  user: { label: '普通用户' },
})

export const userStatusDict = defineDict('user_status', {
  active: { label: '正常', type: 'success' },
  banned: { label: '封禁', type: 'error' },
})

/**
 * 处罚来源。措辞刻意带「处罚」二字：用户表里「角色」和「处罚来源」是相邻两列，
 * 若都渲染成「管理员」，读者无法分辨这一列说的是「他是管理员」还是「他被管理员封了」。
 */
export const banSourceDict = defineDict('ban_source', {
  admin: { label: '管理员处罚', type: 'warning' },
  system: { label: '系统风控', type: 'error' },
})

export const violationScopeDict = defineDict('violation_scope', {
  resource_abort: { label: '资源上传中止' },
  resource_download: { label: '资源下载' },
  resource_finalize: { label: '资源上传提交' },
  resource_prepare: { label: '资源上传预检' },
})

export const notificationResultDict = defineDict('notification_result', {
  approved: { label: '通过', type: 'success' },
  inform: { label: '通知', type: 'info' },
  rejected: { label: '拒绝', type: 'error' },
})

/* ---------------- 举报 ---------------- */

export const reportStatusDict = defineDict('report_status', {
  dismissed: { label: '已驳回' },
  pending: { label: '待处理', type: 'warning' },
  resolved: { label: '已解决', type: 'success' },
})

export const reportTargetTypeDict = defineDict('report_target_type', {
  comment: { label: '评论' },
  course: { label: '课程' },
  course_evaluation: { label: '课程评价' },
  course_evaluation_reply: { label: '课程评价回复' },
  resource: { label: '资源' },
  teacher_evaluation: { label: '教师评价' },
  teacher_evaluation_reply: { label: '教师评价回复' },
})

/* ---------------- 纠错 ---------------- */

export const correctionStatusDict = defineDict('correction_status', {
  accepted: { label: '已采纳', type: 'success' },
  pending: { label: '待处理', type: 'warning' },
  rejected: { label: '已拒绝', type: 'error' },
})

export const correctionTargetTypeDict = defineDict('correction_target_type', {
  course: { label: '课程' },
  teacher: { label: '教师' },
})

/*
 * 纠错字段名按目标类型分开：'name' 对课程是「课程名称」、对教师是「教师姓名」，
 * 合并成一份字典就必然有一边显示错。
 * 字段清单对应后端 model.CorrectionFieldsByTargetType。
 */
export const courseCorrectionFieldDict = defineDict('correction_field_course', {
  course_type: { label: '课程类型' },
  description: { label: '课程简介' },
  name: { label: '课程名称' },
})

export const teacherCorrectionFieldDict = defineDict('correction_field_teacher', {
  avatar_url: { label: '头像地址' },
  bio: { label: '个人简介' },
  department_id: { label: '所属学院' },
  homepage_url: { label: '个人主页' },
  name: { label: '教师姓名' },
  title: { label: '职称' },
  tutor_type: { label: '导师类型' },
})

export function correctionFieldDictOf(targetType?: null | string) {
  return targetType === 'course' ? courseCorrectionFieldDict : teacherCorrectionFieldDict
}

/* ---------------- 反馈 ---------------- */

export const feedbackTypeDict = defineDict('feedback_type', {
  bug: { label: '缺陷', type: 'error' },
  complaint: { label: '投诉', type: 'warning' },
  other: { label: '其他' },
  suggestion: { label: '建议', type: 'info' },
})

export const feedbackStatusDict = defineDict('feedback_status', {
  closed: { label: '已关闭' },
  pending: { label: '待处理', type: 'warning' },
  processing: { label: '处理中', type: 'info' },
  resolved: { label: '已解决', type: 'success' },
})

/* ---------------- 补录申请 ---------------- */

export const supplementRequestTypeDict = defineDict('supplement_request_type', {
  course: { label: '课程' },
  teacher: { label: '老师' },
})

export const supplementStatusDict = defineDict('supplement_status', {
  approved: { label: '已通过', type: 'success' },
  pending: { label: '待处理', type: 'warning' },
  rejected: { label: '已驳回', type: 'error' },
})

/* ---------------- 内容 ---------------- */

export const resourceTypeDict = defineDict('resource_type', {
  exam: { label: '试卷' },
  lab: { label: '实验' },
  notes: { label: '笔记' },
  other: { label: '其他' },
  pdf: { label: 'PDF' },
  ppt: { label: '课件' },
})

/** 注意：教师评价 / 课程评价的 status 复用的也是这套 resource_status 枚举。 */
export const resourceStatusDict = defineDict('resource_status', {
  approved: { label: '已通过', type: 'success' },
  deleted: { label: '已删除', type: 'error' },
  draft: { label: '草稿' },
  pending: { label: '待审核', type: 'warning' },
  rejected: { label: '已拒绝', type: 'error' },
})

export const courseTypeDict = defineDict('course_type', {
  non_public: { label: '非公选课' },
  public: { label: '公选课' },
})

/** 课程与教师共用的软删除状态。课程表没有 deleted_at 列，删除与否只看 status。 */
export const entityStatusDict = defineDict('entity_status', {
  active: { label: '正常', type: 'success' },
  deleted: { label: '已删除', type: 'error' },
})

export const announcementTypeDict = defineDict('announcement_type', {
  feature: { label: '功能', type: 'success' },
  maintenance: { label: '维护', type: 'warning' },
  notice: { label: '通知', type: 'info' },
})

export const announcementPublishDict = defineBoolDict(
  'announcement_published',
  { label: '已发布', type: 'success' },
  { label: '未发布' },
)

export const pinnedDict = defineBoolDict('pinned', { label: '置顶', type: 'warning' }, { label: '普通' })

export const yesNoDict = defineBoolDict('yes_no', { label: '是' }, { label: '否' })

/* ---------------- 邮件通道 ---------------- */

export const tlsModeDict = defineDict('tls_mode', {
  implicit: { label: '隐式 TLS（465）' },
  starttls: { label: 'STARTTLS（25 / 587）' },
})

export const enabledDict = defineBoolDict('enabled', { label: '启用', type: 'success' }, { label: '停用' })

/* ---------------- 审计日志 ---------------- */

export const auditActionDict = defineDict('audit_action', {
  approve: { label: '通过/处理', type: 'success' },
  auto_ban: { label: '风控自动封禁', type: 'error' },
  auto_unban: { label: '风控自动解封', type: 'info' },
  auto_violation: { label: '风控记违规', type: 'warning' },
  ban: { label: '封禁', type: 'error' },
  create: { label: '创建', type: 'success' },
  delete: { label: '删除', type: 'error' },
  manual_adjust_points: { label: '人工调分', type: 'info' },
  reject: { label: '驳回', type: 'warning' },
  unban: { label: '解封', type: 'success' },
  update: { label: '修改', type: 'info' },
})

export const auditTargetTypeDict = defineDict('audit_target_type', {
  announcement: { label: '公告' },
  correction: { label: '纠错' },
  course: { label: '课程' },
  course_teacher_relation: { label: '课程-教师关联' },
  feedback: { label: '反馈' },
  notification: { label: '通知' },
  report: { label: '举报' },
  resource: { label: '资源' },
  teacher: { label: '教师' },
  user: { label: '用户' },
  wiki_category: { label: 'Wiki 分类' },
  wiki_document: { label: 'Wiki 文档' },
})

/**
 * (action, target_type) 复合标签表。
 *
 * 两个必须保留它的理由：
 * 1. 历史日志行里 approve 仍然承载着「创建公告 / 编辑课程 / 回复反馈 / 建立关联 / 发送通知」
 *    等十余种含义（后端已改用 create/update，但存量数据改不了），不消歧就会显示成「通过」。
 * 2. 即便用新的 create/update，「create + notification」说成「创建」也不如「发送通知」清楚。
 */
const AUDIT_ACTION_BY_TARGET: Partial<Record<string, Record<string, string>>> = {
  // 存量数据专用：这些组合在新代码里不会再产生
  approve: {
    announcement: '保存公告（旧）',
    correction: '采纳纠错',
    course: '编辑课程（旧）',
    course_teacher_relation: '建立关联（旧）',
    feedback: '回复反馈（旧）',
    notification: '发送通知（旧）',
    report: '处理举报',
    resource: '通过资源',
    teacher: '编辑教师（旧）',
  },
  create: {
    announcement: '新建公告',
    course: '新建课程',
    course_teacher_relation: '建立关联',
    notification: '发送通知',
    teacher: '新建教师',
    user: '创建用户',
    wiki_category: '新建 Wiki 分类',
    wiki_document: '新建 Wiki 文档',
  },
  delete: {
    course_teacher_relation: '取消关联',
    wiki_category: '删除 Wiki 分类',
    wiki_document: '删除 Wiki 文档',
  },
  update: {
    announcement: '编辑公告',
    course: '编辑课程',
    course_teacher_relation: '恢复关联',
    feedback: '回复反馈',
    teacher: '编辑教师',
    user: '编辑用户',
    wiki_category: '更新 Wiki 分类',
    wiki_document: '更新 Wiki 文档',
  },
}

export function auditActionLabel(action?: null | string, targetType?: null | string) {
  const override = action && targetType ? AUDIT_ACTION_BY_TARGET[action]?.[targetType] : undefined
  return override ?? auditActionDict.label(action)
}

/**
 * 举报预览里的 status 与举报自身的 status 是两套不同的枚举：
 * 评价和资源用 resource_status，课程用 active/deleted。同名不同义，必须按目标类型取字典。
 */
export function reportTargetStatusDictOf(targetType?: null | string) {
  return targetType === 'course' ? entityStatusDict : resourceStatusDict
}
