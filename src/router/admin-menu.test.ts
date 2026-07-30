import { describe, expect, it } from 'vitest'

import { buildMenuByRole } from './admin-menu'

import type { MenuMixedOptions } from './interface'

/**
 * 路由是「字符串查表」而非静态 import：admin-menu.ts 里的 component 写错路径
 * 不会有编译错误，只会在用户点开菜单时得到一个没有组件的空白路由。
 * 这个测试用与 router/helper.ts 相同的 glob 来核对每个路径都真实存在。
 */
const modules = import.meta.glob('@/views/**/*.vue')

function collectComponents(items: MenuMixedOptions[]): string[] {
  return items.flatMap((item) => {
    const record = item as { children?: MenuMixedOptions[]; component?: unknown }
    const own = typeof record.component === 'string' ? [record.component] : []
    return [...own, ...(record.children ? collectComponents(record.children) : [])]
  })
}

describe('管理端菜单路由', () => {
  it('glob 能真实反映文件存在与否（否则下面的断言是空转）', () => {
    expect(modules).toHaveProperty('/src/views/dashboard/index.vue')
    // 已随模板脚手架一起删除，必须确实查不到
    expect(modules).not.toHaveProperty('/src/views/about/index.vue')
    expect(modules).not.toHaveProperty('/src/views/data-show/data-table/index.vue')
  })

  for (const role of ['admin', 'auditor'] as const) {
    it(`${role} 角色的每个菜单项都能解析到真实的视图文件`, () => {
      const components = collectComponents(buildMenuByRole(role))
      expect(components.length).toBeGreaterThan(0)

      for (const component of components) {
        const path = `/src/views/${component.replace(/^\/|\.vue$/g, '')}.vue`
        expect(modules, `菜单指向了不存在的视图：${component}`).toHaveProperty(path)
      }
    })
  }
})
