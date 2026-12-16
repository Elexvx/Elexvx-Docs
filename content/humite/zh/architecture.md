---
title: 系统架构、UML 类图与核心时序图
description: Humite v1.0.0（015539f）研发架构规范：完整收录单镜像双进程容器部署拓扑、UML 用例图、74 表领域类图、Spring Security 与双语解析过滤链、流式上传时序图、受控文件锁时序图、加密书库信封时序图、三引擎阅读器泳道图与核心状态机。
---

本页属于**研发文档**，完整定义 **Humite `v1.0.0`（仓库 `elexvx/Humite`，基线提交 `015539f`）** 的模块化单体架构边界、双进程运行拓扑、领域不变量与核心链路交互契约。日常功能使用说明请参阅[认识书林（用户文档）](overview.md)。

## 一、技术栈选型与单镜像双进程拓扑

Humite 采用 **同源单页前端 + 单镜像双 Profile 后端（`api` / `worker`）+ PostgreSQL 18 强一致事务存储** 架构：

- **前端工程（`apps/web`，302 个 TS/TSX 源文件 + 189 个测试文件）**：
  - 核心栈：**React `19.2.8`**、**TypeScript**、**Vite `8.2.1`**（Rolldown 构建分块）、**Ant Design `6.6.2`**、**TanStack Query `5.101.4`**。
  - 专业引擎：**`epubjs 0.3.93`**（流式 CFI 重排与剪藏文章/加密书库统一排版）、**`pdfjs-dist 6.2.108`**（按需分片矢量渲染与跨页选区）、**`DocumentTextReader`**（多格式结构化章节与图像阅览）、**`Tiptap 3.32.2`**（所见即所得 Markdown 随笔编辑器）、**`@ant-design/graphs 2.1.1` / G6**（力导向跨书知识图谱）、**`Three.js 0.185.1`**（内嵌两层明代三维木构藏书楼「观文藏阁」子应用）及浏览器原生 **Web Crypto API**（`AES-256-GCM` + `HKDF-SHA256` 分块加解密）。
  - 静态同源托管：前端生产产物直接编译进后端静态目录同源提供服务，彻底消除跨域（CORS）预检开销与 Cookie 第三方拦截问题。
- **后端工程（`apps/server`，279 个 Java 源文件 + 194 个测试文件）**：
  - 核心栈：**Java `21`（LTS）**、**Spring Boot `4.1.0`**、**Spring Security**、**Spring Session JDBC**、**jOOQ `3.21.5`**（编译期类型安全 SQL）、**Flyway `12.4.0`**（14 个迁移版本 `V1`–`V15`）、**Spring Batch**。
  - 文档与密码学引擎：**Apache PDFBox `3.0.5`**、**Apache POI `5.5.1`**（`.docx` / `.xlsx` 批注导出）、**Apache Batik `1.20`**、**BouncyCastle `1.85.2`**，以及 **Maven Checkstyle 零违规静态门禁**。
  - 控制层规模：共 **42 个 `*Controller` 类**（41 个 `/api/v1` 业务 REST 控制器暴露 **221 条 OpenAPI 3.1 操作 / 175 个路径** + `SpaForwardController` 承载 **39 条前端路由深链转发**）及统一异常处理器 `ApiExceptionHandler`。
- **单镜像双角色拆分（`ghcr.io/elexvx/humite:latest`）**：
  - **`app` 容器（`SPRING_PROFILES_ACTIVE=api`）**：对外暴露 HTTP `8080` 端口，专注处理高并发低延迟 API 请求、HTTP `206` 范围流式阅读、会话与双因素鉴权及同源 SPA 路由转发。
  - **`worker` 容器（`SPRING_PROFILES_ACTIVE=worker`）**：不监听外部网络端口，专职消费异步上传解析、10 种格式元数据与封面提取、整馆 ZIP 导入导出与目录扫描、受控物理文件事务及到期数据清理任务。

![Humite 系统组件与 Docker 容器部署拓扑图](/humite-assets/diagrams/deployment-topology.svg)

## 二、四级角色泛化与八大业务子系统边界（UML 用例图）

系统定义了四级访问主体：`GUEST`（匿名访客） → `MEMBER`（普通成员） → `ADMIN`（管理员） → `OWNER`（站点所有者），由 `apps/server/src/main/resources/role-permissions.json` 与 `role_permission_policy` 单行策略表共同驱动 **64 项细粒度权限码**。

![Humite 系统总体 UML 用例图](/humite-assets/diagrams/use-cases.svg)

三大领域隔离不变量：
1. **公私数据 SQL 谓词级硬隔离**：`reading_positions`、`reading_time_daily`、`user_book_states`、`annotations`、私有 `articles` / `reading_posts` 以及 `personal_vault` / `vault_objects` / `vault_chunks` 均在仓储查询层强制绑定当前认证主体 `user_id`，不存在任何跨账户偷窥后门。
2. **公开馆藏显式白名单机制**：未登录访客仅能读取 `display_catalog_entries` 显式授权的公开书籍与 `visibility = 'PUBLIC'` 的书单及文章。
3. **站点所有者最高治理权不可剥夺**：`OWNER` 恒拥有全部 64 项权限，且独占角色权限矩阵编辑、管理员角色升降级、站点品牌/SMTP 邮件设置、回收站永久物理销毁及 `advanced_settings` 运行时配额修改。

## 三、核心领域模型与 74 表物理实体关系（UML 类图 / ER 全景）

后端围绕馆藏编目、多格式流式上传、整馆导入导出、受控文件事务、阅读批注、文章剪藏、证据型知识图谱、认证审计、在线自更新与端到端加密书库构建领域聚合根，落盘于 PostgreSQL **74 张应用与框架表**（`public` 模式下连同 `flyway_schema_history` 共 75 张表）：

![Humite 核心领域模型类图与 74 表实体关系图](/humite-assets/diagrams/domain-model.svg)

关键数据库一致性机制：
- **目录修订号触发器（`catalog_state` + `humite_bump_catalog_revision()`）**：馆藏元数据、封面或公开列表变更时单调递增全局修订号，驱动前端与 3D 观文藏阁缓存精确刷新。
- **内容对象引用认领函数（`humite_claim_book_content()`）** 与 **NFKC 词条归一化函数（`humite_normalized_term_name()`，`V15` 函数索引）**：防止并发上传产生孤儿文件，并消除全半角/大小写差异导致的作者、标签与知识词条重复建档。
- **全局配置表乐观锁（`revision` 列）**：`security_settings`、`role_permission_policy`、`site_settings`、`ai_settings`、`vault_policy`、`advanced_settings` 均强制校验 `revision` 版本，并发写冲突立即返回 `409 Conflict`。

## 四、Spring Security 安全与双语过滤链及多级鉴权

进入 `app` 容器的每一个 HTTP 请求按严格顺序穿过安全过滤链：

![Humite API 安全过滤链、会话、CSRF 与多级鉴权架构图](/humite-assets/diagrams/security-chain.svg)

1. **请求追踪、动态收录头与 CSP 隔离**：注入 `X-Request-ID` / MDC `traceId`，依据 `site_settings.allow_indexing` 动态输出 `X-Robots-Tag`，并施加严格的同源 CSP（仅对 `/assets/ming-library/**` 开放同源 `frame-ancestors 'self'`）。
2. **Spring Session JDBC 会话与五级语种解析（`HumiteLocaleFilter`）**：
   - 从 `spring_session` 还原 `HUMITE_SESSION`（`HttpOnly`、`SameSite=Strict`），校验 `session_revocation` 与 `security_settings.max_session_minutes`。
   - 按严格优先级决议当前请求 `Locale`：**登录用户 `app_users.preferred_language` > `X-Humite-Locale` 头 > `Accept-Language` > `site_settings.default_language` > 回退 `zh-CN`**，使所有业务响应与 RFC 9457 `ProblemDetail` 错误消息保持全栈双语一致。
3. **强制改密门禁与双提交 Cookie CSRF 防护**：`MustChangePasswordFilter` 拦截临时密码登录态；所有写接口强制校验 `CookieCsrfTokenRepository` 签发的 `X-XSRF-TOKEN` 请求头。
4. **未初始化拦截与登录 2FA 挑战门禁**：未完成 `/setup` 前所有业务接口返回 `503`；开启全站登录 2FA 后，密码通过仅签发受限挑战态，完成 TOTP / 备用码核验后才晋升为正式会话。
5. **64 项 RBAC 动态权限过滤与 5 分钟加密书库滑动窗口**：`RolePermissionFilter` 实时核验操作码及其页面父级依赖，`VaultController` 独立核验 5 分钟 TOTP 解锁租约。

## 五、四大核心业务链路 UML 时序图与泳道图

### 1. 多格式流式上传、SHA-256 预检、异步富化与入库时序图

浏览器先提交文件大小与 SHA-256 摘要请求 `/api/v1/book-uploads/precheck` 秒级去重，随后经 `/tmp/humite` 内存盘流式接收并移入 `.humite-staging`，由 `worker` 解析 10 种格式元数据与封面（状态依次经 `RECEIVING` → `INSPECTING` → `ENRICHING` → `READY_FOR_REVIEW`），结合 Open Library / Wikidata 与 8 大 AI 平台补全后原子确认入库（`SUCCEEDED`）：

![书籍流式上传、重复预检、异步解析与校对入库时序图](/humite-assets/diagrams/upload-sequence.svg)

### 2. 受控物理文件事务（预览快照锁、阅读租约避让与回收站）时序图

所有涉及宿主机磁盘改写的操作（重命名、元数据写回原书、移入回收站、恢复、永久清理）均采用 **两阶段预览确认协议**：先由 `/api/v1/file-operations/preview` 采样磁盘文件指纹与 `file_leases` 活跃阅读锁并签发 5 分钟有效期的预览令牌，再由 `worker` 抢占排他锁二次校验指纹无漂移后原子执行，并将旧版本安全留存于 `.humite-versions` 或 `.humite-trash`：

![受控文件事务预览指纹锁、元数据写回与回收站时序图](/humite-assets/diagrams/file-ops-sequence.svg)

### 3. 加密书库 TOTP 验证、信封密钥解封与 1 MiB 分块加解密时序图

服务端利用 `HUMITE_TWO_FACTOR_ENCRYPTION_KEY`（绑定 `user_id` 作为 AAD）封装每位用户的 32 字节随机主密钥信封；仅在 TOTP 或一次性恢复码核验通过的 5 分钟窗口内以 `Cache-Control: no-store` 返回主密钥至浏览器内存。客户端使用 `HKDF-SHA256` 派生单书密钥，按 `1 MiB` 分块执行 `AES-256-GCM` 加密上传，离开页面或失焦瞬间即刻覆写清零内存密钥：

![加密书库二次验证、信封解封与 1 MiB 分块加解密时序图](/humite-assets/diagrams/vault-sequence.svg)

### 4. 三引擎多格式阅读工作台与账号隔离批注泳道活动图

![三引擎阅读器与个人隔离批注泳道活动图](/humite-assets/diagrams/reader-swimlane.svg)

## 六、三大核心聚合生命周期状态机

下图汇总了 **书籍上传草稿（`BookUpload`：`RECEIVING` → `INSPECTING` → `ENRICHING` → `READY_FOR_REVIEW` → `COMMITTING` → `SUCCEEDED`）**、**受控文件操作与回收站条目** 以及 **加密书库双因素解锁会话** 的完整状态转换契约：

![核心业务对象生命周期 UML 状态机图](/humite-assets/diagrams/state-machines.svg)

下一章我们将深入检视全部 74 张数据库物理表字段契约、磁盘目录布局与前端 39 条路由守卫：[数据库字典（74 表）、存储布局与前端路由](data-and-routes.md)。
