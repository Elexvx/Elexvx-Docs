# Project Atlas — Elexvx Docs

基于 **Next.js 16 + Fumadocs 16** 构建的双语静态开发者与产品文档站。统一预览地址为 `http://127.0.0.1:4173/`：根地址 `/`（及 `/en/`）展示带逐字母代码解码悬停动效与交互团子角色的 Elexvx 首页，`/docs`（及 `/en/docs`）自动跳转至默认开放文档集合 `/humite/`。全站始终只从根目录启动单一预览服务。

当前开放模块为 **Humite（书林）** 自托管数字藏书阁完整双语文档（中文与英文各 **21 篇** Humite 专题文档，共 **42 份** Markdown 原文导出与 **46 条** 预渲染路由，配套 **39 张** 基于真实沙盒运行实例采集的实机界面与 WebGL 三维场景截图，完整覆盖 10 种电子书与漫画格式编目、三引擎纸感阅读工作台、三维明式书楼「观文藏阁」、文章剪藏与端到端加密书库、7 大分组 17 面板后台治理、Docker / NAS / 飞牛 fnOS `.fpk` 部署、10 张 UML 架构与状态机图、74 张业务/框架表与 39 条前端路由、221 条 OpenAPI 接口与 64 项 RBAC 权限与 QA 验收清单）。

## Development

Requires Node.js 22+ (24+ recommended) and pnpm.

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
| Humite | `elexvx/Humite` | `v1.0.0` (`015539f`, Flyway `V1`–`V15`, 74 application/framework tables, 42 controllers / 221 OpenAPI endpoints, 64 RBAC permissions) |
