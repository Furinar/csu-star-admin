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
    request({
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
    request({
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
