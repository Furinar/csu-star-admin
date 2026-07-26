import type { CurrentUser } from '@/types/admin'
import type { MenuMixedOptions } from './interface'

export function buildMenuByRole(role: CurrentUser['role']): MenuMixedOptions[] {
  const moderation: MenuMixedOptions = {
    path: 'moderation',
    name: 'moderation',
    label: '审核工作台',
    icon: 'ph:gavel',
    redirect: '/moderation/reports',
    children: [
      {
        path: 'reports',
        name: 'moderationReports',
        label: '举报处理',
        icon: 'ph:warning-circle',
        component: 'moderation/reports/index',
        meta: { title: '举报处理', showTab: true, componentName: 'ModerationReports' },
      },
      {
        path: 'corrections',
        name: 'moderationCorrections',
        label: '纠错处理',
        icon: 'ph:pencil-line',
        component: 'moderation/corrections/index',
        meta: { title: '纠错处理', showTab: true, componentName: 'ModerationCorrections' },
      },
      {
        path: 'feedbacks',
        name: 'moderationFeedbacks',
        label: '反馈回复',
        icon: 'ph:chat-circle-dots',
        component: 'moderation/feedbacks/index',
        meta: { title: '反馈回复', showTab: true, componentName: 'ModerationFeedbacks' },
      },
      {
        path: 'supplements',
        name: 'moderationSupplements',
        label: '补录审核',
        icon: 'ph:stamp',
        component: 'moderation/supplements/index',
        meta: { title: '补录审核', showTab: true, componentName: 'ModerationSupplements' },
      },
    ],
  }

  const contentChildren: MenuMixedOptions[] = [
    {
      path: 'resources',
      name: 'contentResources',
      label: '资源管理',
      icon: 'ph:files',
      component: 'content/resources/index',
      meta: { title: '资源管理', showTab: true, componentName: 'ContentResources' },
    },
  ]


  if (role === 'admin') {
    contentChildren.unshift(
      {
        path: 'announcements',
        name: 'contentAnnouncements',
        label: '公告管理',
        icon: 'ph:notification',
        component: 'content/announcements/index',
        meta: { title: '公告管理', showTab: true, componentName: 'ContentAnnouncements' },
      },
      {
        path: 'courses',
        name: 'contentCourses',
        label: '课程管理',
        icon: 'ph:book-open-text',
        component: 'content/courses/index',
        meta: { title: '课程管理', showTab: true, componentName: 'ContentCourses' },
      },
      {
        path: 'teachers',
        name: 'contentTeachers',
        label: '教师管理',
        icon: 'ph:chalkboard-teacher',
        component: 'content/teachers/index',
        meta: { title: '教师管理', showTab: true, componentName: 'ContentTeachers' },
      },
    )
  } else {
    contentChildren.unshift(
      {
        path: 'announcements',
        name: 'contentAnnouncements',
        label: '公告查看',
        icon: 'ph:notification',
        component: 'content/announcements/index',
        meta: { title: '公告查看', showTab: true, componentName: 'ContentAnnouncements' },
      },
      {
        path: 'courses',
        name: 'contentCourses',
        label: '课程查看',
        icon: 'ph:book-open-text',
        component: 'content/courses/index',
        meta: { title: '课程查看', showTab: true, componentName: 'ContentCourses' },
      },
      {
        path: 'teachers',
        name: 'contentTeachers',
        label: '教师查看',
        icon: 'ph:chalkboard-teacher',
        component: 'content/teachers/index',
        meta: { title: '教师查看', showTab: true, componentName: 'ContentTeachers' },
      },
    )
  }

  contentChildren.push({
    path: 'wiki',
    name: 'contentWiki',
    label: role === 'admin' ? 'Wiki 文档' : 'Wiki 查看',
    icon: 'ph:book-bookmark',
    component: 'content/wiki/index',
    meta: {
      title: role === 'admin' ? 'Wiki 文档' : 'Wiki 查看',
      showTab: true,
      componentName: 'ContentWiki',
    },
  })

  const content: MenuMixedOptions = {
    path: 'content',
    name: 'content',
    label: '内容管理',
    icon: 'ph:folders',
    redirect: '/content/announcements',
    children: contentChildren,
  }

  const menus: MenuMixedOptions[] = [
    {
      path: 'dashboard',
      name: 'dashboard',
      icon: 'ph:squares-four',
      label: '仪表盘',
      component: 'dashboard/index',
      meta: { title: '仪表盘', pinned: true, showTab: true, componentName: 'Dashboard' },
    },
    moderation,
    content,
  ]

  if (role === 'admin') {
    menus.push({
      path: 'system',
      name: 'system',
      label: '系统管理',
      icon: 'ph:gear-six',
      redirect: '/system/users',
      children: [
        {
          path: 'users',
          name: 'systemUsers',
          label: '用户管理',
          icon: 'ph:users-three',
          component: 'system/users/index',
          meta: { title: '用户管理', showTab: true, componentName: 'SystemUsers' },
        },
        {
          path: 'mail-providers',
          name: 'systemMailProviders',
          label: '邮件通道',
          icon: 'ph:envelope-simple',
          component: 'system/mail-providers/index',
          meta: { title: '邮件通道', showTab: true, componentName: 'SystemMailProviders' },
        },
        {
          path: 'audit-logs',
          name: 'systemAuditLogs',
          label: '审计日志',
          icon: 'ph:file-text',
          component: 'system/audit-logs/index',
          meta: { title: '审计日志', showTab: true, componentName: 'SystemAuditLogs' },
        },
      ],
    })
  } else {
    menus.push({
      path: 'system',
      name: 'system',
      label: '系统管理',
      icon: 'ph:gear-six',
      redirect: '/system/audit-logs',
      children: [
        {
          path: 'audit-logs',
          name: 'systemAuditLogs',
          label: '审计日志',
          icon: 'ph:file-text',
          component: 'system/audit-logs/index',
          meta: { title: '审计日志', showTab: true, componentName: 'SystemAuditLogs' },
        },
      ],
    })
  }

  return menus
}
