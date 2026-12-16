---
title: REST API 协议、鉴权、CSRF 与错误码规范
description: Humite v1.0.0（015539f）HTTP 接口层总纲：详解 42 个控制层组件与 221 条 OpenAPI 3.1 接口全景、会话 Cookie 与双提交 CSRF 协议、Idempotency-Key 幂等保护、双语请求头与 RFC 9457 Problem Details 错误响应契约。
---

Humite 后端所有业务接口统一挂载于同源前缀 **`/api/v1`** 下，并维护完整的 **OpenAPI `3.1.0`** 机器可读规范文件（可从本站直接下载 [`/humite-assets/openapi/humite-api.yaml`](/humite-assets/openapi/humite-api.yaml)）。

## 一、42 控制层组件与 221 条 OpenAPI 端点全景图

在 **Humite `v1.0.0`（`015539f`）** 中，后端 HTTP 层由 **41 个业务 `@RestController`**（覆盖 **175 个 URL 路径、221 条 OpenAPI HTTP 操作**）、**1 个前端深链转发控制器 `SpaForwardController`**（转发 39 条 SPA 路由）以及全局异常切面 **`ApiExceptionHandler`** 组成：

![Humite v1.0 全量 42 控制层组件与 221 条业务接口全景图](/humite-assets/diagrams/api-panorama.svg)

## 二、认证会话、双提交 CSRF 与幂等键协议

### 1. 会话 Cookie（`HUMITE_SESSION`）
- 调用 `POST /api/v1/auth/login`（若开启全站登录 2FA 则继续完成 `POST /api/v1/auth/login/two-factor/verify`）成功后，服务端通过 `Set-Cookie` 下发 `HUMITE_SESSION`：
  - 属性：`HttpOnly; SameSite=Strict; Path=/`（当 `HUMITE_COOKIE_SECURE=true` 时附加 `Secure`）。
  - 持久化：存储于 PostgreSQL `spring_session` 表，支持跨容器重启保持会话，并受 `security_settings.max_session_minutes` 与 `session_revocation` 实时约束。

### 2. 双提交 Cookie CSRF 防护（`X-XSRF-TOKEN`）
- 所有状态变更方法（`POST`、`PUT`、`PATCH`、`DELETE`）强制启用 CSRF 校验。
- 调用方先请求 `GET /api/v1/auth/csrf`（或直接读取浏览器同源可读 Cookie `XSRF-TOKEN`），随后在写请求头中携带：
  ```http
  X-XSRF-TOKEN: <csrf-token-value>
  ```

### 3. 写操作幂等键（`Idempotency-Key`）与乐观并发锁（`revision`）
- **上传与物理文件事务幂等保护**：创建上传会话、提交确认入库、发起整馆导入导出任务及确认物理文件操作时，支持并推荐传入唯一请求幂等头 `Idempotency-Key: <uuid>`，防止弱网重试导致重复入库或重复搬移文件。
- **配置与集合修改乐观锁**：更新 `site_settings`、`security_settings`、`role_permission_policy`、`ai_settings`、`advanced_settings`、`booklists` 等资源时，请求体须携带先前读取到的 `revision` 整数；若期间已被他人修改，服务端立即拒绝并返回 `409 Conflict`。

## 三、多格式内容协商与流式传输约定

| 交互场景 | 请求 / 响应 `Content-Type` | 关键协议特性 |
| --- | --- | --- |
| **常规业务读写** | `application/json` | UTF-8 JSON 编码，时间字段统一采用 ISO-8601 UTC（`2026-12-15T21:30:39Z`） |
| **电子书在线流式阅读** | `application/epub+zip`、`application/pdf` 等 | `GET /api/v1/books/{bookId}/content` 原生支持 `Range: bytes=start-end` 与 **`206 Partial Content`** 分片加载 |
| **流式上传与密文分块** | `application/octet-stream` / `multipart/form-data` | `PUT /api/v1/book-uploads/{id}/content` 与 `PUT /api/v1/vault/objects/{id}/chunks/{index}` 直写二进制字节流 |
| **AI 实时流式输出** | `application/x-ndjson` / `text/event-stream` | 逐行流式推送增量生成片段，降低长文本首字延迟 |
| **批注四格式导出** | `.docx` / `.xlsx` / `.md` / `.csv` 对应 MIME | `GET /api/v1/annotations/books/{bookId}/export/{format}` 附带 `Content-Disposition: attachment` |

## 四、全栈双语请求头与 RFC 9457 错误响应契约

客户端可通过 `X-Humite-Locale: zh-CN` 或 `X-Humite-Locale: en`（以及标准 `Accept-Language`）指定响应语言。当发生任何校验、鉴权或业务冲突错误时，服务端严格遵循 **RFC 9457 Problem Details for HTTP APIs**（`Content-Type: application/problem+json`）返回结构化诊断体：

```json
{
  "type": "urn:humite:error:auth_required",
  "title": "未登录",
  "status": 401,
  "detail": "请先登录。",
  "code": "AUTH_REQUIRED",
  "traceId": "26b025cc-d0db-413b-9b63-c03161c824ca"
}
```

常见高频 HTTP 状态码与业务 `code` 对照：

| HTTP 状态码 | 典型机器错误码（`code`） | 触发原因与前端处理策略 |
| --- | --- | --- |
| `400 Bad Request` | `VALIDATION_ERROR` / `INVALID_FORMAT` | 参数校验失败、不支持的电子书格式或损坏的压缩归档 |
| `401 Unauthorized` | `AUTH_REQUIRED` / `TWO_FACTOR_REQUIRED` | 未登录、会话已过期被吊销，或加密书库 5 分钟解锁窗口已关闭 |
| `403 Forbidden` | `ACCESS_DENIED` / `CSRF_INVALID` / `MUST_CHANGE_PASSWORD` | 缺少对应 RBAC 权限码、CSRF 令牌缺失不匹配，或处于临时密码强制改密态 |
| `404 Not Found` | `RESOURCE_NOT_FOUND` | 目标书籍、文章、草稿或他人私有资源不存在（防枚举统一返回 404） |
| `409 Conflict` | `REVISION_CONFLICT` / `DUPLICATE_BOOK` / `FILE_LEASE_CONFLICT` | 乐观锁版本过期、重复文件指纹，或目标文件正被在线阅读租约占用 |
| `410 Gone` | `ASSISTANCE_GONE` / `UPLOAD_EXPIRED` | 已停用的旧入口，或上传暂存草稿/文件预览令牌已超时失效 |
| `413 Payload Too Large` | `FILE_TOO_LARGE` | 超过 `#advanced` 中设定的单书、封面或字体最大字节配额 |
| `429 Too Many Requests` | `RATE_LIMITED` | 登录密码或 2FA 动态码连续输错触发防暴力破解冷却限流 |
| `503 Service Unavailable` | `SETUP_REQUIRED` / `AI_UNAVAILABLE` | 站点尚未完成 `/setup` 初始化，或外部 AI 服务未启用/连接超时 |

下一章按 19 个 OpenAPI 业务标签完整列出全部 221 条接口路径与摘要：[OpenAPI 全量业务端点字典（221 条）](api-endpoints.md)。
