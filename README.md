# Project Atlas — Elexvx Docs

基于 **Next.js 16 + Fumadocs 16** 构建的 Elexvx 双语静态开发者与产品文档站（纯静态导出至 `dist/`，统一从根目录提供单一预览服务 `http://127.0.0.1:4173/`）。

## 核心特性

- **双语路由与静态导出**：支持中文（`/`）与英文（`/en/`）全站双语切换，共 **48 条** 预渲染静态路由与 **46 条** Sitemap 可索引路由；`/docs`（及 `/en/docs`）自动跳转至默认开放模块 `/humite/`。
- **Elexvx 交互首页**：融合逐字母等宽代码符号解码悬停动效（`SignalHeroTitle`）与可交互薄荷色团子角色（`ElexvxMark`），支持减少动态效果（`prefers-reduced-motion`）与触屏降级。
- **产品更新日志**：提供 `/changelog/` 与 `/en/changelog/` 页面，按产品模块动态拉取 GitHub Releases 并支持多源回退与异常降级。
- **离线检索与纯净 Markdown 导出**：构建时生成双语离线搜索索引（`search-index.json`、`search-index.en.json`），并为全部 **42 篇** 文档提供 `/markdown/{zh,en}/...md` 纯净原文导出与页面一键复制。
- **Humite（书林）完整双语文档**：中文与英文各 **21 篇** 专题文档，配套 **64 个** 静态资源（含 **39 张** 真实沙盒实例实机与 WebGL 三维场景截图、**10 张** UML 架构与状态机图及 OpenAPI 规范），系统覆盖 10 种电子书与漫画格式编目、三引擎纸感阅读工作台、三维明式书楼「观文藏阁」、文章剪藏与端到端加密书库、7 大分组 17 面板后台治理、Docker / NAS / 飞牛 fnOS `.fpk` 部署、74 张业务/框架表、39 条前端路由、221 条 OpenAPI 接口与 64 项 RBAC 权限清单。

## 技术栈

- **框架与文档**：Next.js 16（`output: 'export'`）、React 19、TypeScript 5.9、Fumadocs 16（`fumadocs-core` / `fumadocs-mdx` / `fumadocs-ui`）
- **样式与渲染**：Tailwind CSS v4、Radix UI、Lucide React、Shiki、KaTeX、Mermaid
- **质量保障**：单向架构分层检查（`lib -> ui -> components -> app`）、静态输出完整性校验、基于真实浏览器的 5 层 65 条 E2E 回归测试

## 目录结构

```text
.
├── adr/                    # 架构决策记录（ADR）
├── content/humite/         # Humite 中英文 MDX/Markdown 文档源（zh / en）
├── public/                 # 品牌图标、思源黑体、OG 图、Humite 截图/架构图/OpenAPI 资源
├── scripts/                # 开发、静态导出、架构门禁、输出校验与 Sitemap 脚本
├── src/
│   ├── app/                # Next.js App Router 页面与静态路由导出（中文 / 英文 / 检索 / Markdown）
│   ├── components/         # 顶栏、侧边栏、首页动画、更新日志、搜索弹窗与 UI 组件
│   ├── lib/                # 站点契约、国际化、SEO、内容源、GitHub Releases 客户端与工具函数
│   └── styles/             # 全局样式与组件样式表
├── tests/e2e/              # 5 层 65 条浏览器端到端回归测试（Tier 1–Tier 5）
├── next.config.mjs         # Next.js 静态导出与 MDX 配置
├── source.config.ts        # Fumadocs MDX 内容集合定义
└── site.config.mjs         # 站点域名与版权年份配置
```

## 本地开发与验证

环境要求：**Node.js 22+**（推荐 24+）与 **pnpm**。

```sh
pnpm install      # 安装依赖并生成 .source/ MDX 集合
pnpm dev          # 启动本地开发服务 (http://127.0.0.1:4173/)
pnpm typecheck    # 运行 TypeScript 严格类型检查
pnpm arch:check   # 校验单向分层、零循环依赖与流安全规则
pnpm build        # 编译 Fumadocs MDX 并静态导出至 dist/
pnpm preview      # 本地静态预览 dist/ (http://127.0.0.1:4173/)
pnpm check        # 校验 HTML、SEO 元数据、锚点链接、图片、搜索索引与 Sitemap
pnpm test:e2e     # 运行全部 65 条真浏览器 E2E 回归测试
```

常用测试子集命令：

```sh
node tests/e2e/run.mjs --tier=1,2   # 仅运行结构与边界资产测试
node tests/e2e/run.mjs --dry-run    # 校验测试清单与浏览器环境，不实际执行
```

## 文档数据源

| Module | Repository | Source revision |
| --- | --- | --- |
| Humite | `elexvx/Humite` | `v1.0.0` (`015539f`, Flyway `V1`–`V15`, 74 application/framework tables, 42 controllers / 221 OpenAPI endpoints, 64 RBAC permissions) |
