declare interface ResponseBody<T = unknown> {
  code: number
  msg?: string
  message?: string
  data: T
}

declare interface PaginationData<T = unknown> {
  items?: T
  list?: T
  total: number
}

declare type PaginationRequestBody<T = unknown> = {
  page: number
  pageSize: number
  query: T & Record<string, unknown>
}
