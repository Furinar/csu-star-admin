import type {
  announcementTypeDict,
  auditActionDict,
  auditTargetTypeDict,
  banSourceDict,
  correctionStatusDict,
  correctionTargetTypeDict,
  courseTypeDict,
  entityStatusDict,
  feedbackStatusDict,
  feedbackTypeDict,
  notificationResultDict,
  reportStatusDict,
  reportTargetTypeDict,
  resourceStatusDict,
  resourceTypeDict,
  supplementRequestTypeDict,
  supplementStatusDict,
  userRoleDict,
  userStatusDict,
  violationScopeDict,
} from '@/constants'
import type { DictKey } from '@/constants/dict'
import type { MenuMixedOptions } from '@/router/interface'

/*
 * 枚举联合类型统一从字典派生，避免手写联合与字典漂移。
 * 历史教训：这里曾写死 'admin' | 'auditor' | 'student'——'student' 后端根本不存在，
 * 而占绝大多数的 'user' 反而漏了；同一个概念在本文件里还并存着第二套矛盾的定义。
 */
export type UserRole = DictKey<typeof userRoleDict>
export type UserStatus = DictKey<typeof userStatusDict>
export type BanSource = DictKey<typeof banSourceDict>
export type ViolationScope = DictKey<typeof violationScopeDict>
export type ReportStatus = DictKey<typeof reportStatusDict>
export type ReportTargetType = DictKey<typeof reportTargetTypeDict>
export type CorrectionStatus = DictKey<typeof correctionStatusDict>
export type CorrectionTargetType = DictKey<typeof correctionTargetTypeDict>
export type FeedbackType = DictKey<typeof feedbackTypeDict>
export type FeedbackStatus = DictKey<typeof feedbackStatusDict>
export type SupplementRequestType = DictKey<typeof supplementRequestTypeDict>
export type SupplementStatus = DictKey<typeof supplementStatusDict>
export type ResourceType = DictKey<typeof resourceTypeDict>
export type ResourceStatus = DictKey<typeof resourceStatusDict>
export type CourseType = DictKey<typeof courseTypeDict>
export type EntityStatus = DictKey<typeof entityStatusDict>
export type AnnouncementType = DictKey<typeof announcementTypeDict>
export type AuditAction = DictKey<typeof auditActionDict>
export type AuditTargetType = DictKey<typeof auditTargetTypeDict>

/**
 * 课程-教师关联状态。后端列表 SQL 硬过滤了 status='active'，
 * 所以实际返回值恒为 'active'，canceled 的关联无法通过接口取到。
 */
export type RelationStatus = 'active' | 'canceled'
export type NotificationResult = DictKey<typeof notificationResultDict>

export interface AuthUserProfile {
  id: string
  nickname: string
  avatar_url?: string
  role: UserRole
  email_verified?: boolean
  /**
   * 后端 resp.UserProfileResp.FreeDownloadCount 是 Go string，
   * 而 repo.AdminUserItem.FreeDownloadCount 是 int —— 同一概念两种线上类型。
   * 这里刻意与 AdminUserItem.free_download_count 保持不同，不要「顺手统一」。
   */
  free_download_count?: string
}

export interface AuthSession {
  access_token: string
  refresh_token: string
  expires_in?: string
  user_profile: AuthUserProfile
}

export interface CurrentUser {
  id: string
  name: string
  nickname: string
  avatar: string
  role: Extract<UserRole, 'admin' | 'auditor'>
  token: string | null
  refreshToken: string | null
  menu: MenuMixedOptions[]
}

export interface DepartmentItem {
  id: number
  name: string
}

export interface UserBrief {
  id: string
  nickname: string
  /** 可能是 `identicon:<md5>` 哨兵值而非真实 URL，展示前请过 resolveAvatarUrl。 */
  avatar_url?: string
  role?: UserRole
}

export interface AdminStatistics {
  total_users: number
  total_resources: number
  total_evaluations: number
  total_courses: number
  total_teachers: number
  today_new_users: number
  today_new_resources: number
  today_new_evaluations: number
  pending_reports_count: number
  pending_corrections_count: number
  pending_feedbacks_count: number
  pending_supplement_requests_count: number
  deleted_resources_count: number
  deleted_courses_count: number
  deleted_teachers_count: number
}

export interface AdminReportItem {
  id: string
  user_id: string
  user?: UserBrief
  /** 处理人。未处理时后端直接省略该字段。 */
  processor?: UserBrief
  target_preview?: AdminReportTargetPreview | null
  target_type: ReportTargetType
  target_id: string
  /** 自由文本，后端只校验非空，不要按封闭枚举处理。 */
  reason: string
  description: string
  status: ReportStatus
  processor_id?: string | null
  processed_at?: string | null
  process_note?: string
  created_at: string
  updated_at: string
}

export interface AdminReportTargetPreview {
  title: string
  subtitle?: string
  content?: string
  /**
   * 与 AdminReportItem.status 是两套不同枚举：评价/资源用 resource_status、课程用 active/deleted。
   * 渲染时请用 reportTargetStatusDictOf(target_type) 取字典。
   */
  status?: string
  author_name?: string
  created_at?: string | null
  missing?: boolean
}

export type CorrectionField =
  | 'avatar_url'
  | 'bio'
  | 'course_type'
  | 'department_id'
  | 'description'
  | 'homepage_url'
  | 'name'
  | 'title'
  | 'tutor_type'

export interface AdminCorrectionItem {
  id: string
  user_id: string
  user?: UserBrief
  processor?: UserBrief
  target_type: CorrectionTargetType
  target_id: string
  field: CorrectionField
  /** 目标当前的字段值，用于和 suggested_value 对比。 */
  current_value?: string
  /** 仅 field === 'department_id' 时非空：把学院 ID 翻译成学院名。 */
  current_value_display?: string
  suggested_value: string
  suggested_value_display?: string
  /** 纠错目标已被删除，此时 current_value 无意义。 */
  target_missing?: boolean
  status: CorrectionStatus
  processor_id?: string | null
  processed_at?: string | null
  process_note?: string
  created_at: string
  updated_at: string
}

export interface AdminFeedbackItem {
  id: string
  user_id: string
  user?: UserBrief
  /** 回复人。未回复时后端直接省略该字段。 */
  replier?: UserBrief
  type: FeedbackType
  title: string
  content: string
  attachments: string[]
  status: FeedbackStatus
  replied_by?: string | null
  replied_at?: string | null
  reply?: string
  created_at: string
  updated_at: string
}

export interface ResourceDeletePayload {
  reason: string
}

export interface AdminUserCreatePayload {
  email: string
  password: string
  nickname?: string
  avatar_url?: string
  role?: UserRole
}

export interface AdminUserUpdatePayload {
  email?: string
  password?: string
  nickname?: string
}

export interface AdminUserItem {
  id: string
  email?: string | null
  /** 学号。目前只由后端从存量校园邮箱回填，管理端只读展示。 */
  student_id?: string | null
  nickname: string
  /** 可能是 `identicon:<md5>` 哨兵值而非真实 URL，展示前请过 resolveAvatarUrl。 */
  avatar_url: string
  role: UserRole
  status: UserStatus
  /** 管理员手动封禁恒为 null（永久），只有风控自动封禁才有到期时间。 */
  ban_until?: string | null
  ban_reason?: string
  /** '' 表示从未被处罚，与「来源未知」是两回事。 */
  ban_source?: '' | BanSource
  violation_count: number
  last_violation_at?: string | null
  email_verified: boolean
  points: number
  free_download_count: number
  last_login_at?: string | null
  created_at: string
  updated_at: string
}

export interface AdminUserViolationItem {
  id: string
  user_id: string
  scope: ViolationScope
  trigger_key?: string
  reason: string
  evidence?: Record<string, unknown> | null
  penalty_level: number
  ban_duration_seconds: number
  created_at: string
}

export interface AdminAnnouncementItem {
  id: string
  title: string
  content: string
  type: AnnouncementType
  is_pinned: boolean
  is_published: boolean
  published_at?: string | null
  expires_at?: string | null
  /**
   * 后端列表用 Unscoped() 查询，软删除的公告也会返回，只能靠这个字段区分。
   * 不展示它，管理员就会看到一条已删除的公告而毫无察觉。
   */
  deleted_at?: string | null
  created_at: string
  updated_at: string
}

export interface AdminCourseItem {
  id: string
  name: string
  course_type: CourseType
  description: string
  credits: number
  resource_count: number
  eval_count: number
  favorite_count: number
  status: EntityStatus
  created_at: string
  updated_at: string
}

export interface AdminTeacherItem {
  id: string
  name: string
  title: string
  department_id: number
  department_name: string
  avatar_url: string
  bio: string
  tutor_type: string
  homepage_url: string
  favorite_count: number
  eval_count: number
  status: EntityStatus
  created_at: string
  updated_at: string
}

export interface AdminCourseRelationItem {
  course_id: string
  teacher_id: string
  teacher_name: string
  title: string
  avatar_url: string
  relation_status: RelationStatus
  created_at: string
  updated_at: string
  canceled_at?: string | null
}

export interface AdminTeacherRelationItem {
  teacher_id: string
  course_id: string
  course_name: string
  course_type: CourseType
  relation_status: RelationStatus
  created_at: string
  updated_at: string
  canceled_at?: string | null
}

export interface AdminResourceItem {
  id: string
  title: string
  course_id: string
  course_name: string
  uploader_id: string
  uploader_name: string
  resource_type: ResourceType
  status: ResourceStatus
  downloads: number
  views: number
  likes: number
  comment_count: number
  created_at: string
  updated_at: string
}

export interface AdminAuditLogItem {
  id: string
  operator_id: string
  operator?: UserBrief
  action: AuditAction
  target_type: AuditTargetType
  target_id: string
  /** 由后端按 target_type 解析出的对象名称；举报/纠错/反馈等无名对象为空。 */
  target_name?: string
  old_values?: Record<string, unknown> | null
  new_values?: Record<string, unknown> | null
  reason?: string
  created_at: string
}

export interface SupplementRequestItem {
  id: string
  user_id: string
  user?: UserBrief
  request_type: SupplementRequestType
  status: SupplementStatus
  contact: string
  teacher_name?: string
  department_id?: number | null
  department_name?: string
  course_name?: string
  course_type?: CourseType
  remark?: string
  reviewed_by?: string | null
  reviewed_at?: string | null
  review_note?: string
  approved_target_type?: string
  approved_target_id?: string | null
  created_at: string
  updated_at: string
}

export interface ReportHandlePayload {
  action: 'resolve' | 'dismiss'
  remark?: string
}

export interface CorrectionHandlePayload {
  action: 'approve' | 'reject'
  remark?: string
}

export interface FeedbackReplyPayload {
  reply: string
  status?: Exclude<FeedbackStatus, 'pending'>
}

export interface UserAdjustPointsPayload {
  delta: number
  reason: string
}

export interface UserNotificationPayload {
  title: string
  content: string
  result?: NotificationResult
}

export interface AnnouncementPayload {
  title?: string
  content?: string
  type?: AnnouncementType
  is_pinned?: boolean
  is_published?: boolean
  published_at?: string | null
  expires_at?: string | null
}

export interface CoursePayload {
  name?: string
  course_type?: CourseType
  description?: string | null
  credits?: number | null
}

export interface TeacherPayload {
  name?: string
  department_id?: number
  title?: string | null
  avatar_url?: string | null
  bio?: string | null
  tutor_type?: string | null
  homepage_url?: string | null
}

/** 出站邮件通道类型。云厂商通道恒排在自填 SMTP 之前，tier 只在同类型内部排序。 */
export type MailProviderKind = 'aliyun_dm' | 'tencent_ses' | 'custom_smtp'

export interface MailProviderItem {
  id: string
  name: string
  kind: MailProviderKind
  host: string
  port: number
  tls_mode: 'implicit' | 'starttls'
  username: string
  /** 脱敏后的密码占位，接口永不回传明文。 */
  password_mask: string
  from_email_addr: string
  from_name: string
  tier: number
  enabled: boolean
  is_cloud: boolean
  last_ok_at?: string | null
  last_err_at?: string | null
  last_err?: string
}

export interface MailProviderPayload {
  name: string
  kind: MailProviderKind
  host: string
  port: number
  tls_mode: 'implicit' | 'starttls'
  username: string
  /** 编辑时留空表示不修改密码。 */
  password?: string
  from_email_addr: string
  from_name?: string
  tier: number
  enabled: boolean
}

export interface MailProviderListResult {
  items: MailProviderItem[]
  errors?: string[]
  warnings?: string[]
}

/** 与后端 wiki_sections.key 对齐；可扩展 */
export type WikiSection = string

export interface AdminWikiSectionMeta {
  key: string
  title: string
  sort_order: number
  allow_categories: boolean
}

export interface AdminWikiCategoryItem {
  id: string
  section: WikiSection
  name: string
  sort_order: number
  doc_count: number
  created_at: string
  updated_at: string
}

export interface AdminWikiDocMeta {
  id: string
  section: WikiSection
  category_id?: string | null
  slug: string
  title: string
  sort_order: number
  is_published: boolean
  updated_at: string
}

export interface AdminWikiDocDetail {
  id: string
  section: WikiSection
  category_id?: string | null
  slug: string
  title: string
  content: string
  sort_order: number
  is_published: boolean
  published_at?: string | null
  created_at: string
  updated_at: string
}

export interface WikiCategoryPayload {
  section?: WikiSection
  name?: string
  sort_order?: number
}

export interface WikiDocCreatePayload {
  section: WikiSection
  category_id?: string
  slug?: string
  title: string
  content?: string
  sort_order?: number
}

export interface WikiDocUpdatePayload {
  // category_id 传空字符串表示移到板块直属
  category_id?: string
  slug?: string
  title?: string
  content?: string
  sort_order?: number
}

export interface WikiImageUploadResult {
  url: string
  file_key: string
}
