# Project Atlas — Elexvx Docs

基于 **Next.js 16 + Fumadocs 16** 构建的双语静态开发者文档站。统一预览地址为 `http://127.0.0.1:4173/`：根地址 `/`（及 `/en/`）展示带逐字母代码解码悬停动效与交互团子角色的 Elexvx 首页，`/docs`（及 `/en/docs`）自动跳转至默认开放文档集合 `/humite/`。全站始终只从根目录启动单一预览服务。

当前开放模块为 **Humite（书林）** 自托管数字藏书阁完整双语文档（中文与英文各 **24 篇** Humite 专题文档，共 **48 份** Markdown 原文导出与 **52 条** 预渲染路由，覆盖零基础图文用户手册、三维明式书楼「观文藏阁」、文章剪藏与加密书库、15 面板后台管理、Docker / NAS 部署备份、UML 架构与状态机、全栈双语国际化、71 表数据字典与 43 条前端路由矩阵、204 条 HTTP 接口与 62 项 RBAC 权限、QA 验收与 Clean Code 审计）。

## Development

Requires Node.js 22+ (24 LTS recommended) and pnpm.

```sh
pnpm install
pnpm dev        # 启动 Next.js 本地开发服务 (http://127.0.0.1:4173/)
pnpm typecheck  # 运行 TypeScript 严格类型检查
pnpm arch:check # 运行单向分层、零循环依赖与流安全架构门禁
pnpm build      # 编译 Fumadocs MDX 并静态导出至 dist/
pnpm preview    # 使用本地静态服务器预览 dist/ (http://127.0.0.1:4173/)
pnpm check      # 校验全站 HTML、SEO 元数据、内部锚点链接、图片、搜索索引与 Sitemap
pnpm test:e2e   # 运行全套真浏览器 E2E 回归测试
```

## Sources

| Module | Repository | Source revision |
| --- | --- | --- |
| Humite | `johntao2004/Humite` | `v1.0.0` (`9baa438` + `V9`–`V11` full-stack i18n, system updates & login 2FA; see `content/humite/zh/release-verification.md`) |
