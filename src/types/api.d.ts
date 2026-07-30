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
  /**
   * 服务端实际采用的分页参数。后端会把越界的 size 归一化（上限 50），
   * 不读这两个字段就会按客户端请求的 size 配合 total 算出错误的总页数。
   */
  page?: number
  size?: number
}

declare type PaginationRequestBody<T = unknown> = {
  page: number
  pageSize: number
  query: T & Record<string, unknown>
}
