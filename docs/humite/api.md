---
title: API 参考
description: 全面详解 Humite HTTP API 协议规范：会话认证、CSRF 握手、乐观锁并发、RFC 9457 错误结构、11 大业务域与核心交互时序。
---

# API 参考

Humite 所有业务 HTTP 接口统一挂载在基础路径 `/api/v1` 下。常规请求与响应体采用 UTF-8 `application/json`；书籍上传、字体上传、封面上传及秘阁分块上传采用流式二进制字节流（`application/octet-stream` 或 `multipart/form-data`）；在线阅读支持标准 HTTP `Range` 分片字节流。

服务端当前共有 **48 个 Web 控制器类**：其中 **46 个业务 Controller 暴露 184 条 HTTP 路由**（完整逐条方法与路径见[HTTP 接口清单](api-endpoints.md)），外加 `SpaForwardController`（32 条前端路由回退）与全局异常处理器 `ApiExceptionHandler`。

![Humite HTTP API 11 大领域控制器全景图](/humite-assets/diagrams/api-panorama.svg)

## 一、认证、CSRF 双重提交与并发控制

### 1. 同源会话认证（`HUMITE_SESSION`）

- Humite **不使用无状态 JWT 或静态 API Key**，所有客户端均通过服务端持久化的会话 Cookie `HUMITE_SESSION`（`HttpOnly=true, SameSite=Strict, Max-Age=2592000`）维持认证态。
- 浏览器端 `fetch` / `XMLHttpRequest` 请求须保持同源并携带 `credentials: 'include'`。
- **核心认证链路**：
  - `GET /api/v1/auth/setup-status`：查询实例是否已完成首次初始化。
  - `POST /api/v1/auth/setup`：创建唯一 `OWNER` 账户（仅在未初始化且来自受信本机/局域网时允许调用一次）。
  - `POST /api/v1/auth/login`：提交 `{"username","password"}` 建立会话。
  - `GET /api/v1/auth/session` 与 `GET /api/v1/auth/permissions`：拉取当前登录账户信息与生效的权限码集合。
  - `POST /api/v1/auth/logout`：销毁当前服务端会话。

### 2. CSRF 写请求握手规范

所有状态变更请求（`POST` / `PUT` / `PATCH` / `DELETE`）均受 Spring Security `SpaCsrfTokenRequestHandler` 保护：

1. 客户端首次发写请求前（以及每次登录、退出导致会话切换后），先调用 `GET /api/v1/auth/csrf`。
2. 从当前 Cookie Jar 中读取服务端种下的 **`XSRF-TOKEN` 原始未掩码值**，并在后续写请求中填入请求头 `X-XSRF-TOKEN: <cookie-raw-value>`。
   > **实现注意**：Spring 6 SPA CSRF 处理器在响应 JSON 体中返回的 token 可能经过 XOR 掩码处理，外部脚本或自动化测试客户端应优先读取 `XSRF-TOKEN` Cookie 原值回传至 `X-XSRF-TOKEN` 请求头。

### 3. 乐观并发控制（`revision`）与幂等键（`Idempotency-Key`）

- **乐观锁 `revision`**：书籍编目、文章正文、主题书单、角色权限策略、站点设置、阅读位置及秘阁状态均携带单调递增的 `revision` 字段。写请求提交旧 `revision` 时服务端拒绝覆盖并返回 `409 Conflict`；客户端应重新拉取最新资源、合并用户修改后再重试。
- **操作幂等键 `Idempotency-Key`**：提交异步受控文件任务（`POST /api/v1/file-operations`）时必须在请求头携带唯一 `Idempotency-Key`（UUID）。服务端按 `(operator_id, idempotency_key)` 绑定同一预览令牌与文件指纹，防止网络抖动重试触发重复改名或重复写回。

## 二、统一错误响应格式（RFC 9457 `ProblemDetail`）

业务校验失败、权限不足或并发冲突统一返回 `Content-Type: application/problem+json`：

```json
{
  "type": "urn:humite:error:REVISION_CONFLICT",
  "title": "Conflict",
  "status": 409,
  "detail": "Resource revision does not match current state.",
  "code": "REVISION_CONFLICT",
  "traceId": "8f3c9b12a4e04d71"
}
```

- **客户端分支准则**：前端与调用方必须依据稳定的机器可读字段 `status` + `code` 执行分支逻辑，切勿对人类可读的 `detail` 文本做正则匹配。
- **安全兜底**：对于未预期的 `5xx` 内部异常，`ApiExceptionHandler` 自动隐藏底层堆栈与 SQL 细节，仅返回通用提示与 `traceId`（同时写入响应头 `X-Request-ID`）供后台日志检索。

## 三、11 大接口领域分组总览

| 领域分组 | 典型路径前缀 | 权限与可见性规则 |
| --- | --- | --- |
| **1. 初始化、认证与二次验证** | `/auth/*`、`/auth/two-factor/*` | 登录/找回公开；改密/资料需登录；TOTP 绑定、5 分钟验证窗（`/verify`、`/renew`、`/lock`、`/reset`）绑定当前会话 |
| **2. 用户、会话与角色权限** | `/users/*`、`/role-permissions`、`/sessions/*`、`/audit-events` | `settings.users.*`、`settings.sessions.*`、`settings.logs.view`；角色矩阵调整与修改 Owner 仅限 `OWNER` |
| **3. 公开陈列与发现目录** | `/display-books/*`、`/categories`、`/booklists` | 未登录访客仅能读取管理员授权公开的书目与公开书单；写操作一律要求登录与对应权限 |
| **4. 馆藏核心目录与在线阅读** | `/books/*` | 需要 `library.view` / `reader.read` / `library.download`；支持封面获取、元数据编辑、EPUB/PDF `Range` 流与阅读进度/时长上报 |
| **5. 流式上传与智能编目工作台** | `/book-uploads/*` | 需要 `library.upload`（默认 `OWNER/ADMIN`）；涵盖预检、二进制流接收、外部书源检索、AI 匹配、封面替换与原子入库提交 |
| **6. 书库巡检、文件任务与回收站** | `/library-roots/*`、`/file-operations/*`、`/recycle-bin/*` | 书库扫描与任务监控需管理员权限；回收站永久物理销毁（`purge`）仅限 `OWNER` |
| **7. 高亮批注、书评与读书随笔** | `/annotations/*`、`/reading-posts/*`、`/reading-overview`、`/reading-stats` | 严格按当前登录账户 `user_id` 私有隔离，跨账户不可读写 |
| **8. 文钞馆与文章选集** | `/articles/*`、`/article-collections/*` | 登录成员可读并维护个人选集/阅读进度；网页 URL 防 SSRF 抓取与正文修改需 `articles.edit` |
| **9. 个人加密秘阁（Vault v3）** | `/vault/*` | 需具备 `vault.*` 权限**且**当前会话处于 TOTP 解锁有效期内；服务端仅收发密文信封与 `1 MiB` 密文分块（`Cache-Control: no-store`） |
| **10. 学脉图与规范词表** | `/knowledge/*`、`/metadata-terms/*`、`/ai/*` | 浏览学脉图需 `knowledge.view`；触发正文采样提取草稿与 AI 分类建议需 `knowledge.generate` / `library.edit` |
| **11. 站点与外部服务配置** | `/site-settings`、`/security-settings`、`/reader-fonts/*`、`/metadata-providers/*`、`/mail/*` | 自定义阅读字体上限 `25 MiB`；站点个性化、安全策略与 SMTP 测试仅限 `OWNER` |

> **AI 接口特别边界**：`POST /api/v1/ai/assistance` 仅面向非书籍类辅助场景；若传入 `sourceType = "BOOK"`，服务端固定返回 `410 Gone`（`code: "BOOK_AI_DISABLED"`）。书籍编目与知识提取请使用 `/book-uploads/{id}/ai-match`、`/ai/book-classification` 与 `/ai/book-knowledge`。

## 四、四大核心业务接口调用时序

1. **流式图书上传与入库闭环**
   - `POST /api/v1/book-uploads/precheck`（校验批量文件数 `<= 20`、单文件 `<= 2 GiB` 与格式后缀）→ 逐文件 `POST /api/v1/book-uploads` 创建会话 → `PUT /api/v1/book-uploads/{id}/content` 流式上传原始字节（切勿对同一 `uploadId` 并发 `PUT`）→ 可选调用 `POST /{id}/metadata-candidates` 或 `POST /{id}/ai-match` 并通过 `PATCH /{id}/metadata` 修订编目、上传/挑选封面 → `POST /api/v1/book-uploads/{id}/commit` 原子认领 SHA-256 入库（放弃则 `DELETE /{id}`）。
2. **受控物理文件变更两阶段提交**
   - `POST /api/v1/file-operations/preview`（传入 `bookFileId`、操作类型、`expectedFingerprint` 与目标参数，获取 5 分钟有效 `previewToken` 及冲突/空间检查结果）→ 确认零阻断冲突后携带 `Idempotency-Key` 调用 `POST /api/v1/file-operations` 入队 → 轮询 `GET /api/v1/file-operations/{id}` 直至 `status` 收敛为 `SUCCEEDED` 或 `FAILED`。
3. **秘阁 v3 二次验证解封与分块上传**
   - 先调用 `POST /api/v1/auth/two-factor/verify` 通过 6 位 TOTP 开启会话 5 分钟窗口（阅读期间每 60 秒调用 `/renew` 续期，离开页面调用 `/lock` 立即关闭）→ 调用 `POST /api/v1/vault/key/open` 获取解封后的 32 字节主密钥（存量 v1/v2 若返回 `409 VAULT_LEGACY_KEY_REQUIRED`，则在原浏览器调用 `POST /api/v1/vault/key/migrate` 升级）→ 浏览器使用 Web Crypto `HKDF-SHA256` 派生单书密钥并按 `1 MiB` 切分 `AES-256-GCM` 密文块，依次通过 `/api/v1/vault/objects` 创建对象、逐块上传密文并完成提交。
4. **分页参数约定**
   - 不同业务域采用最契合其访问模型的分页参数：大目录游标流使用 `cursor` + `limit`，管理后台日志与文件任务列表使用 `page` + `pageSize`。调用具体端点前请以[接口清单](api-endpoints.md)及对应 Controller 参数签名为准。

## 五、OpenAPI 规范文件与生成客户端

<a href="/humite-assets/openapi/humite-api.yaml" download>下载 OpenAPI 3 规范文件（humite-api.yaml）</a>

- 仓库内的 `docs/openapi/humite-api.yaml`（定义 108 个核心路径键）用于通过 `pnpm generate:client` 自动生成 `apps/web/src/generated/humite-api` TypeScript 客户端。
- 新增的文钞馆流式编辑、秘阁分块传输与会话治理等部分路由由 `apps/web/src/api/client.ts`、`apps/web/src/api/binary-upload.ts` 及各模块 `features/*/api.ts` 直接封装调用；查阅服务端**全量 184 条真实运行时路由**请以自动扫描源码生成的[HTTP 接口清单](api-endpoints.md)为准。
