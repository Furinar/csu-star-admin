import { useMessage } from 'naive-ui'
import { reactive, ref, type Ref } from 'vue'

import { resolveErrorMessage } from '@/utils/admin'

export interface AdminPageResult<T> {
  items: T[]
  total: number
  /** 服务端归一化后的真实分页参数，可能与请求值不同。 */
  page?: number
  size?: number
}

export interface UseAdminTableOptions {
  /** 初始页大小，默认与后端一致的 10。 */
  size?: number
  /** 是否在 setup 时立即拉一次数据。 */
  immediate?: boolean
}

/**
 * 后台列表页的统一状态机。
 *
 * 存在的首要理由不是省代码，而是修一个结构性 bug：
 * 15 张表各自复制了一份 pagination 字面量，其中只有教师页在点「查询」时重置了页码。
 * 其余页面在第 3 页改筛选条件，会去请求新条件下的第 3 页——通常是空的，
 * 管理员会以为「查不到数据」。这里把 search() 强制重置到第 1 页，从结构上杜绝。
 */
export function useAdminTable<T, F extends Record<string, unknown>>(
  fetcher: (params: F & { page: number; size: number }) => Promise<AdminPageResult<T>>,
  initialFilters: F,
  options: UseAdminTableOptions = {},
) {
  const message = useMessage()
  const loading = ref(false)
  const rows = ref<T[]>([]) as Ref<T[]>
  const total = ref(0)
  const filters = reactive({ ...initialFilters, page: 1, size: options.size ?? 10 })

  async function load() {
    loading.value = true
    try {
      const data = await fetcher(filters as unknown as F & { page: number; size: number })
      rows.value = data.items
      total.value = data.total
      // 用服务端回显校正，避免分页器按一个没被采纳的页大小去算总页数
      if (data.page && data.page !== filters.page) filters.page = data.page
      if (data.size && data.size !== filters.size) filters.size = data.size
    } catch (error) {
      message.error(resolveErrorMessage(error))
    } finally {
      loading.value = false
    }
  }

  /** 绑定到「查询」按钮。永远回到第 1 页——这是本 composable 的核心修复。 */
  async function search() {
    filters.page = 1
    await load()
  }

  /** 变更操作（删除/封禁等）之后的刷新，保持当前页不动。 */
  const refresh = load

  const pagination = reactive({
    get page() {
      return filters.page
    },
    get pageSize() {
      return filters.size
    },
    get itemCount() {
      return total.value
    },
    showSizePicker: true,
    // 上限 50：后端 fillPagination 会把更大的 size 截断到 50
    pageSizes: [10, 20, 50],
    onUpdatePage: (page: number) => {
      filters.page = page
      void load()
    },
    onUpdatePageSize: (size: number) => {
      filters.size = size
      filters.page = 1
      void load()
    },
  })

  if (options.immediate !== false) {
    void load()
  }

  return { filters, load, loading, pagination, refresh, rows, search, total }
}
