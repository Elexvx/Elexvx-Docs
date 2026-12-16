---
title: 本地源码构建、架构门禁与开发指南
description: 面向贡献者的 Humite v1.0.0 全栈研发手册：涵盖本地工具链要求（Java 21、Node 26、pnpm 10、PostgreSQL 15–18）、前后端联调、OpenAPI 客户端代码生成、前端分层依赖门禁与 Maven Checkstyle 规范。
---

本指南面向希望从源码编译、调试或向 **`elexvx/Humite`** 提交代码贡献的工程师，完整列出仓库目录职责、本地联调命令与自动化质量门禁。

## 一、仓库工程结构总览

```text
Humite/
├── apps/
│   ├── server/                # Spring Boot 4.1.0 + Java 21 + jOOQ 3.21.5 + Flyway 12.4.0 后端
│   │   ├── src/main/java/com/elexvx/humite/   # 279 个业务与基础设施类（42 个 Controller）
│   │   ├── src/main/resources/
│   │   │   ├── db/migration/  # V1–V15 共 14 个 Flyway SQL 迁移脚本
│   │   │   └── role-permissions.json          # 64 项 RBAC 权限树权威定义
│   │   └── src/test/java/     # 194 个后端单元、切片与集成测试
│   └── web/                   # React 19.2.8 + Vite 8.2.1 + Ant Design 6.6.2 前端单页应用
│       ├── public/assets/ming-library/        # 内嵌三维明代藏书阁「观文藏阁」WebGL 运行时包
│       └── src/               # 302 个 TS/TSX 源文件 + 189 个 Vitest 组件与模型测试
├── compose.yaml               # 生产级单镜像双进程（app + worker + postgres:18-alpine）编排
├── docker/                    # deploy.sh、entrypoint.sh、多阶段 Dockerfile 与 socket-proxy 边车
├── docs/openapi/              # humite-api.yaml（221 条 OpenAPI 3.1 接口契约单一事实源）
├── fnos/                      # 飞牛私有云 fnOS（com.elexvx.humite）应用清单、图标与生命周期脚本
└── scripts/                   # start-local.sh、local-preview.mjs、check-frontend-architecture.mjs、build-fpk.sh
```

## 二、本地研发环境要求

| 工具依赖 | 要求版本 | 用途说明 |
| --- | --- | --- |
| **JDK** | **Java `21`（LTS）** | 编译与运行 `apps/server`（推荐 Eclipse Temurin 21） |
| **Node.js** | **`>= 26.0.0`**（见根目录 `package.json` `engines`） | 运行 Vite 8、Vitest 与架构校验脚本 |
| **pnpm** | **`10.33.0`**（`corepack enable` 自动对齐） | Monorepo 工作区包管理器 |
| **PostgreSQL** | **`15` – `18`**（Docker 默认 `postgres:18-alpine`） | 本地开发与 Flyway 迁移目标数据库 |

## 三、本地联调与全栈打包命令

### 1. 一键本地启动或前后端分离热更新

根目录 `package.json` 提供了覆盖全生命周期的标准脚本：

```bash
# 安装前端工作区依赖
pnpm install

# 方式 A：使用官方本地全栈启动脚本（自动拉起后端与本地环境）
pnpm start:local
# 停止本地服务：
pnpm stop:local

# 方式 B：前端 Vite 热更新开发服务（默认端口 4173，自动代理 /api 与 /robots.txt 至 HUMITE_API_PORT=8080）
pnpm dev

# 方式 C：启动/查看/停止本地生产预览实例
pnpm start:preview
pnpm status:preview
pnpm stop:preview
```

### 2. 手工构建同源内嵌单可执行 JAR（生产打包链路）

如果你想在不依赖 Docker 的沙盒或裸金属 Linux 主机上手工构建包含完整前端界面的独立 JAR：

```bash
# 1. 编译前端生产静态包（输出至 apps/web/dist/client）
pnpm build

# 2. 将静态资源同步至 Spring Boot classpath 静态目录
rm -rf apps/server/src/main/resources/static/*
cp -a apps/web/dist/client/. apps/server/src/main/resources/static/

# 3. 执行 Maven 打包与 Checkstyle 静态校验（输出 apps/server/target/humite-1.0.0.jar）
./apps/server/mvnw -f apps/server/pom.xml package -DskipTests
```

打包完成后，可通过激活 `--spring.profiles.active=api` 与 `--spring.profiles.active=worker` 在同一台机器上分别拉起 API 与后台 Worker 两个 JVM 进程。

## 四、契约生成与代码质量门禁（提交 PR 前必跑）

1. **OpenAPI 类型安全客户端同步生成**：修改后端接口或 `docs/openapi/humite-api.yaml` 后，运行：
   ```bash
   pnpm generate:client
   ```
2. **前端类型检查、ESLint、架构分层守卫与单元测试**：
   ```bash
   pnpm typecheck      # TypeScript 严格模式全量校验
   pnpm lint           # ESLint 规则检查
   pnpm arch:check     # 执行 check-frontend-architecture.mjs + dependency-cruiser 单向分层校验
   pnpm test           # 运行 Vitest 全部 189 个前端测试套件
   ```
3. **后端 Checkstyle 与 JUnit 5 测试套件**：
   ```bash
   ./apps/server/mvnw -f apps/server/pom.xml checkstyle:check test
   ```
4. **同步提升全仓版本号 / 构建飞牛 `.fpk` 包**：
   ```bash
   pnpm version:bump
   pnpm fpk:build
   ```

下一章进入最后一组研发专题——全面审阅书林的 HTTP 协议约定、CSRF 与幂等键机制及 RFC 9457 错误码契约：[REST API 协议、鉴权、CSRF 与错误码总览](api.md)。
