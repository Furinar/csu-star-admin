import { isEmpty } from 'es-toolkit/compat'

import { routerEventBus } from '@/event-bus'
import { useUserStore } from '@/stores'

import type { Router } from 'vue-router'

const Layout = () => import('@/layout/index.vue')

export function setupRouterGuard(router: Router) {
  const userStore = useUserStore()

  const { cleanup, hydrateCurrentUser, restoreSession } = userStore

  const redirectToSignIn = (targetPath?: string) => ({
    name: 'signIn' as const,
    ...(targetPath ? { query: { r: targetPath } } : {}),
  })

  router.beforeEach(async (to, from) => {
    routerEventBus.emit({ type: 'beforeEach' })

    if (to.name === 'signIn') {
      if (!userStore.token && userStore.refreshToken) {
        const restored = await restoreSession()
        if (restored) {
          return from.fullPath && from.fullPath !== '/sign-in' ? from.fullPath : '/dashboard'
        }
      }

      if (!userStore.token) {
        return
      }
      return from.fullPath && from.fullPath !== '/sign-in' ? from.fullPath : '/dashboard'
    }

    if (!userStore.token) {
      if (userStore.refreshToken) {
        const restored = await restoreSession()
        if (restored) {
          return to.fullPath
        }
      }

      return redirectToSignIn(to.fullPath)
    }

    if (userStore.token && !router.hasRoute('layout')) {
      try {
        if (isEmpty(userStore.user.menu)) {
          await hydrateCurrentUser()
        }

        if (isEmpty(userStore.userRoute)) {
          cleanup({ navigate: false })
          return redirectToSignIn()
        }

        router.addRoute({
          path: '/',
          name: 'layout',
          component: Layout,
          // if you need to have a redirect when accessing / routing
          redirect: '/dashboard',
          children: userStore.userRoute,
        })

        return to.fullPath
      } catch (error) {
        console.error('Error resolving user menu or adding route:', error)
        cleanup({ navigate: false })
        return redirectToSignIn(to.fullPath)
      }
    }
  })

  router.beforeResolve(() => {})

  router.afterEach(() => {
    routerEventBus.emit({ type: 'afterEach' })
  })
}
