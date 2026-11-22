---
title: 关于与维护
description: 了解 Elexvx 文档站当前开放的 Humite 文档模块、源码基线、检索方式与日常维护规范。
---

# 关于与维护

Elexvx 文档站承载真实自托管软件工程的完整使用、架构、接口与部署文档。当前站点开放 **Humite（书林）** 数字藏书阁完整参考文档；其他项目的文档与导航入口已按阶段规划暂时隐藏，待后续独立整理后重新开放。

## 快速定位所需内容

| 阅读角色 | 推荐阅读路径 | 核心入口 |
| --- | --- | --- |
| 日常读者与家庭成员 | 了解角色边界 → 账户与全站导航 → 双引擎阅读与读书录 → 文钞馆与秘阁 | [用户与功能总览](/humite/user-guide) |
| 馆藏维护人员 | 流式上传与预检 → 外部书源与 AI 智能编目 → 主题书目与观文藏阁三维书楼 | [藏书楼与智能编目](/humite/catalog-and-upload) |
| 站点主人与系统运维 | Docker Compose 部署 → 环境变量与双密钥配置 → 13 项后台管理设置 → 一致性备份恢复 | [管理员指南](/humite/administration) · [部署指南](/humite/deployment) |
| 前后端研发与测试 | 安全过滤链与状态机架构 → 69 表数据字典与前端路由 → 184 条 HTTP 接口与 60 项权限 → 验收清单 | [架构说明](/humite/architecture) · [数据与路由规范](/humite/data-and-routes) |

也可以在任意页面使用顶部搜索（快捷键 **⌘ K**，Windows / Linux 使用 **Ctrl K**）全文检索配置项、API 路径、错误码或操作步骤；支持方向键选择、Enter 打开、Esc 关闭。右侧目录底部的「复制全文」按钮可一键复制当前页面的原始 Markdown 文本。

## 文档源码与工程基线

| 模块 | 代码仓库与基线 | 文档覆盖范围 |
| --- | --- | --- |
| Humite（书林） | [`johntao2004/Silvae`](https://github.com/johntao2004/Silvae)（基线 `f23284c` + [验证记录](/humite/release-verification)） | 覆盖 12 大业务子系统、4 级主体与 60 项 RBAC 权限、69 张 PostgreSQL 物理表、184 条业务 HTTP 路由、容器部署运维及功能验收矩阵 |

私有或受限仓库链接需要对应的 GitHub 访问权限。文档中所有命令、环境变量、路由、表结构与权限码均与当前仓库代码、Flyway 迁移脚本及自动化测试逐项核对一致。

## 仓库目录结构

| 路径 | 用途 |
| --- | --- |
| `docs/humite/` | Humite 中文完整指南、核心功能专篇、架构数据规范、API 与验收清单 |
| `docs/en/humite/` | 与中文一一对应的 Humite 英文文档 |
| `docs/public/humite-assets/` | 品牌矢量标志、架构与时序 SVG 图表、OpenAPI YAML 与运行验证截图 |
| `docs/guide.md` / `docs/markdown.mdx` | 站点维护说明与 Markdown / MDX 组件编写指南 |
| `theme/` | 共享顶栏、二级导航、固定侧栏、全文搜索与阅读版式 |
| `scripts/` | 目录索引、搜索索引、Markdown 导出、`sitemap.xml` 与输出完整性校验脚本 |

## 新增与更新文档流程

1. 在 `docs/humite/` 与 `docs/en/humite/` 中同步新增或修改对应的 `.md` / `.mdx` 文件。
2. 在文件头部填写 `title` 与 `description` frontmatter，并保证每页有且仅有一个一级标题 `#`。
3. 将新文件 slug 加入 `docs/humite/_meta.json` 与 `docs/en/humite/_meta.json`，若新增侧栏分组同步更新 `theme/index.tsx`。
4. 若后端 Controller 路由或 `role-permissions.json` 有变更，在源码仓库运行 `python3 scripts/generate-api-reference.py` 更新 `api-endpoints.md` 与 `permissions.md`。
5. 执行完整构建与校验流水线，确认 HTML 预渲染、内部链接、双语搜索索引与 SEO 规范地址全部通过。

## 本地开发与校验命令

本站基于 Node.js 24+ 与 Rspress 2.0.23 构建，统一在根目录使用单一预览端口 `http://127.0.0.1:4173/`：

```bash
pnpm install
pnpm dev
pnpm build
pnpm check
```

支持的 Markdown 语法与交互组件示例请查阅 [Markdown 编写指南](/markdown)。
