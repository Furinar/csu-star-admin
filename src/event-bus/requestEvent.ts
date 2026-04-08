import { useEventBus } from '@vueuse/core'

import { useDiscreteApi } from '@/composables'

import type { AxiosError } from 'axios'

export type RequestEventPayload =
  | { type: 'request' }
  | { type: 'requestError'; error: AxiosError<unknown, unknown> }
  | { type: 'response'; data: ResponseBody<unknown> }
  | { type: 'responseError'; error: AxiosError<ResponseBody<unknown>, unknown>; code?: number }

export const requestEventBus = useEventBus<RequestEventPayload>('request')

export function useRequestEventBus() {
  const { message: messageApi } = useDiscreteApi()

  requestEventBus.on((event) => {
    switch (event.type) {
      case 'request':
        break

      case 'requestError':
        messageApi.error(`requestError: ${event.error.message}`)
        break

      case 'response':
        if (event.data.code === 201) {
          messageApi.success(event.data.msg || event.data.message || '操作成功')
        }

        break

      case 'responseError':
        messageApi.error(`${event.error.response?.data?.msg || event.error.response?.data?.message || event.error.message}`)
        break

      default:
        break
    }
  })
}
