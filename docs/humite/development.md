---
title: 开发指南
description: 搭建 Humite 前后端本地开发环境，掌握构建测试脚本、OpenAPI 客户端生成、接口权限索引导出与设计令牌规范。
---

# 开发指南

Humite 采用前后端同仓（Monorepo）组织，前端位于 `apps/web`，Spring Boot 双角色后端位于 `apps/server`，三维藏书楼资源内嵌于 `apps/web/public/assets/ming-library`，手写与自动生成的协议脚本位于 `docs/openapi` 与 `scripts`。

## 一、本地环境依赖

- **Node.js**：`>= 22`
- **包管理器**：`pnpm 10.33+`（启用 Workspace）
- **Java**：`JDK 21`（仓库内置 `./apps/server/mvnw` Maven Wrapper，无需全局安装特定 Maven 版本）
- **数据库与容器**：`PostgreSQL 18`（用于本地开发与原生持久化集成测试）；`Docker`（用于 Compose 验证与 Testcontainers 容器集成测试）

安装工作区前端依赖：

```sh
pnpm install --frozen-lockfile
```

## 二、仓库目录结构速览

```text
.
├── apps/
│   ├── web/                        # React 19 + TypeScript + Vite 前端应用
│   │   ├── public/fonts/           # 内置阅读与封面字体及开源署名
│   │   ├── public/assets/ming-library/ # 观文藏阁 3D 藏书楼静态模型、贴图与配置
│   │   └── src/
│   │       ├── api/                # 统一 HTTP 客户端、binary-upload 流式上传、RFC 9457 错误归一化
│   │       ├── generated/humite-api/ # 从 OpenAPI 自动生成的客户端代码（勿手改）
│   │       ├── theme/              # 纸感/明亮/夜间三套主题令牌（tokens.ts / tokens.css）
│   │       ├── components/readers/ # EPUB 与 PDF 双引擎阅读器及离线草稿守卫
│   │       ├── features/           # 书库、上传、秘阁、文钞、学脉、三维书楼等业务模块
│   │       └── pages/              # 路由页面与系统设置 13 面板
│   └── server/                     # Java 21 + Spring Boot + jOOQ + Flyway 后端
│       └── src/main/
│           ├── java/com/elexvx/humite/ # 48 个 Web 控制器、安全过滤链、领域服务与 Worker 作业
│           └── resources/
│               ├── application.yml         # 默认运行配置
│               ├── role-permissions.json   # 60 项细粒度 RBAC 权限树定义
│               └── db/migration/V1__initial_schema.sql # 69 张表合并基线 Schema
├── docs/openapi/humite-api.yaml    # OpenAPI 3 协议定义（用于生成前端 TS 客户端）
├── scripts/                        # 本地启停、预览管理与 API/权限文档生成脚本
└── compose.yaml                    # 生产级 app + worker + postgres 三容器编排
```

## 三、根目录常用脚本清单（`package.json`）

当前基线（`f23284c`）根目录提供以下经过收敛的标准开发与容器脚本：

| 命令 | 作用说明 |
| --- | --- |
| `pnpm dev` | 准备公开字体资源后启动 Vite 开发服务器（含内嵌三维书楼热重载） |
| `pnpm build` | 准备字体资源并打包生产级前端应用与内嵌三维场景产物 |
| `pnpm test` | 运行前端 Vitest 单元测试与边界回归套件（154 个测试文件 / 1,002 项用例） |
| `pnpm lint` | 对前端源码执行 ESLint 静态检查（要求零 warning） |
| `pnpm typecheck` | 执行全量 TypeScript 类型检查 |
| `pnpm generate:client` | 调用 Maven `generate-client` profile 从 `docs/openapi/humite-api.yaml` 重新生成 `apps/web/src/generated/humite-api` |
| `pnpm start:local` / `pnpm stop:local` | 启动或停止本地 `api` + `worker` 联调进程 |
| `pnpm start:preview` / `pnpm status:preview` / `pnpm stop:preview` | 启动、查看状态或关闭本地构建预览服务 |
| `pnpm docker:up` / `pnpm docker:build` / `pnpm docker:down` / `pnpm docker:logs` | 快捷封装的 Docker Compose 启停、重构建与日志跟踪命令 |

> **设计令牌（Design Tokens）说明**：当前基线已移除早期的 `design/tokens.json` 与 `generate:tokens` / `check:tokens` 派生脚本；全站色彩、圆角、排版与暗色模式变量直接维护在 `apps/web/src/theme/tokens.ts` 与 `apps/web/src/theme/tokens.css` 中。

## 四、后端构建与双模式测试指南

编译并运行后端单元与集成测试：

```sh
./apps/server/mvnw -f apps/server/pom.xml test
```

### 1. 原生 PostgreSQL 持久化测试（`*NativePersistenceTest`）

禁止针对存有真实藏书数据的生产数据库运行测试。建议准备独立的本地测试库 `humite_test` 并注入测试连接变量：

```sh
HUMITE_NATIVE_TEST_URL=jdbc:postgresql://localhost:5432/humite_test \
HUMITE_NATIVE_TEST_USER=humite_test \
HUMITE_NATIVE_TEST_PASSWORD=humite_test \
./apps/server/mvnw -f apps/server/pom.xml test
```

每个 `*NativePersistenceTest` 会在测试库内动态创建随机隔离 Schema 并在用例结束后自动清理。若还需验证独立站点配置持久化测试，可一并提供 `HUMITE_SITE_SETTINGS_TEST_DATABASE_URL` 等测试类声明的专属环境变量。

### 2. Testcontainers 容器集成测试

`DatabaseMigrationTest`、`CatalogOrganizationIntegrationTest`、`ReaderFontRepositoryIntegrationTest` 等用例依赖本机运行中的 Docker 守护进程自动拉起临时 PostgreSQL 容器。若本机未启动 Docker，这些用例会被标记为 `skipped`——**在发布或合并前必须启动 Docker 补跑确认 0 skip、0 failure**。

## 五、协议与文档派生同步规范

1. **更新 OpenAPI 客户端**：修改后端接口契约并同步更新 `docs/openapi/humite-api.yaml` 后，执行 `pnpm generate:client`（底层执行 `./apps/server/mvnw -f apps/server/pom.xml -Pgenerate-client generate-sources`），切勿直接手改 `apps/web/src/generated/humite-api` 下的生成文件。
2. **同步全量接口与权限参考表**：新增或调整 Controller 路由或 `role-permissions.json` 后，运行仓库内的 `python3 scripts/generate-api-reference.py` 重新提取 **184 条 HTTP 路由** 与 **60 项权限码**，确保文档中的[接口清单](api-endpoints.md)与[权限目录](permissions.md)与代码零偏差。
3. **Flyway 迁移不可变原则**：`V1__initial_schema.sql` 作为已确立的基线文件必须保持 checksum 稳定；后续演进新增表或字段时，请按顺序递增创建 `V2__*.sql` 等新版本迁移脚本。
