---
title: Humite 更名与基线收敛验证记录
description: 查阅 Humite 品牌更名、合并数据库基线（f23284c）的源码测试、隔离实例运行检查与兼容范围记录。
---

# Humite 更名与基线收敛验证记录

本文档记录从早期 `Silvae` 全面升级更名为 **Humite（书林）** 并完成数据库基线与前端令牌工具链收敛（源码提交基线 `f23284c`）的工程验证结果。

- **核心测试结果**：前端 Vitest 套件（154 个文件 / 1,002 项用例在 Clean Code 整改后全通；更名基线阶段 153 个文件 / 972 项全通）、后端 Maven 全量单元与持久化集成测试（**452 项全部通过，0 失败、0 错误、0 跳过**）、观文藏阁 3D 场景交互验证（**25 组通过**）以及真实隔离实例 Playwright 端到端检查（**17 项通过，控制台未捕获异常为 0**）。

## 一、更名与基线收敛范围（至 `f23284c`）

1. **全栈品牌与运行标识统一为 Humite**
   - 产品名称、页面标题、默认站点名、Java 根包名（`com.elexvx.humite` 与 `HumiteApplication`）、npm workspace 名称、会话 Cookie（`HUMITE_SESSION`）、RFC 9457 错误类型前缀（`urn:humite:error:*`）、Docker Compose 项目名与环境变量前缀（`HUMITE_*`）已全部切换为 `Humite`。
   - 内嵌封面生成字体内部族名（family / PostScript / CFF）已更新为 `Humite Cover Sans`。
2. **数据库基线收敛（`V1__initial_schema.sql`）**
   - 在提交 `f23284c` 中，早期拆分迁移已合并收敛为单一不可变基线文件 `apps/server/src/main/resources/db/migration/V1__initial_schema.sql`（1,554 行，包含全部 **69 张业务表** 及 `humite_bump_catalog_revision`、`humite_claim_book_content` 两个核心函数）。
3. **设计令牌工具链精简**
   - 移除历史遗留的 `design/tokens.json` 与 `generate:tokens` / `check:tokens` 脚本，前端视觉变量直接收口维护于 `apps/web/src/theme/tokens.ts` 与 `apps/web/src/theme/tokens.css`。
4. **存量物理文件与加密协议无损兼容**
   - 新建受管目录与服务端信封统一使用 `.humite-*` 及 `humite:vault:content-key:v1`；读取端完整保留对 `.silvae-*` 目录、EPUB/PDF 历史扩展元数据字段、`silvae:vault:content-key:v1` 信封域以及浏览器端不可变分块密文 AAD（`silvae:vault:chunk:v1:*`）的回读兼容。

## 二、自动化与集成验证明细

| 验证维度 | 执行结果 |
| --- | --- |
| **前端单元测试（`pnpm test`）** | 更名阶段 153 文件 / 972 项通过；叠加[Clean Code 边界整改](clean-code-audit.md)后达 **154 文件 / 1,002 项全部通过**。 |
| **前端静态与构建检查** | `pnpm lint`（0 warning）、`pnpm typecheck`、`pnpm build`、`pnpm generate:client` 全部通过。 |
| **后端原生 PostgreSQL 18 测试** | 启用原生测试库与独立 `SiteSettingsPersistenceTest` 数据库连接后，原生持久化与业务单测全部通过，生产内嵌 Web 资源的胖 JAR 打包成功。 |
| **后端 Testcontainers 容器补跑** | 启动本机 Docker 守护进程后执行 `DatabaseMigrationTest`（2 项）、`CatalogOrganizationIntegrationTest`（3 项）、`ReaderFontRepositoryIntegrationTest`（1 项），6 项全通；合并全套 **452 项后端测试 0 跳过、0 失败**。 |
| **三维书楼交互验证** | `ming-library` 场景 `verify:interaction` **25 组检查全部通过**。 |
| **编排与脚本静态校验** | `docker compose config` 解析、容器 entrypoint 与本地启停 Shell 脚本语法检查通过。 |
| **路由与权限字典同步** | `scripts/generate-api-reference.py` 扫描源码生成 **184 条 HTTP 路由** 与 **60 项权限码**。 |
| **隔离运行实例 + Playwright 实测** | 17 项真实 HTTP 与浏览器端到端检查全部通过，未捕获前端异常为 0。 |

## 三、真实隔离实例 17 项运行检查

验证环境采用 `Java 21` + `PostgreSQL 18.6` + 内嵌生产前端静态资源的后端可执行 JAR，监听本机隔离端口 `8085`，挂载独立临时书库、字体目录与私有内容目录，不触碰任何真实用户数据。

17 项实测覆盖：`/actuator/health/readiness` 就绪探针、无 CSRF 令牌写请求拦截（`403`）、首次 `/setup` 创建 `OWNER` 及二次初始化锁死、登录下发 `HttpOnly` 的 `HUMITE_SESSION`、默认站点名称 `Humite`、书目/权限/书库根目录接口返回、桌面端（`1440×1000`）与移动端（`390×844`）导航渲染、页面可见文本零残留旧品牌扫描、`/settings` 设置面板路由、匿名访客私有接口拒绝以及公开陈列目录过滤。

运行截图说明详见[截图来源](screenshot-credits.md)。

<a href="/humite-assets/verification/humite-runtime-checks.json" target="_blank" rel="noopener">查看隔离实例运行检查原始 JSON 报告</a>

## 四、刻意保留的历史兼容标识与未覆盖外部项

- **不可强行替换的兼容常量**：源码中保留的少量 `silvae` 字符串仅用于旧版 `.silvae-*` 目录兼容回读、历史 EPUB/PDF 扩展字段解析、旧版服务端秘阁信封域回退、浏览器端已持久化密文分块 AAD / IndexedDB 迁移读取以及真实存在的 GitHub 仓库地址（`johntao2004/Silvae`）。
- **外部运维验收边界**：本地自动化验证不等同于公网多节点生产切换；上线至具体 NAS 或云服务器时，仍需按[功能验收清单](qa-checklist.md)在目标环境中实测真实 SMTP 邮件投递、上游 AI 平台连通性及反向代理大文件流式上传。
