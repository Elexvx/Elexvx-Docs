# Project Atlas — Elexvx Docs

统一预览地址为 `http://127.0.0.1:4173/`，根地址 `/` 展示带原版标题动画与交互角色的 Elexvx 首页，`/docs` 自动跳转至默认开放文档集合 `/humite/`。只从根目录启动一个预览服务。

当前开放模块为 **Humite（书林）** 自托管数字藏书阁完整文档（中英双语各 23 篇，覆盖核心功能详解、三维明式书楼「观文藏阁」、文钞与加密秘阁、后台治理、Docker 部署运维、架构与状态机、69 表数据字典与路由矩阵、184 条 HTTP 接口与 60 项 RBAC 权限、功能验收清单）；其他两个项目的文档已移除并暂时隐藏导航入口。

## Development

Requires Node.js 24+ and pnpm.

```sh
pnpm install
pnpm dev
pnpm build
pnpm check
```

## Sources

| Module | Repository | Source revision |
| --- | --- | --- |
| Humite | `johntao2004/Silvae` | `f23284c` (synced with Google Drive SRS & API Spec v2.0; see `docs/humite/release-verification.md`) |
