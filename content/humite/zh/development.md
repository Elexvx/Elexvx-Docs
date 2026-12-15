---
title: 本地源码开发、构建与自动化测试（研发文档）
description: Humite v1.0.0 研发协作指南：涵盖本地 Java 21 + Maven + Checkstyle + Node.js 22+ / pnpm 环境搭建、一键本地预览脚本、OpenAPI 客户端生成与全量测试矩阵。
---

本页属于**研发文档**，面向参与 Humite 二次开发、Bug 修复与自动化测试的工程师，说明仓库目录结构、本地一键联调流、Maven / Checkstyle 质量门禁与自动化测试命令。

## 一、仓库工程目录结构

```text
Humite/
├── apps/
│   ├── server/                 # Spring Boot 4.1.0 + Java 21 + jOOQ + Maven 后端工程 (228 Java 文件)
│   │   ├── checkstyle.xml      # Checkstyle 10.26 代码规范门禁配置（编译 validate 阶段强校验）
│   │   ├── pom.xml             # Maven 构建配置与 generate-client OpenAPI 客户端生成 Profile
│   │   ├── src/main/java/com/elexvx/humite/
│   │   │   ├── ai/             # 8 大 AI 平台适配、分类/标签/简介/知识点/助读服务
│   │   │   ├── annotations/    # 批注、Word/Excel 导出与阅读随笔
│   │   │   ├── articles/       # 防 SSRF 网页抓取、NDJSON 流式导入、离线资源与合集
│   │   │   ├── audit/          # 登录与安全审计日志
│   │   │   ├── auth/           # 会话、CSRF、Setup、RBAC、恢复邮箱与登录/书库 2FA
│   │   │   ├── catalog/        # 书籍、作者、Thema 分类、书单、公开书架及 knowledge/、terms/ 子包
│   │   │   ├── common/         # RFC 9457 异常网关、RequestLocaleResolver 与 HumiteMessages 双语引擎
│   │   │   ├── config/         # HumiteProperties 配置绑定、数据库迁移与异步线程池配置
│   │   │   ├── filemanagement/ # 5m 预览指纹锁、30s 文件租约、版本回滚与 30d 回收站
│   │   │   ├── ingestion/      # 书库根目录扫描、存储巡检及 upload/ 流式上传与外部书源子包
│   │   │   ├── reading/        # EPUB/PDF Range 流式传输、摘录提取、进度同步、概览与自定义字体
│   │   │   ├── updates/        # 在线版本检查与应用内升级任务编排
│   │   │   ├── users/          # 用户生命周期、临时密码、语言偏好、角色切换与站点设置
│   │   │   ├── vault/          # 个人加密书库信封密钥与 1 MiB 密文分块存取
│   │   │   └── web/            # SpaForwardController (43 条前端深链转发)
│   │   └── src/main/resources/
│   │       ├── db/migration/   # V1–V7, V9–V11 Flyway PostgreSQL 迁移脚本
│   │       ├── messages*.properties # 服务端与 Worker 中英双语消息资源包 (1:1 键值对齐)
│   │       └── role-permissions.json # 62 项细粒度 RBAC 权限定义
│   └── web/                    # React 19 + TypeScript + Vite 8 + Three.js 前端工程
│       ├── public/             # 预设开源字体与观文藏阁三维场景静态资产
│       └── src/                # 页面路由、设计系统 tokens、i18n 双语词典、阅读器与加密模块
├── docker/
│   ├── deploy.sh               # 自动生成 .env 随机密钥与 Docker Compose 一键部署脚本
│   ├── entrypoint.sh           # 容器启动密钥持久化与目录初始化入口
│   └── humite.Dockerfile       # 多阶段全栈生产镜像构建文件
├── docs/openapi/
│   └── humite-api.yaml         # OpenAPI 3.1 机器可读接口契约
├── scripts/
│   ├── local-preview.mjs       # 后台托管全栈本地预览控制器 (start / status / stop)
│   ├── start-local.sh          # 本地源码一键打包并启动 API + Worker
│   └── stop-local.sh           # 安全停止本地源码运行进程
└── compose.yaml                # 生产级 app + worker + postgres 三服务编排清单
```

## 二、本地开发环境前置依赖

- **JDK**：Java `21`（建议使用 Temurin 21 LTS）。
- **Node.js 与包管理器**：Node.js `>= 22.0.0` 与 `pnpm 10.33+`。
- **PostgreSQL**：本地运行需 PostgreSQL `18` 实例（可通过 Docker 快速拉起单库容器供本地调试连接）。

## 三、本地源码一键启动与联调

仓库根 `package.json` 与 `scripts/` 目录封装了完整的本地开发命令：

1. **一键打包并启动本地全栈服务**：
   ```bash
   pnpm install

   # 前台/守护启动本地后端 API + Worker
   pnpm start:local
   pnpm stop:local

   # 或使用后台托管预览控制器查看运行状态
   pnpm start:preview
   pnpm status:preview
   pnpm stop:preview
   ```
2. **前后端热更新分离联调**：
   - 终端 1 启动后端 API（默认监听 `8080`）：`./apps/server/mvnw -f apps/server/pom.xml spring-boot:run`
   - 终端 2 启动 Vite 前端开发服务器（默认 `http://localhost:4173`，自动代理 `/api` 至 `8080`）：`pnpm dev`
3. **同步 OpenAPI TypeScript 客户端**：
   修改后端接口与 `docs/openapi/humite-api.yaml` 后，运行以下命令校验契约并重新生成前端类型化客户端（输出至 `apps/web/src/generated/humite-api`）：
   ```bash
   pnpm generate:client
   ```

## 四、构建、静态检查与自动化测试命令

提交代码或发起发布前，请确保以下全链路门禁全部零报错通过（与 `.github/workflows/ci.yml` 保持一致）：

### 1. 前端类型检查、ESLint、单元测试与生产打包
```bash
# TypeScript 全量严格类型检查
pnpm typecheck

# ESLint 代码规范检查（零警告）
pnpm lint

# 运行 Vitest 单元测试套件（含双语 i18n、登录 2FA、路由守卫、系统更新与加密书库测试）
pnpm test

# 构建生产前端静态产物（输出至 apps/web/dist/client）
pnpm build
```

### 2. 后端 Checkstyle 规范门禁与 JUnit 5 / Testcontainers 集成测试
```bash
# 执行 Checkstyle 零违规校验 + 全量单元/数据库持久化/多语言对偶测试
./apps/server/mvnw -f apps/server/pom.xml checkstyle:check test

# 构建分层可执行 Spring Boot JAR（跳过测试快速打包）
./apps/server/mvnw -f apps/server/pom.xml package -DskipTests
```

## 五、新增功能研发规范（架构红线）

1. **Schema 演进铁律**：严禁修改任何已合入主干的 `V1`–`V11` 迁移文件（破坏 Flyway Checksum 会导致存量用户升级启动失败）；任何表结构变更必须递增创建新版本脚本（如 `V12__<feature>.sql`）。
2. **SPA 深链注册**：若在 `apps/web/src/App.tsx` 中新增了顶层浏览器路由，必须同步在 `SpaForwardController.java` 中登记对应的 `GET` 转发路径，否则生产环境用户直接刷新该地址将返回 `404`。
3. **权限与全栈中英双语完备性**：
   - 新增业务接口必须在 `SecurityConfig`、`ApiPermissionPolicy` 与 `apps/server/src/main/resources/role-permissions.json` 中明确角色与权限边界，并通过 `ApiPermissionCoverageTest` 校验。
   - 新增前端可见文案必须同时补齐 `apps/web/src/i18n/` 下的 `zh-CN` 与 `en` 词条；新增后端异常或异步任务提示必须同时写入 `messages.properties` 与 `messages_en.properties`，确保 `MessagesBundleParityTest` 对偶测试零缺失通过。
