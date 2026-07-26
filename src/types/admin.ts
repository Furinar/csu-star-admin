import type { MenuMixedOptions } from '@/router/interface'

export type UserRole = 'admin' | 'auditor' | 'student'

export interface AuthUserProfile {
  id: string
  nickname: string
  avatar_url?: string
  role: UserRole
  email_verified?: boolean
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
  avatar_url?: string
  role?: string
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
  target_preview?: AdminReportTargetPreview | null
  target_type: string
  target_id: string
  reason: string
  description: string
  status: 'pending' | 'resolved' | 'dismissed'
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
  status?: string
  author_name?: string
  created_at?: string | null
  missing?: boolean
}

export interface AdminCorrectionItem {
  id: string
  user_id: string
  user?: UserBrief
  target_type: string
  target_id: string
  field: string
  suggested_value: string
  status: 'pending' | 'accepted' | 'rejected'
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
  type: string
  title: string
  content: string
  attachments: string[]
  status: 'pending' | 'processing' | 'resolved' | 'closed'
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
  role?: 'user' | 'auditor' | 'admin'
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
  avatar_url: string
  role: 'user' | 'auditor' | 'admin'
  status: 'active' | 'banned'
  ban_until?: string | null
  ban_reason?: string
  ban_source?: '' | 'admin' | 'system'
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
  scope: string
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
  type: 'notice' | 'maintenance' | 'feature'
  is_pinned: boolean
  is_published: boolean
  published_at?: string | null
  expires_at?: string | null
  created_at: string
  updated_at: string
}

export interface AdminCourseItem {
  id: string
  name: string
  course_type: 'public' | 'non_public'
  description: string
  credits: number
  resource_count: number
  eval_count: number
  favorite_count: number
  status: 'active' | 'deleted'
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
  status: 'active' | 'deleted'
  created_at: string
  updated_at: string
}

export interface AdminCourseRelationItem {
  course_id: string
  teacher_id: string
  teacher_name: string
  title: string
  avatar_url: string
  relation_status: 'active' | 'canceled'
  created_at: string
  updated_at: string
  canceled_at?: string | null
}

export interface AdminTeacherRelationItem {
  teacher_id: string
  course_id: string
  course_name: string
  course_type: 'public' | 'non_public'
  relation_status: 'active' | 'canceled'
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
  resource_type: string
  status: 'draft' | 'pending' | 'approved' | 'rejected' | 'deleted'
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
  action: string
  target_type: string
  target_id: string
  old_values?: Record<string, unknown> | null
  new_values?: Record<string, unknown> | null
  reason?: string
  created_at: string
}

export interface SupplementRequestItem {
  id: string
  user_id: string
  user?: UserBrief
  request_type: 'teacher' | 'course'
  status: 'pending' | 'approved' | 'rejected'
  contact: string
  teacher_name?: string
  department_id?: number | null
  department_name?: string
  course_name?: string
  course_type?: string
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
  status?: 'processing' | 'resolved' | 'closed'
}

export interface UserAdjustPointsPayload {
  delta: number
  reason: string
}

export interface UserNotificationPayload {
  title: string
  content: string
  result?: 'inform' | 'approved' | 'rejected'
}

export interface AnnouncementPayload {
  title?: string
  content?: string
  type?: 'notice' | 'maintenance' | 'feature'
  is_pinned?: boolean
  is_published?: boolean
  published_at?: string | null
  expires_at?: string | null
}

export interface CoursePayload {
  name?: string
  course_type?: 'public' | 'non_public'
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

export type WikiSection = 'compass' | 'major'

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
