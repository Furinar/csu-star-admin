<div align="center">

<img width="100%" src="https://capsule-render.vercel.app/api?type=waving&color=42B883&height=80&section=header" />

# 🌟 CSU Star Admin

[![Typing SVG](https://readme-typing-svg.herokuapp.com?font=Fira+Code&pause=1000&color=42B883&center=true&vCenter=true&width=435&lines=Welcome+to+CSU+Star+Admin;基于+Lithe+Admin+开发;轻盈而优雅的后台管理模板)](https://git.io/typing-svg)

**专为灵活拓展和个性化定制而打造，适用于快速搭建和渐进式迭代的后台管理系统**

[![Vue](https://img.shields.io/badge/Vue-3.5-42B883?style=for-the-badge&logo=vue.js)](https://vuejs.org/)
[![Naive UI](https://img.shields.io/badge/Naive_UI-2.44-75B93F?style=for-the-badge&logo=naiveui)](https://www.naiveui.com/)
[![Vite](https://img.shields.io/badge/Vite-8.0-646cff?style=for-the-badge&logo=vite)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.2-4ABAFB?style=for-the-badge&logo=tailwindcss)](https://tailwindcss.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-4377C1?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)

[预览地址(国内)](https://lithe-admin.havenovelgod.com) | [预览地址](https://lithe-admin.vercel.app)

</div>

## 目录

<div align="center">

[![简介](https://img.shields.io/badge/-简介-42B883?style=for-the-badge)](#-简介)&nbsp;
[![致谢](https://img.shields.io/badge/-鸣谢与开源声明-10B981?style=for-the-badge)](#-鸣谢与开源声明)&nbsp;
[![特性](https://img.shields.io/badge/-特性-059669?style=for-the-badge)](#-特性)&nbsp;
[![技术栈](https://img.shields.io/badge/-技术栈-047857?style=for-the-badge)](#-技术栈)&nbsp;
[![快速开始](https://img.shields.io/badge/-快速开始-065F46?style=for-the-badge)](#-快速开始)

</div>

## 📃 简介

**CSU Star Admin** 是一个轻盈而优雅的后台管理模板，基于 **`Vue3`** **`Naive UI`** **`Vite8`** **`TailwindCSS4`** **`TypeScript`** **`Pinia`** 构建。本项目沿用折纸般的页面结构设计，轻量的业务依赖和低耦合代码配置，专为灵活拓展和个性化定制而打造，适用于快速搭建和渐进式迭代的后台管理系统。

## 💖 鸣谢与开源声明

本项目基于优秀的开源项目 [Lithe Admin](https://github.com/tenianon/lithe-admin) (由 [tenianon](https://github.com/tenianon) 开发) 进行改编与二次开发。

我们保留了原作者优秀的设计理念（现代化的 Tailwind Color 配色方案、磨砂质感和纹理效果等），并在此基础上进行了进一步的定制以适应本项目的需求。感谢原作者的无私开源，本项目将继续尊重原作者版权，遵循原项目的开源协议。

## ✨ 特性

| 特性                | 描述                                                                           |
| ------------------- | ------------------------------------------------------------------------------ |
| 🎨 **现代化设计**   | 基于 Tailwind Color 配色方案，采用磨砂质感和纹理效果，提升视觉层次与主题表现力 |
| 🧩 **灵活主题定制** | 支持自定义颜色、主题、组件样式                                                 |
| 🧭 **交互反馈效果** | 韵滑的过渡效果，交互体验更自然流畅                                             |
| 📱 **移动端响应式** | 还不错的响应式支持                                                             |
| 📝 **代码规范**     | 通过 ESLint 规范代码质量，Prettier 格式化代码风格                              |
| 🎯 **TypeScript**   | 完整的 TypeScript 支持，更好的类型提示与开发体验                               |
| ⚡ **Vite 驱动**    | 快速的开发服务器和构建工具                                                     |

## 🛠 技术栈

| 类别          | 技术                                                                                                                  |
| ------------- | --------------------------------------------------------------------------------------------------------------------- |
| **核心框架**  | ![Vue](https://img.shields.io/badge/Vue-42B883?style=flat-square&logo=vue.js&logoColor=white)                         |
| **UI 组件库** | ![Naive UI](https://img.shields.io/badge/Naive_UI-75B93F?style=flat-square&logo=naiveui&logoColor=white)              |
| **构建工具**  | ![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)                         |
| **CSS 框架**  | ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=flat-square&logo=tailwind-css&logoColor=white) |
| **编程语言**  | ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)       |

## 🚀 快速开始

> [!TIP]
> 推荐使用 `pnpm` 作为包管理器。

### 环境要求

- **Node.js**: `^20.19.0` 或 `>=22.12.0`
- **包管理器**: `pnpm`、`npm`、`yarn`、`bun`

### 开发与构建

```bash
# 1. 安装依赖
pnpm install

# 2. 启动本地开发服务器
pnpm run dev

# 3. 检查代码质量与类型（可选）
pnpm run lint:check
pnpm run type-check

# 4. 构建生产版本
pnpm run build

# 5. 预览生产版本
pnpm run preview
```

## 📦 图标

图标库使用 [Iconify](https://iconify.design)，使用方式如下：

```html
<!-- 使用动态图标 -->
<Icon icon="ph:gear" />

<!-- 使用静态图标 -->
<span class="iconify ph--gear"></span>
```

静态图标需要安装 [Iconify JSON](https://iconify.design/docs/usage/css/tailwind/tailwind4) 对应的图标库，当前默认使用 [Phosphor Icons](https://icon-sets.iconify.design/ph/)，对应的配置如下：

```css
/* 在 src/assets/main.css 中配置 */
@plugin '@iconify/tailwind4' {
  prefixes: ph;
  scale: 1.2;
}
```

<img width="100%" src="https://capsule-render.vercel.app/api?type=waving&color=42B883&height=80&section=footer" />

<div align="center">

<sub>Made with ❤️ Based on <b>Lithe Admin</b></sub>

<a href="#-csu-star-admin">
  <img src="https://img.shields.io/badge/Back_to_Top-42B883?style=for-the-badge" alt="Back to Top" />
</a>

</div>
