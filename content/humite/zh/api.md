---
title: HTTP API 协议规范（研发文档）
description: Humite v1.0.0 研发接口协议总纲：详解同源会话 Cookie、双提交 CSRF 握手、全栈双语请求解析（X-Humite-Locale）、登录与加密书库 2FA 挑战协议、乐观锁 revision、NDJSON 流式传输与 RFC 9457 错误码。
---

本页属于**研发文档**，定义 Humite 后端 REST 与流式接口的统一传输协议、会话握手、多语言协商、并发控制与错误结构。全量 **204 条业务接口路径** 请查阅 [HTTP 接口全量清单](api-endpoints.md)，**62 项细粒度权限码** 请查阅 [RBAC 权限码目录](permissions.md)，机器可读 OpenAPI 3.1 描述文件位于 `/humite-assets/openapi/humite-api.yaml`。

![Humite HTTP 接口全景架构图](/humite-assets/diagrams/api-panorama.svg)

## 一、基础路由前缀、媒体类型与多语言协商

- **业务接口统一前缀**：除公开爬虫协议 `/robots.txt` 与运维探针 `/actuator/**` 外，所有业务端点均挂载于 `/api/v1/` 命名空间下。
- **请求与响应编码**：
  - 常规 JSON 请求与响应：`application/json; charset=utf-8`。
  - 异常响应统一负载：`application/problem+json`（遵循 RFC 9457 标准，错误提示正文随请求语种自动本地化）。
  - 网页文章抓取与批量导入实时事件流：`application/x-ndjson`（Newline Delimited JSON，每行一条独立事件 JSON）。
  - 封面裁剪上传：`image/webp`（或 `multipart/form-data` / 原始二进制流，上限 `20 MiB`）。
  - 书籍正文与字体字节流：支持标准 `Range: bytes=<start>-<end>` 请求头并返回 `206 Partial Content`。
- **请求语种解析优先级（`RequestLocaleResolver`）**：
  服务端 `HumiteLocaleFilter` 按以下顺序决定响应与错误提示语种（支持规范标签 `zh-CN` 与 `en`）：
  1. 已登录用户的持久化偏好 `app_users.preferred_language`（通过 `PUT /api/v1/auth/preferences` 更新）；
  2. 显式请求头 `X-Humite-Locale: zh-CN | en`（适用于未登录访客手动切换语言）；
  3. 浏览器标准 `Accept-Language` 质量权重匹配；
  4. 站点级默认语言 `site_settings.default_language`；
  5. 兜底默认值 `zh-CN`。

## 二、同源会话认证与双提交 CSRF 握手协议

### 1. 会话 Cookie 契约（`HUMITE_SESSION`）
- 认证成功后，服务端通过 Spring Session JDBC 创建持久化会话并下发名为 `HUMITE_SESSION` 的 `HttpOnly`、`SameSite=Strict`、`Max-Age=30d` 会话 Cookie（当环境变量 `HUMITE_COOKIE_SECURE=true` 时附加 `Secure` 标记）。
- 会话最大有效时长受 `/api/v1/users/session-policy` 动态控制（区间 `5–43200` 分钟）；调用 `POST /api/v1/users/{id}/sessions/revoke` 或修改角色时，客户端通过 `/api/v1/auth/session-status` 感知吊销信号，先冲刷本地未同步的阅读进度队列再安全退出。

### 2. CSRF 令牌获取与写请求携带规则
所有变更服务端状态的请求（`POST`、`PUT`、`PATCH`、`DELETE`）均受双提交 CSRF 机制保护：
1. 客户端初始化时调用 `GET /api/v1/auth/csrf`，服务端下发非 `HttpOnly` 的 `XSRF-TOKEN` Cookie（`Path=/`）并在响应体返回当前令牌值。
2. 发起任意写请求时，客户端必须读取 `XSRF-TOKEN` 并在 HTTP 请求头中附带完全一致的 `X-XSRF-TOKEN` 字段；缺失或不匹配将直接返回本地化的 `403 Forbidden`。

## 三、登录两步验证（`V11`）与加密书库解锁协议

系统内置两套共用底层 TOTP 凭据但作用域相互独立的二次验证协议（绑定时一次性生成 **10 组** 32 位十六进制备用恢复码，并在 5 分钟窗口内限制最多 8 次尝试防暴力破解）：

### 1. 登录期二次验证（`/api/v1/auth/login/two-factor/**`）
当 `security_settings.login_two_factor_enabled = true` 时：
- `POST /api/v1/auth/login` 校验用户名密码通过后，不直接签发完整业务权限，而是返回需要二次验证的挑战状态（区分已绑定验证器与未绑定首次引导两种分支）。
- **已绑定账户**：调用 `POST /api/v1/auth/login/two-factor/verify` 提交 6 位 TOTP 动态码（`recovery=false`）或 32 位十六进制备用恢复码（`recovery=true`），验证通过后升级为完整已登录会话。
- **未绑定账户首次引导**：调用 `POST /api/v1/auth/login/two-factor/enrollment` 获取 10 分钟有效期的绑定会话与 TOTP 密钥 URI → 扫码后调用 `POST /api/v1/auth/login/two-factor/confirm` 校验首个 6 位验证码并一次性返回 **10 组**备用恢复码；放弃登录可调用 `POST /api/v1/auth/login/two-factor/cancel` 销毁半登录态。

### 2. 加密书库独立解锁窗口（`/api/v1/auth/two-factor/**` 与 `/api/v1/vault/**`）
- 即使已完成账号登录，进入 `/vault` 访问加密书库对象前仍须调用 `POST /api/v1/auth/two-factor/verify` 开启 **5 分钟滑动解锁窗口**（会话授权绑定 `userId | credentialVersion | policyRevision | expiry` 四元组，重绑设备或修改策略立即令旧窗口失效），随后调用 `POST /api/v1/vault/key/open` 获取解封后的 32 字节用户主密钥材料。
- 阅读期间前端每 60 秒调用 `POST /api/v1/auth/two-factor/renew` 续期；一旦用户点击锁定、切换标签页或离开路由，立即调用 `POST /api/v1/auth/two-factor/lock` 在服务端提前作废窗口，并清零浏览器内存密钥。

## 四、乐观并发控制（`revision`）与受控文件两阶段提交

### 1. 配置与元数据乐观锁
- 系统设置端点（如 `PUT /api/v1/role-permissions`、`PUT /api/v1/users/security-settings`、`PUT /api/v1/users/login-two-factor-policy`、`PUT /api/v1/site-settings`、`PATCH /api/v1/books/{id}/metadata`）在读取响应中均返回整数 `revision`。
- 客户端提交修改时必须原样回传刚才读到的 `revision`；若期间已被另一位管理员先行修改，服务端拒绝覆盖并返回 `409 Conflict`。

### 2. 受控物理文件操作两阶段协议
- 严禁客户端直接请求修改物理文件名或删除文件。必须先调用 `POST /api/v1/file-operations/preview` 获取包含源文件 SHA-256 指纹与冲突检查结果的 `previewToken`（有效期 5 分钟），再将该令牌传入 `POST /api/v1/file-operations` 异步提交给 `worker` 执行。

## 五、AI 辅助接口能力边界说明

- `POST /api/v1/ai/book-classification`：基于书目信息生成 Thema 1.6 学科分类推荐。
- `POST /api/v1/ai/metadata-terms`：生成图书标签、内容简介或作者介绍建议。
- `POST /api/v1/ai/book-knowledge` 与 `POST /api/v1/knowledge/books/{bookId}/generate`：抽取书籍核心知识点与原文引证句。
- `POST /api/v1/ai/assistance`：支持阅读批注草稿润色整理（`NOTE_DRAFT`）与长篇随笔写作辅助；为保护版权边界与系统确定性，**自由开放式全书问答模式（`BOOK`）在服务端明确停用并返回 `410 Gone`（错误码 `BOOK_AI_DISABLED`）**。

## 六、RFC 9457 标准错误响应与常见业务错误码

所有非 `2xx` 响应均包含 `type`、`title`、`status`、`detail`（已按请求语种本地化）、`instance` 以及稳定业务扩展错误码 `code`（响应头附带 `X-Request-ID` 便于检索服务端日志）：

```json
{
  "type": "urn:humite:error:REVISION_CONFLICT",
  "title": "Conflict",
  "status": 409,
  "detail": "Configuration revision mismatch; reload and retry.",
  "code": "REVISION_CONFLICT"
}
```

| HTTP 状态码 | 典型业务错误场景 | 客户端处理建议 |
| --- | --- | --- |
| `400 Bad Request` | 参数格式不合法、密码不满足复杂度策略、不支持的文件扩展名或非 HTTPS 剪藏地址 | 高亮对应表单字段展示后端返回的本地化校验提示 |
| `401 Unauthorized` | 会话未登录、已超时过期或已被管理员强制踢下线 | 先暂存本地阅读进度草稿，再跳转至 `/login` |
| `403 Forbidden` | 缺失 `X-XSRF-TOKEN`、当前角色缺少对应 RBAC 权限码、处于强制改密态或加密书库解锁窗口已过期 | 若为 CSRF 失效自动重刷 `/api/v1/auth/csrf`；若为加密书库过期弹出 2FA 解锁框 |
| `404 Not Found` | 目标书籍、草稿、文章、书单不存在，或属于其他用户的私有资源（防枚举统一隐藏） | 展示资源不存在空状态并提供返回列表入口 |
| `409 Conflict` | `revision` 乐观锁冲突、上传文件 SHA-256 重复、预览指纹已漂移或存在活跃阅读文件租约 | 重新拉取最新状态或重新生成 5 分钟变更预览 |
| `410 Gone` | 5 分钟文件预览令牌已过期，或调用了已禁用的 `BOOK` 自由问答模式（`BOOK_AI_DISABLED`） | 重新发起预览请求 |
| `413 Payload Too Large` | 超过上传大小限制（书籍 `> 2 GiB`、加密书库 `> 100 MB`、字体 `> 25 MB`、封面 `> 20 MiB`、手动文章单图 `> 5 MB`） | 拦截提示体积上限 |
| `429 Too Many Requests` | 登录密码/2FA 连续试错触发限流（5 分钟 8 次），或上游 GitHub Release API 触发速率限制 | 按返回的冷却时间延迟重试 |
