---
status: "accepted"
date: 2026-12-14
decision-makers: ["Elexvx Engineering Team"]
consulted: ["Humite Documentation & Frontend Maintainers"]
informed: ["All Project Atlas Contributors"]
---

# ADR-0001: 采用 Next.js 16 静态导出与 Fumadocs 16 构建无后端攻击面的双语开发者文档门户

## Context and Problem Statement (背景与核心问题)

`project-atlas-docs` 承载 Elexvx 旗下自托管数字藏书阁 **Humite（书林）** 的中英双语用户手册与研发工程规范（中英文各 24 篇 Humite 专题，共 48 篇 MDX/MD 文档、10 张高密度 UML SVG 架构图与 OpenAPI 3.1 契约）。早期基于 Rspress 的工程在自定义交互式品牌首页（逐字母代码解码 `SignalHeroTitle` 与薄荷团子 `ElexvxMark`）、Fumadocs 原生 MDX 组件生态（`<Tabs>`、`<Steps>`、`<Callout>`、`<Accordions>`、`<Files>`、`<TypeTable>`、`<ImageZoom>` / `<Lightbox>`）、离线全文检索以及面向 AI/剪贴板的纯净原始 Markdown 导出（`/markdown/{zh,en}/...`）之间存在主题侵入深、构建胶水脚本耦合重的问题，且托管目标环境（`.openai/hosting.json` 静态目录 `dist/`）要求 100% 纯静态文件托管。

## Decision Drivers (量化决策驱动因素与硬约束)

- **零服务端运行时运维与零动态攻击面**：生产托管环境为纯静态目录（`dist/`），不允许依赖线上 Node.js SSR 进程或外部搜索 SaaS（如 Algolia）。
- **双语路由与 SEO 完备性**：52 条预渲染路由（含 `/` 与 `/en/` 独立动画首页、`/docs` 与 `/en/docs` 重定向页、48 篇双语文档页）必须 100% 具备精确 `<link rel="canonical">`、`hreflang="zh-CN" / "en"`、JSON-LD 结构化数据及 `50` 条 URL 的 `sitemap.xml`。
- **离线搜索与原文复制双轨导出**：支持浏览器端零外部依赖离线中英双语全文检索（`/api/search`，基于 Fumadocs 16 官方 `useStaticSearch` 与 `StaticSearchDialog`）与一键复制去 Frontmatter 的原始 Markdown（`48` 份 `dist/markdown/{zh,en}/**/*.md`）。
- **严格回归验证门禁**：所有架构演进必须 100% 通过 `pnpm check` 静态产物审计与 `tests/e2e/run.mjs` 五层共 **64 项真实浏览器 E2E 测试**（含 `320px / 390px` 零横向溢出、`prefers-reduced-motion` 降级与 `localStorage` `SecurityError` 容错）。

## Considered Options (评估过的真实备选方案)

- **方案 A（采纳）**：**Next.js 16 (`output: 'export'`) + Fumadocs 16 官方 Preset / Slots / StaticSearchDialog 架构 + 单一契约源 (`site-contract.mjs`)**
- **方案 B**：继续维护 Rspress 并在 `theme/` 下魔改私有 Vendor Bundle 与自定义后处理 SEO 脚本
- **方案 C**：Next.js 16 动态 SSR 部署（Node 容器运行时渲染 + 服务端实时搜索 API）

## Decision Outcome (最终决策结论)

采纳 **方案 A（Next.js 16 静态导出 + Fumadocs 16 官方规范 + 单一契约源架构）**。通过 Next.js App Router 的 `output: 'export'` 与 `force-static` Route Handlers 在构建期一次性将全部 HTML、Fumadocs 离线搜索索引（`dist/api/search`）和 48 份纯净 Markdown 原文静态化输出至 `dist/`；样式层统一接入官方 `fumadocs-ui/css/preset.css`（含 `@fumadocs/tailwind/typography`）并通过 CSS Cascade Layers（`@layer base` / `@layer components` / `@layer utilities`）与 `:not(:where([class~="not-prose"], [class~="not-prose"] *))` 隔离文档正文与交互组件；布局与页面全面采用 Fumadocs 16 官方 `slots`（`slots.header`、`slots.languageSelect`、`slots.footer`）与 `useStaticSearch` 搜索对话框，并将跨构建脚本与运行时共享的路由/模块/语言规则收敛至零依赖的 `src/lib/site-contract.mjs`。

### Consequences (正负面架构后果与权衡)

- **正面收益（Good）**：
  - **STRIDE 攻击面最小化**：线上无动态服务端计算、无数据库连接、无会话状态，从根源消除服务端注入与 SSRF 风险；静态预览与截图脚本统一强制 `path.resolve + path.sep` 边界校验与 `stream/promises` `pipeline` 背压清理。
  - **单向分层清晰**：严格维持 `src/lib -> src/components/ui -> src/components -> src/app` 单向无环依赖（DAG），基础 UI 原语零业务 Context 耦合。
  - **双打包器兼容**：`next.config.mjs` 内置 `NormalModuleReplacementPlugin` 将 `fumadocs-mdx:collections/*` 映射至 `.source/*`，同时兼容默认 Turbopack 与 `--webpack` 构建。
- **负面代价与已知风险（Bad / Trade-offs）**：
  - 静态导出模式下无法使用服务端动态 HTTP `301/308` 响应头处理 `/docs` -> `/humite/` 跳转，需通过预渲染 `<meta http-equiv="refresh">` + 客户端 `router.replace` 双重兜底（已在 `sitemap.xml` 中显式排除 `/docs` 并设置 `noindex`）。
  - 全量双语离线搜索索引随静态文件下发，当前 50 篇文档体积轻量；当未来单站文档增长超过 `1,500+` 篇时，静态索引 JSON 体积可能超过 `5 MB`。
- **未来演进重评触发阈值（Re-evaluation Triggers）**：
  - 当开放模块扩展至 5 个以上且全站文档总数超过 `1,000` 篇、导致 `dist/api/search` Gzip 体积超过 `1.5 MB` 时，启动新 ADR 评估按模块分片加载离线索引（Pagefind / Orama 分块索引）。

### Confirmation (架构合规验证手段 / Fitness Functions)

- **编译期类型门禁**：`pnpm typecheck`（`tsc --noEmit` 严格模式零错误）。
- **静态架构适应度门禁**：`pnpm arch:check`（`scripts/check-architecture.mjs` 自动扫描 AST 导入边，阻断任何循环依赖、`components/ui` 向上反向导入及裸 `.pipe(res)` 流泄漏）。
- **产物与 SEO 契约门禁**：`pnpm check`（`scripts/check-output.mjs` 校验全部 54 路由 HTML、唯一 `<h1>`、Canonical、`hreflang`、内部锚点 `#fragment`、图片资源与 50 份原始 Markdown）。
- **真实浏览器行为门禁**：`pnpm test:e2e`（`tests/e2e/run.mjs` 执行 Tier 1–5 共 64 项端到端测试）。

## Pros and Cons of the Options (各备选方案深度对比)

### 方案 A：Next.js 16 Static Export + Fumadocs 16

- **优势**：原生拥抱 React 19 Server Components 构建期零客户端多余 JS、Shiki 高亮与无障碍 Radix 原语完善、纯静态产物可直接托管于任意 CDN。
- **劣势**：构建期需先执行 `fumadocs-mdx` 生成 `.source/` 类型再执行 `next build`（已由 `scripts/build-export.mjs` 封装为单步 `pnpm build`）。

### 方案 B：继续魔改 Rspress 自定义主题

- **优势**：内置基础文档脚手架开箱即用。
- **否决核心理由**：为复刻高定制动画首页与双语 SEO 规范，被迫在 `theme/landing/vendor/` 维护预编译黑盒产物并用后处理脚本正则修补 HTML，升级脆弱且违背 Clean Code 可维护性要求。

### 方案 C：Next.js 16 动态 Node SSR 容器化托管

- **优势**：支持服务端动态重定向与按需实时检索。
- **否决核心理由**：违背 `.openai/hosting.json` 纯静态托管契约，为纯公开静态文档引入不必要的容器运维成本与线上可用性单点风险（`[AP-12]` 过度基建）。
