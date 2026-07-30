import request, { unwrapPayload, unwrapResponse } from '@/utils/request'

import type {
  AdminAnnouncementItem,
  AdminAuditLogItem,
  AdminCorrectionItem,
  AdminCourseItem,
  AdminCourseRelationItem,
  AdminUserCreatePayload,
  AdminFeedbackItem,
  AdminReportItem,
  AdminResourceItem,
  AdminStatistics,
  AdminTeacherItem,
  AdminTeacherRelationItem,
  AdminUserItem,
  AdminUserUpdatePayload,
  AdminUserViolationItem,
  AdminWikiCategoryItem,
  AdminWikiDocDetail,
  AdminWikiDocMeta,
  AdminWikiSectionMeta,
  WikiCategoryPayload,
  WikiDocCreatePayload,
  WikiDocUpdatePayload,
  WikiImageUploadResult,
  WikiSection,
  MailProviderListResult,
  MailProviderItem,
  MailProviderPayload,
  AnnouncementPayload,
  CorrectionHandlePayload,
  CoursePayload,
  FeedbackReplyPayload,
  ResourceDeletePayload,
  ReportHandlePayload,
  SupplementRequestItem,
  TeacherPayload,
  UserAdjustPointsPayload,
  UserNotificationPayload,
} from '@/types/admin'

function getPageParams(params?: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(params || {}).filter(
      ([, value]) => value !== '' && value !== undefined && value !== null,
    ),
  )
}

function unwrapPageData<T>(payload: ResponseBody<PaginationData<T[]>>) {
  const data = unwrapPayload(payload)
  return {
    items: data.items || data.list || [],
    total: data.total || 0,
    // 后端会归一化 page/size，回显值才是真正生效的分页参数
    page: data.page,
    size: data.size,
  }
}

export function getStatistics() {
  return unwrapResponse(request<AdminStatistics>({ url: '/admin/statistics', method: 'get' }))
}

export function listReports(params: { status?: string; page?: number; size?: number }) {
  return request<PaginationData<AdminReportItem[]>>({
    url: '/admin/reports',
    method: 'get',
    params: getPageParams(params),
  }).then(unwrapPageData)
}

export function handleReport(id: string, payload: ReportHandlePayload) {
  return unwrapResponse(
    request<null>({
      url: `/admin/reports/${id}/handle`,
      method: 'post',
      data: payload,
    }),
  )
}

export function listCorrections(params: { status?: string; page?: number; size?: number }) {
  return request<PaginationData<AdminCorrectionItem[]>>({
    url: '/admin/corrections',
    method: 'get',
    params: getPageParams(params),
  }).then(unwrapPageData)
}

export function handleCorrection(id: string, payload: CorrectionHandlePayload) {
  return unwrapResponse(
    request<null>({
      url: `/admin/corrections/${id}/handle`,
      method: 'post',
      data: payload,
    }),
  )
}

export function listFeedbacks(params: { status?: string; page?: number; size?: number }) {
  return request<PaginationData<AdminFeedbackItem[]>>({
    url: '/admin/feedbacks',
    method: 'get',
    params: getPageParams(params),
  }).then(unwrapPageData)
}

export function replyFeedback(id: string, payload: FeedbackReplyPayload) {
  return unwrapResponse(
    request<null>({
      url: `/admin/feedbacks/${id}/reply`,
      method: 'post',
      data: payload,
    }),
  )
}

export function listSupplementRequests(params: {
  status?: string
  request_type?: string
  keyword?: string
  page?: number
  size?: number
}) {
  return request<PaginationData<SupplementRequestItem[]>>({
    url: '/admin/supplement-requests',
    method: 'get',
    params: getPageParams(params),
  }).then(unwrapPageData)
}

export function getSupplementRequest(id: string) {
  return unwrapResponse(
    request<SupplementRequestItem>({
      url: `/admin/supplement-requests/${id}`,
      method: 'get',
    }),
  )
}

export function approveSupplementRequest(id: string, reviewNote?: string) {
  return unwrapResponse(
    request<SupplementRequestItem>({
      url: `/admin/supplement-requests/${id}/approve`,
      method: 'post',
      data: reviewNote ? { review_note: reviewNote } : {},
    }),
  )
}

export function rejectSupplementRequest(id: string, reviewNote: string) {
  return unwrapResponse(
    request<SupplementRequestItem>({
      url: `/admin/supplement-requests/${id}/reject`,
      method: 'post',
      data: { review_note: reviewNote },
    }),
  )
}

export function listAnnouncements(params: { page?: number; size?: number }) {
  return request<PaginationData<AdminAnnouncementItem[]>>({
    url: '/admin/announcements',
    method: 'get',
    params: getPageParams(params),
  }).then(unwrapPageData)
}

/*
 * create / update 的返回体与列表接口是同一个 DTO（后端在事务提交后统一回读），
 * 所以可以安全地直接用来做乐观更新，不必整表重载。
 */
export function createAnnouncement(
  payload: Required<Pick<AnnouncementPayload, 'title' | 'content'>> & AnnouncementPayload,
) {
  return unwrapResponse(
    request<AdminAnnouncementItem>({
      url: '/admin/announcements',
      method: 'post',
      data: payload,
    }),
  )
}

export function updateAnnouncement(id: string, payload: AnnouncementPayload) {
  return unwrapResponse(
    request<AdminAnnouncementItem>({
      url: `/admin/announcements/${id}`,
      method: 'put',
      data: payload,
    }),
  )
}

export function deleteAnnouncement(id: string) {
  return unwrapResponse(
    request<null>({
      url: `/admin/announcements/${id}`,
      method: 'delete',
    }),
  )
}

export function listCourses(params: {
  status?: string
  course_type?: string
  keyword?: string
  page?: number
  size?: number
}) {
  return request<PaginationData<AdminCourseItem[]>>({
    url: '/admin/courses',
    method: 'get',
    params: getPageParams(params),
  }).then(unwrapPageData)
}

export function createCourse(
  payload: Required<Pick<CoursePayload, 'name' | 'course_type'>> & CoursePayload,
) {
  return unwrapResponse(
    request<AdminCourseItem>({
      url: '/admin/courses',
      method: 'post',
      data: payload,
    }),
  )
}

export function updateCourse(id: string, payload: CoursePayload) {
  return unwrapResponse(
    request<AdminCourseItem>({
      url: `/admin/courses/${id}`,
      method: 'put',
      data: payload,
    }),
  )
}

export function deleteCourse(id: string) {
  return unwrapResponse(
    request<null>({
      url: `/admin/courses/${id}`,
      method: 'delete',
    }),
  )
}

export function listCourseRelations(courseId: string) {
  return unwrapResponse(
    request<{ items: AdminCourseRelationItem[] }>({
      url: `/admin/courses/${courseId}/relations`,
      method: 'get',
    }),
  ).then((data) => data.items || [])
}

export function addCourseRelation(courseId: string, teacherId: string) {
  return unwrapResponse(
    request<unknown>({
      url: `/admin/courses/${courseId}/relations`,
      method: 'post',
      data: { teacher_id: teacherId },
    }),
  )
}

export function removeCourseRelation(courseId: string, teacherId: string) {
  return unwrapResponse(
    request<null>({
      url: `/admin/courses/${courseId}/relations/${teacherId}`,
      method: 'delete',
    }),
  )
}

export function listTeachers(params: {
  status?: string
  keyword?: string
  department_id?: number
  page?: number
  size?: number
}) {
  return request<PaginationData<AdminTeacherItem[]>>({
    url: '/admin/teachers',
    method: 'get',
    params: getPageParams(params),
  }).then(unwrapPageData)
}

export function createTeacher(
  payload: Required<Pick<TeacherPayload, 'name' | 'department_id'>> & TeacherPayload,
) {
  return unwrapResponse(
    request<AdminTeacherItem>({
      url: '/admin/teachers',
      method: 'post',
      data: payload,
    }),
  )
}

export function updateTeacher(id: string, payload: TeacherPayload) {
  return unwrapResponse(
    request<AdminTeacherItem>({
      url: `/admin/teachers/${id}`,
      method: 'put',
      data: payload,
    }),
  )
}

export function deleteTeacher(id: string) {
  return unwrapResponse(
    request<null>({
      url: `/admin/teachers/${id}`,
      method: 'delete',
    }),
  )
}

export function listTeacherRelations(teacherId: string) {
  return unwrapResponse(
    request<{ items: AdminTeacherRelationItem[] }>({
      url: `/admin/teachers/${teacherId}/relations`,
      method: 'get',
    }),
  ).then((data) => data.items || [])
}

export function addTeacherRelation(teacherId: string, courseId: string) {
  return unwrapResponse(
    request<unknown>({
      url: `/admin/teachers/${teacherId}/relations`,
      method: 'post',
      data: { course_id: courseId },
    }),
  )
}

export function removeTeacherRelation(teacherId: string, courseId: string) {
  return unwrapResponse(
    request<null>({
      url: `/admin/teachers/${teacherId}/relations/${courseId}`,
      method: 'delete',
    }),
  )
}

export function listResources(params: {
  status?: string
  keyword?: string
  resource_type?: string
  course_id?: string
  page?: number
  size?: number
}) {
  return request<PaginationData<AdminResourceItem[]>>({
    url: '/admin/resources',
    method: 'get',
    params: getPageParams(params),
  }).then(unwrapPageData)
}

export function deleteResource(id: string, reason: string) {
  return unwrapResponse(
    request<null>({
      url: `/admin/resources/${id}/delete`,
      method: 'post',
      data: { reason } satisfies ResourceDeletePayload,
    }),
  )
}

export function listUsers(params: {
  status?: string
  role?: string
  keyword?: string
  page?: number
  size?: number
}) {
  return request<PaginationData<AdminUserItem[]>>({
    url: '/admin/users',
    method: 'get',
    params: getPageParams(params),
  }).then(unwrapPageData)
}

export function createAdminUser(payload: AdminUserCreatePayload) {
  return unwrapResponse(
    request<AdminUserItem>({
      url: '/admin/users',
      method: 'post',
      data: payload,
    }),
  )
}

export function updateAdminUser(id: string, payload: AdminUserUpdatePayload) {
  return unwrapResponse(
    request<AdminUserItem>({
      url: `/admin/users/${id}`,
      method: 'put',
      data: payload,
    }),
  )
}

export function listUserViolations(id: string, params?: { page?: number; size?: number }) {
  return request<PaginationData<AdminUserViolationItem[]>>({
    url: `/admin/users/${id}/violations`,
    method: 'get',
    params: getPageParams(params),
  }).then(unwrapPageData)
}

export function banUser(id: string, reason: string) {
  return unwrapResponse(
    request<null>({
      url: `/admin/users/${id}/ban`,
      method: 'post',
      data: { reason },
    }),
  )
}

export function unbanUser(id: string) {
  return unwrapResponse(
    request<null>({
      url: `/admin/users/${id}/unban`,
      method: 'post',
    }),
  )
}

export function adjustUserPoints(id: string, payload: UserAdjustPointsPayload) {
  return unwrapResponse(
    request<{ current_points: number }>({
      url: `/admin/users/${id}/points`,
      method: 'post',
      data: payload,
    }),
  )
}

export function sendUserNotification(id: string, payload: UserNotificationPayload) {
  return unwrapResponse(
    request<null>({
      url: `/admin/users/${id}/notifications`,
      method: 'post',
      data: payload,
    }),
  )
}

export function listAuditLogs(params: {
  action?: string
  operator_id?: string
  target_type?: string
  page?: number
  size?: number
}) {
  return request<PaginationData<AdminAuditLogItem[]>>({
    url: '/admin/audit-logs',
    method: 'get',
    params: getPageParams(params),
  }).then(unwrapPageData)
}

export function listMailProviders() {
  return unwrapResponse(
    request<MailProviderListResult>({
      url: '/admin/mail-providers',
      method: 'get',
    }),
  )
}

export function createMailProvider(payload: MailProviderPayload) {
  return unwrapResponse(
    request<MailProviderItem>({
      url: '/admin/mail-providers',
      method: 'post',
      data: payload,
    }),
  )
}

export function updateMailProvider(id: string, payload: MailProviderPayload) {
  return unwrapResponse(
    request({
      url: `/admin/mail-providers/${id}`,
      method: 'put',
      data: payload,
    }),
  )
}

export function deleteMailProvider(id: string) {
  return unwrapResponse(
    request({
      url: `/admin/mail-providers/${id}`,
      method: 'delete',
    }),
  )
}

export function testMailProvider(id: string, to: string) {
  return unwrapResponse(
    request({
      url: `/admin/mail-providers/${id}/test`,
      method: 'post',
      data: { to },
    }),
  )
}

// ---------- Wiki 文档管理 ----------
// 说明：本段由 Claude 依据 views/content/wiki 的调用点、types/admin.ts 的类型
// 与后端 router/admin.go 的路由重建，原始实现在一次误操作中丢失，请 review。

export function listWikiSections() {
  return request<{ items: AdminWikiSectionMeta[] }>({
    url: '/admin/wiki/sections',
    method: 'get',
  }).then((payload) => unwrapPayload(payload).items)
}

export function listWikiCategories(params?: { section?: WikiSection }) {
  return request<{ items: AdminWikiCategoryItem[] }>({
    url: '/admin/wiki/categories',
    method: 'get',
    params: getPageParams(params),
  }).then((payload) => unwrapPayload(payload).items)
}

export function createWikiCategory(payload: WikiCategoryPayload) {
  return unwrapResponse(
    request<AdminWikiCategoryItem>({
      url: '/admin/wiki/categories',
      method: 'post',
      data: payload,
    }),
  )
}

export function updateWikiCategory(id: string, payload: WikiCategoryPayload) {
  return unwrapResponse(
    request<AdminWikiCategoryItem>({
      url: `/admin/wiki/categories/${id}`,
      method: 'put',
      data: payload,
    }),
  )
}

export function deleteWikiCategory(id: string) {
  return unwrapResponse(request({ url: `/admin/wiki/categories/${id}`, method: 'delete' }))
}

export function reorderWikiCategories(ids: string[]) {
  return unwrapResponse(
    request({ url: '/admin/wiki/categories/reorder', method: 'post', data: { ids } }),
  )
}

export function listWikiDocs(params?: {
  section?: WikiSection
  category_id?: string
  page?: number
  size?: number
}) {
  return request<PaginationData<AdminWikiDocMeta[]>>({
    url: '/admin/wiki/docs',
    method: 'get',
    params: getPageParams(params),
  }).then(unwrapPageData)
}

export function getWikiDoc(id: string) {
  return unwrapResponse(
    request<AdminWikiDocDetail>({ url: `/admin/wiki/docs/${id}`, method: 'get' }),
  )
}

export function createWikiDoc(payload: WikiDocCreatePayload) {
  return unwrapResponse(
    request<AdminWikiDocDetail>({ url: '/admin/wiki/docs', method: 'post', data: payload }),
  )
}

export function updateWikiDoc(id: string, payload: WikiDocUpdatePayload) {
  return unwrapResponse(
    request<AdminWikiDocDetail>({ url: `/admin/wiki/docs/${id}`, method: 'put', data: payload }),
  )
}

export function publishWikiDoc(id: string) {
  return unwrapResponse(request({ url: `/admin/wiki/docs/${id}/publish`, method: 'post' }))
}

export function unpublishWikiDoc(id: string) {
  return unwrapResponse(request({ url: `/admin/wiki/docs/${id}/unpublish`, method: 'post' }))
}

export function reorderWikiDocs(ids: string[]) {
  return unwrapResponse(
    request({ url: '/admin/wiki/docs/reorder', method: 'post', data: { ids } }),
  )
}

export function deleteWikiDoc(id: string) {
  return unwrapResponse(request({ url: `/admin/wiki/docs/${id}`, method: 'delete' }))
}

export function uploadWikiImage(file: File) {
  const formData = new FormData()
  formData.append('file', file)
  // 不要手写 Content-Type: multipart/form-data——缺少 boundary 时 Gin 解析不到 file。
  // 交给浏览器/axios 根据 FormData 自动带 boundary。
  return unwrapResponse(
    request<WikiImageUploadResult>({
      url: '/admin/wiki/images',
      method: 'post',
      data: formData,
    }),
  )
}
