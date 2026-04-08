import request, { unwrapResponse } from '@/utils/request'
import { sha256Hex } from '@/utils/crypto'

import type { AuthSession, AuthUserProfile } from '@/types/admin'

export async function signIn(data: { email: string; password: string }) {
  const password = await sha256Hex(data.password)
  return unwrapResponse(
    request<AuthSession>({
      url: '/auth/email/login',
      method: 'post',
      data: {
        email: data.email,
        password,
      },
    }),
  )
}

export function refreshAccessToken(refreshToken: string) {
  return unwrapResponse(
    request<{ access_token: string; refresh_token: string; expires_in?: string }>({
      url: '/auth/refresh',
      method: 'post',
      data: {
        refresh_token: refreshToken,
      },
    }),
  )
}

export function signOut() {
  return unwrapResponse(
    request<null>({
      url: '/auth/logout',
      method: 'post',
    }),
  )
}

export function getCurrentUser() {
  return unwrapResponse(
    request<AuthUserProfile & Record<string, unknown>>({
      url: '/me',
      method: 'get',
    }),
  )
}

export function getDepartments() {
  return unwrapResponse(
    request<Array<{ id: number; name: string }>>({
      url: '/departments/',
      method: 'get',
    }),
  )
}
