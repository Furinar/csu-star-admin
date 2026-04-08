import axios, { type AxiosRequestConfig } from 'axios'

import { requestEventBus } from '@/event-bus'
import { refreshAccessToken } from '@/api/auth'
import { pinia } from '@/stores'
import { useUserStore } from '@/stores/user'

const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'https://api.csustar.wiki',
  timeout: 10_000,
})

let isRefreshing = false
let failedQueue: Array<{
  resolve: (token: string) => void
  reject: (error: unknown) => void
}> = []

function processQueue(error: unknown, token: string | null = null) {
  failedQueue.forEach(({ resolve, reject }) => {
    if (token) {
      resolve(token)
    } else {
      reject(error)
    }
  })
  failedQueue = []
}

axiosInstance.interceptors.request.use(
  (config) => {
    const userStore = useUserStore(pinia)
    if (userStore.token) {
      config.headers.Authorization = `Bearer ${userStore.token}`
    }
    requestEventBus.emit({ type: 'request' })
    return config
  },
  (error) => {
    requestEventBus.emit({ type: 'requestError', error })
    return Promise.reject(error)
  },
)

axiosInstance.interceptors.response.use(
  (response) => {
    requestEventBus.emit({ type: 'response', data: response.data })
    return response
  },
  async (error) => {
    const code = error.response?.data?.code
    const originalRequest = error.config as AxiosRequestConfig & { _retry?: boolean }
    const userStore = useUserStore(pinia)

    if (error.response?.status !== 401 || originalRequest._retry) {
      requestEventBus.emit({ type: 'responseError', error, code })
      return Promise.reject(error)
    }

    if (typeof originalRequest.url === 'string' && originalRequest.url.includes('/auth/refresh')) {
      userStore.cleanup()
      requestEventBus.emit({ type: 'responseError', error, code })
      return Promise.reject(error)
    }

    if (!userStore.refreshToken) {
      userStore.cleanup()
      requestEventBus.emit({ type: 'responseError', error, code })
      return Promise.reject(error)
    }

    if (isRefreshing) {
      return new Promise<string>((resolve, reject) => {
        failedQueue.push({ resolve, reject })
      })
        .then((token) => {
          originalRequest.headers = originalRequest.headers || {}
          originalRequest.headers.Authorization = `Bearer ${token}`
          return axiosInstance(originalRequest)
        })
        .catch((err) => Promise.reject(err))
    }

    originalRequest._retry = true
    isRefreshing = true

    try {
      const tokenData = await refreshAccessToken(userStore.refreshToken)
      userStore.setTokens(tokenData.access_token, tokenData.refresh_token || userStore.refreshToken)
      processQueue(null, tokenData.access_token)
      originalRequest.headers = originalRequest.headers || {}
      originalRequest.headers.Authorization = `Bearer ${tokenData.access_token}`
      return axiosInstance(originalRequest)
    } catch (refreshError) {
      processQueue(refreshError, null)
      userStore.cleanup()
      requestEventBus.emit({ type: 'responseError', error, code })
      return Promise.reject(refreshError)
    } finally {
      isRefreshing = false
    }
  },
)

export async function request<T = unknown>(config: AxiosRequestConfig) {
  const response = await axiosInstance.request<ResponseBody<T>>(config)
  return response.data
}

export async function unwrapResponse<T>(requestPromise: Promise<ResponseBody<T>>) {
  const payload = await requestPromise
  return unwrapPayload(payload)
}

export function unwrapPayload<T>(payload: ResponseBody<T>) {
  if (payload.code !== 0 && payload.code !== 200) {
    throw new Error(payload.msg || payload.message || '请求失败')
  }
  return payload.data
}

export default request
