---
title: 发布基线与版本验证记录（研发文档）
description: Humite v1.0.0（commit 9baa438 及 V9–V11 全栈双语、在线更新与登录 2FA 演进）源码与文档全链路核对记录。
---

本页属于**研发文档**，归档 Humite `v1.0.0`（仓库提交 `9baa438` 及增量 `V9`–`V11` 全栈国际化、在线更新与登录二次验证演进）的工程基线指标、历史遗留修正清单与文档静态同步核验结果。

## 一、`v1.0.0` 核心工程基线规模统计

以下指标均由源码树静态扫描与构建流水线实测得出：

| 核验维度 | 核验路径 / 数据源 | 实测基线结果 |
| --- | --- | --- |
| **后端源码规模** | `apps/server/src/main/java/com/elexvx/humite` | **228** 个 Java 类文件，按 15 个领域包 + 应用入口组织，通过 Maven Checkstyle 10.26 零违规门禁 |
| **HTTP 控制器与路由数** | `*Controller.java`（共 47 个控制器） | **46** 个业务 REST 控制器暴露 **204** 条 HTTP 接口 + `SpaForwardController` 暴露 **43** 条前端深链转发规则 |
| **数据库迁移与物理表** | `apps/server/src/main/resources/db/migration` | **10** 个 Flyway 脚本（`V1`–`V7`、`V9`–`V11`），共 **71** 张物理表 + **4** 个 PL/pgSQL 函数 |
| **细粒度 RBAC 权限集** | `apps/server/src/main/resources/role-permissions.json` | **62** 项权限码（`OWNER` 全开不可裁剪，`ADMIN` / `MEMBER` 支持乐观锁动态配置） |
| **全栈双语资源包** | `messages*.properties` + `apps/web/src/i18n/` | 服务端、异步 Worker 与前端 SPA 全链路 `zh-CN` / `en` 1:1 词条对偶覆盖（`MessagesBundleParityTest`） |
| **前端管理后台规模** | `apps/web/src/pages/SettingsPage.tsx` 及子面板 | **6** 大业务分组、**15** 个设置子面板 |
| **内嵌三维场景规模** | `apps/web` 内置观文藏阁（Ming Library） | 五座石拱金水桥园林院落 + 两层主殿 **102** 座明式书柜（**3,672** 个书格）+ 5 种实时天气 |
| **文档站静态导出规模** | Next.js 16 + Fumadocs 16 (`content/` → `dist/`) | 中英文各 **24** 篇 Humite 专题，共 **48** 份原文导出与 **52** 条预渲染静态路由 |

## 二、本轮文档同步修正与补齐清单

对照最新 `Humite` 源码与文档站工程逐一排查后，本轮全量同步完成了以下核验与修正：

1. **对齐真实容器编排、挂载路径与自动双密钥机制**：严格对照 `compose.yaml`、`.env.example` 与 `docker/entrypoint.sh`，统一环境变量名为 `HUMITE_HTTP_PORT`、`HUMITE_LIBRARY_MAIN`（挂载于 `/library/main`）、`POSTGRES_PASSWORD`，命名数据卷统一为 `humite-data`（`/var/lib/humite`）+ `humite-postgres`，并准确记录 `/var/lib/humite/keys/` 下双 256-bit 主密钥的零交互自动生成与复用逻辑。
2. **对齐 Maven + Checkstyle + OpenAPI Generator 研发工具链**：修正旧稿误写的 Gradle 命令，统一为 `./apps/server/mvnw -f apps/server/pom.xml checkstyle:check test` 与 `pnpm generate:client` 真实流水线。
3. **修正密码策略（`V3` / `V4`）与外部书源（`V6`）**：密码长度边界统一为 **`8–64` 位**（默认最小 8 位）；外部公开书目源统一为 **Open Library 与 Wikidata**。
4. **补齐全栈双语本地化架构（`V9` + `RequestLocaleResolver`）**：完整记录顶栏语言切换、账号 `preferred_language`、`X-Humite-Locale` 请求头、服务端 RFC 9457 错误本地化及后台 Worker 异步任务语言传递机制。
5. **补齐在线系统更新与关于面板（`V10`）**：完整覆盖 **6 组 15 面板** 中的 `#system/updates`（在线检查、正式版/预发布版渠道、应用内升级与隔离容器手动升级指引）及 `#system/about`。
6. **补齐登录二次验证、会话 Cookie 与 10 组备用恢复码契约（`V11`）**：核准 `HUMITE_SESSION` 的 `SameSite=Strict` 策略、`two_factor_recovery_codes` 的 **10 组** `SHA-256(userId:code)` 一次性恢复码机制、登录挑战引导绑定及个人中心独立 2FA 管理面板。
7. **同步 Next.js 16 + Fumadocs 16 文档工程与 UML 全景图**：更新全部静态导出、搜索索引、内部锚点校验与 UML 架构图（修正 `api-panorama.svg` 全部 12 域共 204 条接口与 43 条 SPA 路由、`deployment-topology.svg` 与 `security-chain.svg` 过滤链细节）。
