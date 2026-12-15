---
title: 系统架构、UML 类图与核心时序图（研发文档）
description: Humite v1.0.0 研发架构总览：收录容器部署拓扑图、UML 用例图、71 表领域类图、Spring Security 安全与双语解析过滤链、流式上传时序图、受控文件锁时序图、加密书库信封时序图、阅读器泳道图与三大状态机。
---

本页属于**研发文档**，集中收录 Humite `v1.0.0`（`9baa438` 及增量迁移 `V9`–`V11`）的全部重技术架构规范、UML 类图、时序图、泳道图与生命周期状态机，供后端、前端、安全与测试工程师查阅。日常功能使用说明请查阅[用户文档](overview.md)。

## 一、技术栈与单镜像双进程拓扑

Humite 采用 **同源单页前端 + 单镜像双 Profile 后端 + PostgreSQL 18 强一致状态存储** 架构：

- **前端工程（`apps/web`）**：React `19`、TypeScript、Vite `8`、TanStack Query、双语国际化体系（`zh-CN` / `en`）、Three.js（内嵌明代双层三维藏书楼 `观文藏阁` 引擎）、Web Crypto API（浏览器端 `AES-256-GCM` / `HKDF-SHA256` 分块加解密）。生产构建产物静态打包进后端容器同源托管，消除跨域（CORS）攻击面。
- **后端工程（`apps/server`）**：Java `21`、Spring Boot `4.1.0`、Spring Security `6`、Spring Session JDBC、jOOQ 类型安全 SQL DSL、Flyway 数据库迁移、Spring Batch 批处理、Maven Checkstyle 静态门禁、OpenAPI 3.1 客户端生成器与 Actuator 探针。全量后端包含 **228 个 Java 源文件** 与 **47 个 `*Controller` 类**（46 个业务 REST 控制器暴露 **204 条 HTTP 路由** + `SpaForwardController` 暴露 **43 条前端深链转发路由**）。
- **双角色进程拆分（`api` vs `worker`）**：同一份容器镜像 `ghcr.io/johntao2004/humite:latest` 通过 `SPRING_PROFILES_ACTIVE` 拆分为两个独立容器：
  - **`app`（`api` Profile）**：承载同源静态资源、REST/NDJSON 流式接口、HTTP `Range` 分片流式阅读、会话鉴权、多语言请求解析与预览令牌签发。
  - **`worker`（`worker` Profile）**：不暴露外部监听端口，专职消费异步上传解析、封面提取、受控物理文件重命名/写回/移入回收站、30 天到期清理与存储巡检任务，并复用统一 `HumiteMessages` 本地化资源包输出任务诊断信息。

![Humite 系统组件与 Docker 容器部署拓扑图](/humite-assets/diagrams/deployment-topology.svg)

## 二、总体角色继承与业务子系统边界（UML 用例图）

系统在代码层定义了四级访问主体：`ANONYMOUS`（未登录访客） → `MEMBER`（普通成员） → `ADMIN`（书库管理员） → `OWNER`（全站唯一站点所有者），并通过 `apps/server/src/main/resources/role-permissions.json` 与 `role_permission_policy` 表驱动 **62 项细粒度权限码**。

![Humite 系统总体 UML 用例图](/humite-assets/diagrams/use-cases.svg)

关键领域隔离不变量：
1. **公私数据硬边界**：`reading_positions`、`reading_time_daily`、`annotations`、私有 `articles` / `book_reviews` / `article_posts` 及 `personal_vault` / `vault_objects` 在 SQL 查询谓词层强制绑定当前会话 `user_id`，管理员与站点所有者均不存在跨用户读取接口。
2. **公开展示目录显式白名单**：匿名访客仅可访问 `display_catalog_entries` 显式放行的公开书籍及 `visibility = 'PUBLIC'` 的 `booklists`。

## 三、核心领域模型与 71 表实体关系（UML 类图 / ER 全景）

后端围绕馆藏编目、流式上传、受控文件事务、阅读批注、网页剪藏、知识图谱、认证审计、在线升级与个人加密书库构建领域聚合根，持久化于 PostgreSQL `18` 的 **71 张物理表** 中：

![Humite 核心领域模型类图与 71 表实体关系图](/humite-assets/diagrams/domain-model.svg)

核心一致性机制：
- **目录全局版本号（`catalog_state` + `humite_bump_catalog_revision()`）**：任何影响公开书架或馆藏元数据的事务提交时触发修订号自增，驱动客户端缓存精准失效。
- **书单与合集标题独立归一化唯一约束（`reading_list_title_key()` + `check_reading_list_title()`）**：自 `V5` 起分别对 `booklists` 与 `article_collections` 按所有者维度校验规范化标题唯一性，互不抢占命名空间。
- **配置表乐观并发锁（`revision` 列）**：`security_settings`、`role_permission_policy`、`site_settings`、`ai_settings`、`vault_policy` 等配置表均携带单调递增 `revision` 字段，写入不匹配时立即抛出 `409 Conflict`。

## 四、Spring Security 安全与双语过滤链及三级鉴权

所有进入 `app` 容器的 HTTP 请求依次穿过以下安全与上下文关卡：

![Humite API 安全过滤链、会话、CSRF 与三级鉴权架构图](/humite-assets/diagrams/security-chain.svg)

1. **请求追踪、安全头与本地化异常外框**：生成/透传 `X-Request-ID`，输出 `X-Robots-Tag` 与同源 `CSP`；所有认证、鉴权与领域异常由 `SecurityProblemWriter` 与 `ApiExceptionHandler` 按当前解析语种输出本地化 RFC 9457 `ProblemDetail` 与稳定机器错误码。
2. **Spring Session JDBC 会话还原与请求语言解析（`HumiteLocaleFilter`）**：
   - 基于 `spring_session` 与 `spring_session_attributes` 还原 `HUMITE_SESSION`（`HttpOnly`、`SameSite=Strict`、`Max-Age=30d`、`Secure` 由 `HUMITE_COOKIE_SECURE` 控制），并通过 `SessionLifetimeFilter` 比对 `session_revocation` 与 `security_settings.max_session_minutes`（`5–43200` 分钟）。
   - `HumiteLocaleFilter` 挂载于 `SecurityContextHolderFilter` 之后，通过 `RequestLocaleResolver` 按严格优先级决策请求语种：**已登录用户 `app_users.preferred_language` > `X-Humite-Locale` 请求头 > `Accept-Language` 权重匹配 > `site_settings.default_language` > 默认 `zh-CN`**，写入 `LocaleContextHolder` 供全链路复用。
3. **首次改密门禁与双提交 Cookie CSRF 校验**：
   - `MustChangePasswordFilter` 在 `CsrfFilter` 之前拦截 `app_users.must_change_password = true` 的会话（仅放行改密、登出与会话探针）。
   - `CookieCsrfTokenRepository` 下发可读 `XSRF-TOKEN` Cookie，所有状态变更请求必须携带匹配的 `X-XSRF-TOKEN` 请求头。
4. **首次初始化与登录二次验证门禁（`V11`）**：
   - `InitializationRequiredFilter` 在未创建 `OWNER` 时将非初始化 API 统一拦截为 `503 Service Unavailable`。
   - 当 `security_settings.login_two_factor_enabled = true` 时，密码校验通过后仅建立受限登录挑战态，必须完成 `/api/v1/auth/login/two-factor/verify`（或现场首次绑定 `/enrollment` → `/confirm`）方可升级为完整业务会话。
5. **路由级细粒度 RBAC 策略（`RolePermissionFilter` + `ApiPermissionPolicy`）**：实时对照角色上限与 62 项业务权限开关（含页面前置权限依赖链）。
6. **加密书库独立二次验证窗口（`TwoFactorController`）**：访问 `/api/v1/vault/**` 时额外验证服务端 5 分钟滑动解锁窗口（前端每 60 秒续期，切离页面立即调用 `/lock` 清零）。

## 五、核心业务链路 UML 时序图与泳道图

### 1. 流式上传、SHA-256 预检、异步解析与入库时序图

客户端先提交文件体积与 SHA-256 摘要调用 `/api/v1/book-uploads/precheck` 秒级拦截重复内容，随后经 `/tmp/humite` 流式校验写入书库 `.humite-staging` 暂存区，交由后台解析内嵌 OPF/PDF 元数据与封面，支持 Open Library / Wikidata 外部检索（`V6` 已彻底移除 Google Books）与多平台 AI 补全，最终原子落盘入库：

![书籍流式上传、重复预检、异步解析与校对入库时序图](/humite-assets/diagrams/upload-sequence.svg)

### 2. 受控文件事务（预览指纹锁、阅读租约避让与回收站）时序图

针对物理文件重命名（`RENAME`）、元数据写回原书（`WRITE_METADATA`）、移入回收站（`TRASH`）、恢复（`RESTORE`）与永久清理（`PURGE`），系统绝不允许无锁直接改写宿主机文件，而是强制执行 **两阶段预览确认协议**：

![受控文件事务预览指纹锁、元数据写回与回收站时序图](/humite-assets/diagrams/file-ops-sequence.svg)

- **阶段一（`POST /api/v1/file-operations/preview`）**：采样源文件当前路径、字节大小、最后修改时间与 SHA-256 指纹，检测目标路径冲突与活跃 `file_leases` 阅读租约，签发有效期 **5 分钟** 的 `file_operation_previews` 快照令牌。
- **阶段二（`POST /api/v1/file-operations`）**：Worker 抢占排他文件租约（30 秒心跳续租），二次核验磁盘文件指纹与预览快照完全一致后执行原子移动或写回，并将原版本记录入 `.humite-versions` / `.humite-trash`（保留期 **30 天**）。若中途文件被外部修改或租约冲突，立即安全中止并回滚。

### 3. 加密书库 TOTP 验证、信封密钥解封与浏览器分块加解密时序图

加密书库采用 **服务端信封密钥托管 + 浏览器端零明文分块加解密** 双层架构：

![加密书库二次验证、信封解封与 1 MiB 分块加解密时序图](/humite-assets/diagrams/vault-sequence.svg)

- 服务端使用实例主密钥 `HUMITE_TWO_FACTOR_ENCRYPTION_KEY`（经 SHA-256 派生 256-bit AES-GCM 密钥并绑定 `user_id` 作为 AAD）通过 `VaultKeyCipher` 封装每位用户的 32 字节随机主密钥信封，仅在通过 TOTP（6 位动态码）或 **10 组**一次性 32 位十六进制恢复码（以 `SHA-256(userId + ":" + code)` 哈希存储于 `two_factor_recovery_codes`）验证后的 5 分钟窗口内返回解封密钥材料。
- 浏览器通过 Web Crypto API 使用 `HKDF-SHA256` 为每本导入书籍派生独立文件密钥，按 **`1 MiB`（1,048,576 字节）分块** 执行 `AES-256-GCM` 认证加密后通过原子硬链接落盘至 `/var/lib/humite/content/vault/<userId>/`；单文件上限 `100 MB`。页面失焦、`visibilitychange`、路由离开或点击锁定时立即对内存 `Uint8Array` 执行覆写清零（Zero-fill）。

### 4. 双引擎阅读器与账号隔离批注泳道活动图

![双引擎阅读器与个人隔离批注泳道活动图](/humite-assets/diagrams/reader-swimlane.svg)

- **公开流与鉴权流分流**：已登录成员走 `/api/v1/books/{bookId}/content`（支持 HTTP `206 Partial Content` 分片拉取与阅读租约登记）；未登录访客仅可对公开藏书走 `/api/v1/display-books/{bookId}/content` 只读流。
- **离线容错同步**：EPUB CFI 锚点、PDF 页码偏移与每日阅读秒数先写入客户端持久化队列，网络抖动恢复后幂等重放。

## 六、三大核心领域对象生命周期状态机

下图完整刻画了 **上传草稿（`BookUpload`）**、**受控文件任务与回收站条目（`FileOperation` / `RecycleBinEntry`）** 以及 **两步验证与加密书库解锁会话** 的合法状态跃迁与超时回收路径：

![核心业务对象生命周期 UML 状态机图](/humite-assets/diagrams/state-machines.svg)

进一步查阅表结构字段、存储目录契约与前端路由守卫细节，请前往下一章：[数据库字典（71 表）、存储布局与前端路由（43 条）](data-and-routes.md)。
