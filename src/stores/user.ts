import { useStorage } from '@vueuse/core'
import { acceptHMRUpdate, defineStore, storeToRefs } from 'pinia'
import { computed } from 'vue'

import { getCurrentUser, signIn, signOut } from '@/api'
import { refreshAccessToken } from '@/api/auth'
import { buildMenuByRole } from '@/router/admin-menu'
import { resolveMenu, resolveRoute } from '@/router/helper'
import router from '@/router'

import { pinia } from '.'

import type { CurrentUser } from '@/types/admin'

function createEmptyUser(): CurrentUser {
  return {
    avatar: '',
    id: '',
    name: '',
    nickname: '',
    role: 'auditor',
    token: null,
    refreshToken: null,
    menu: [],
  }
}

export const useUserStore = defineStore('userStore', () => {
  const user = useStorage<CurrentUser>('user', createEmptyUser())

  const token = useStorage<string | null>('token', null)
  const refreshToken = useStorage<string | null>('refresh-token', null)
  let restorePromise: Promise<boolean> | null = null

  async function userSignIn(data: Parameters<typeof signIn>[0]) {
    const res = await signIn(data)

    const role = res.user_profile.role
    if (role !== 'admin' && role !== 'auditor') {
      throw new Error('当前账号没有后台访问权限')
    }

    token.value = res.access_token
    refreshToken.value = res.refresh_token
    user.value = {
      id: res.user_profile.id,
      name: res.user_profile.nickname,
      nickname: res.user_profile.nickname,
      avatar: res.user_profile.avatar_url || '',
      role,
      token: res.access_token,
      refreshToken: res.refresh_token,
      menu: buildMenuByRole(role),
    }
  }

  async function hydrateCurrentUser() {
    if (!token.value) return
    const profile = await getCurrentUser()
    if (profile.role !== 'admin' && profile.role !== 'auditor') {
      cleanup({ navigate: false })
      throw new Error('当前账号没有后台访问权限')
    }
    user.value = {
      id: profile.id,
      name: profile.nickname,
      nickname: profile.nickname,
      avatar: profile.avatar_url || '',
      role: profile.role,
      token: token.value,
      refreshToken: refreshToken.value,
      menu: buildMenuByRole(profile.role),
    }
  }

  async function restoreSession() {
    if (token.value) return true
    if (!refreshToken.value) return false
    if (restorePromise) return restorePromise

    restorePromise = refreshAccessToken(refreshToken.value)
      .then((tokenData) => {
        setTokens(tokenData.access_token, tokenData.refresh_token || refreshToken.value || '')
        return true
      })
      .catch(() => {
        cleanup({ navigate: false })
        return false
      })
      .finally(() => {
        restorePromise = null
      })

    return restorePromise
  }

  function setTokens(accessToken: string, nextRefreshToken: string) {
    token.value = accessToken
    refreshToken.value = nextRefreshToken
    user.value = {
      ...user.value,
      token: accessToken,
      refreshToken: nextRefreshToken,
    }
  }

  function cleanup(options?: { redirectPath?: string; navigate?: boolean }) {
    const navigate = options?.navigate ?? true

    if (navigate) {
      router.replace({
        name: 'signIn',
        ...(options?.redirectPath ? { query: { r: options.redirectPath } } : {}),
      })
    }

    token.value = null
    refreshToken.value = null
    user.value = createEmptyUser()

    if (router.hasRoute('layout')) {
      router.removeRoute('layout')
    }
  }

  const userMenu = computed(() => {
    return resolveMenu(user.value.menu)
  })
  const userRoute = computed(() => {
    return resolveRoute(user.value.menu)
  })

  async function userLogout() {
    try {
      await signOut()
    } finally {
      cleanup()
    }
  }

  return {
    user,
    token,
    refreshToken,
    userMenu,
    userRoute,
    userSignIn,
    hydrateCurrentUser,
    restoreSession,
    setTokens,
    userLogout,
    cleanup,
  }
})

export function toRefsUserStore() {
  return {
    ...storeToRefs(useUserStore(pinia)),
  }
}

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useUserStore, import.meta.hot))
}
