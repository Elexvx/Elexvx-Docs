---
title: 系统架构、安全链路与状态机
description: 深入解析 Humite 的 API/Worker 双进程架构、Spring Security 六阶段鉴权管道、受控物理文件事务引擎与三大核心状态机。
---

# 系统架构、安全链路与状态机

Humite 采用**同源内嵌单页应用（React 19） + Spring Boot 双角色后端（`api` / `worker`） + PostgreSQL 18 强一致事务**的经典单体分角色架构。在保持自托管单机部署轻量易维护的同时，通过清晰的数据归属边界、异步租约锁与客户端分块加密，保障多成员共享藏书阁的文件安全与隐私隔离。

## 一、运行时组件与职责分层

| 层级 | 技术栈与模块 | 核心职责 |
| --- | --- | --- |
| **浏览器端（Web & 3D）** | React 19、TypeScript、Vite、Ant Design、EPUB.js、PDF.js、Three.js（内嵌 `ming-library`）、Web Crypto API | 提供书库筛选、流式二进制上传（`binary-upload.ts`）、双引擎阅读与离线进度队列、两层明式三维书楼漫游，以及个人秘阁浏览器端 `HKDF-SHA256` + `1 MiB AES-256-GCM` 分块加解密 |
| **在线服务进程（`profile: api`）** | Java 21、Spring Boot、Spring Security、Spring Session JDBC、jOOQ、Flyway | 同源托管编译后的前端静态资源与 `/api/v1/*` 全部 **46 个业务 Controller（184 条 HTTP 路由）**；负责会话鉴权、CSRF 校验、RBAC 权限判定、流式上传暂存、封面/分片流输出及文件变更预览签发 |
| **后台任务进程（`profile: worker`）** | 与 `api` 共用同一份代码与 JAR，关闭外部 Web 流量入口 | 消费数据库任务队列与 Spring Batch 作业：执行 NAS 书库增量/全量扫描、物理文件重命名、EPUB/PDF 元数据写回、历史版本备份、回收站移入/还原/物理清理及超时上传会话回收 |
| **持久化与存储层** | PostgreSQL 18、应用私有卷 `/var/lib/humite`、NAS 挂载 `/library/main`、`tmpfs /tmp/humite` | PostgreSQL 维护全部编目、权限、乐观锁版本、文件租约与队列状态；原始书籍留在 NAS 书库；密钥、字体、离线文章与秘阁密文留在应用私有卷 |

## 二、Spring Security 六阶段纵深防御链路

前端路由隐藏（如 `ProtectedShell` 或管理菜单折叠）仅用于界面引导，**绝不作为安全边界**。任何进入 `/api/v1/*` 的 HTTP 请求都必须依次穿过服务端六道安全关卡：

![Humite 服务端六阶段安全拦截与鉴权管道](/humite-assets/diagrams/security-chain.svg)

1. **阶段 1：同源会话提取（`HUMITE_SESSION`）**
   - 采用 `Spring Session JDBC` 持久化于 `spring_session` / `spring_session_attributes` 表，不签发无状态长期 JWT。
   - Cookie 默认属性为 `HttpOnly=true`、`SameSite=Strict`、有效期 `30 天`（生产 HTTPS 环境开启 `Secure=true`）。
2. **阶段 2：会话吊销即时核验（`SessionRevocation`）**
   - 比对 `session_revocation` 表中的单会话吊销记录与用户级全量吊销时间戳；一旦管理员踢下线、用户修改密码或重置凭据，旧 Cookie 在下一毫秒请求时即被拒绝（`401`）。
3. **阶段 3：写操作 CSRF 双重提交校验（`SpaCsrfTokenRequestHandler`）**
   - 所有 `POST` / `PUT` / `PATCH` / `DELETE` 请求必须携带与同源 `XSRF-TOKEN` Cookie 匹配的 `X-XSRF-TOKEN` 请求头；跨站伪造请求在进入业务代码前即返回 `403`。
4. **阶段 4：接口级 RBAC 权限矩阵（`ApiPermissionPolicy`）**
   - 结合 `SecurityConfig` 端点规则与数据库中动态可调的 `role_permission_policy`（60 项权限码），校验当前用户的角色（`OWNER` / `ADMIN` / `MEMBER`）是否具备该接口所需权限，并对 Owner 专属能力执行硬编码兜底保护。
5. **阶段 5：秘阁会话级 TOTP 时间窗门禁（仅 `/api/v1/vault/*`）**
   - 即便拥有有效 `HUMITE_SESSION`，访问秘阁主密钥或密文对象前仍须核验当前会话内的 TOTP 二次验证状态（单次验证开启 **5 分钟**活动窗口，前台每 60 秒续期，切后台或调 `/lock` 立即归零）。
6. **阶段 6：领域层资源归属与乐观锁校验**
   - 业务服务层核验资源 `user_id` 归属（例如任何管理员均无法通过 API 读取其他成员的私有批注、随笔、私有书单、私有选集或秘阁对象），并对状态变更校验 `revision` 版本号防止并发覆盖。

### 附加网络与解析安全护栏

- **文钞馆防 SSRF**：网页 URL 抓取器在建立连接与每次重定向前解析目标域名 IP，严格拦截回环地址（`127.0.0.0/8`、`::1`）、私网网段（`10/8`、`172.16/12`、`192.168/16`）、链路本地地址（`169.254.0.0/16`）及非 `http/https` 协议，并对抓取下来的 HTML 做服务端白名单净化。
- **路径穿越与符号链接防护（`PathPolicy`）**：所有物理书库路径均执行规范化（canonicalization）与根路径包含性校验，拒绝 `..` 路径逃逸与指向书库外部的软硬链接。
- **采样体积上限**：EPUB 解包与 PDF 文本采样限制在有界内存与 `/tmp/humite` 配额内，防范压缩炸弹（Zip Bomb）耗尽宿主内存。

## 三、受控物理文件事务引擎

由于 NAS 文件系统本身不支持跨 PostgreSQL 的分布式 ACID 事务，Humite 为所有会改动原始藏书文件的操作（重命名、元数据写回原书、移入回收站、从回收站恢复、历史版本回滚）设计了 **「预览指纹锁 + 幂等入队 + 租约执行 + 历史副本」** 四步协议：

![受控物理文件操作两阶段预览与 Worker 租约执行时序图](/humite-assets/diagrams/file-ops-sequence.svg)

1. **只读预览与冲突探针（`POST /api/v1/file-operations/preview`）**
   - 校验源文件当前物理 SHA-256 指纹是否与调用方传入的 `expectedFingerprint` 一致，检查目标路径重名冲突、父目录可写性与剩余磁盘空间。
   - 生成有效期 **5 分钟** 的一次性预览记录（`file_operation_previews`），返回 `previewToken`、警告与冲突列表。
2. **幂等提交入队（`POST /api/v1/file-operations`）**
   - 客户端必须附带请求头 `Idempotency-Key` 提交 `previewToken` 与 `expectedFingerprint`；同一操作人重复提交相同幂等键不会产生重复任务。
3. **30 秒排他文件租约（`file_leases`）**
   - Worker 领取 `PENDING` 任务后，先在 `file_leases` 表对目标 `book_file_id` 申请 **30 秒可续期排他租约**，并二次复核磁盘文件的实时 SHA-256 指纹，杜绝预览后文件被外部工具静默改写却仍被覆盖。
4. **先留底、后原子替换**
   - 执行元数据写回原书前，Worker 先将修改前的原始文件完整备份至 `.humite-versions/` 并登记 `file_versions`；新文件在临时区生成并重新计算 SHA-256 校验通过后，再执行原子替换并同步更新数据库指纹与书目修订号（`humite_bump_catalog_revision`）。

## 四、三大核心领域状态机

系统关键异步与安全生命周期均由显式有限状态机驱动，严禁跨阶段非法跃迁：

![Humite 流式上传会话、受控文件任务与秘阁会话三大核心状态机](/humite-assets/diagrams/state-machines.svg)

1. **流式图书上传会话（`book_uploads`）**
   - `CREATED`（建立上传会话）→ `UPLOADING` / `UPLOADED`（`PUT /content` 流式接收至 `.humite-staging` 并计算 SHA-256）→ `PARSED` / `READY`（提取内嵌元数据与封面，可反复执行外部书源匹配、AI 补全与手工修订）→ `COMMITTED`（原子认领 `humite_claim_book_content` 迁入正式书库目录并生成 `books` / `book_files`）。
   - 任意未提交状态均可主动 `DELETE` 转为 `CANCELLED`，或超过 `24h` 未活动转为 `EXPIRED` 并回收暂存文件。
2. **异步受控文件任务（`file_operations`）**
   - `PREVIEWED`（5 分钟预览有效窗）→ `PENDING`（幂等入队）→ `RUNNING`（Worker 持有 30 秒 `file_leases` 执行 I/O 并汇报 `stage`）→ 终态 `SUCCEEDED` 或 `FAILED`（保留精确 `errorCode` 供排查重试）。
3. **个人秘阁会话门禁（`personal_vault` + 会话窗口）**
   - `UNINITIALIZED`（未建库）→ 绑定 TOTP 后初始化 `v3 two-factor` 服务端信封（存量 v1/v2 处于 `LEGACY_MIGRATION_REQUIRED` 直至调用 `/vault/key/migrate`）→ 默认 `LOCKED`（零明文主密钥驻留）→ `POST /auth/two-factor/verify` 进入 `UNLOCKED (5m TTL)`（前台每 60s `/renew`，标签页隐藏或调用 `/lock` 立即回到 `LOCKED`）。
