---
title: HTTP 接口全量清单（研发文档）
description: 基于 Humite v1.0.0（commit 9baa438）源码静态提取的 46 个业务 Controller、204 条 HTTP 接口与 43 条 SPA 前端转发路由完整索引。
---

本页属于**研发文档**，面向前后端联调、自动化集成与安全审计人员，直接由 Humite `v1.0.0`（`9baa438`）后端源码静态解析生成，完整列出 **46 个业务 REST 控制器（共 204 条 HTTP 路由）** 与 **`SpaForwardController` 的 43 条前端深链转发路由**。

![Humite HTTP 接口全景架构图](/humite-assets/diagrams/api-panorama.svg)

## 全局契约说明

- **认证与 CSRF 防护**：所有接口默认运行在同源 `HttpOnly` Session Cookie 下；除显式放行的初始化/登录握手外，全部 `POST` / `PUT` / `PATCH` / `DELETE` 请求必须携带与 `XSRF-TOKEN` Cookie 匹配的 `X-XSRF-TOKEN` 请求头。
- **双重鉴权模型**：无 `@PreAuthorize` 注解的路由由 `SecurityConfig` 全局拦截链与业务层 `RolePermissionService` 细粒度权限码（共 62 项）联合校验；带 `@PreAuthorize` 的管理端路由额外执行方法级角色断言。
- **标准错误响应**：异常统一返回 RFC 9457 `application/problem+json` 结构，并在响应头附带 `X-Request-ID`。
- **OpenAPI 契约文件**：可下载静态归档 `/humite-assets/openapi/humite-api.yaml` 导入调试工具。

## 业务控制器路由总表（46 个控制器 · 204 条接口）

### `AiAssistanceController` · AI 服务与智能辅助

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `POST` | `/api/v1/ai/assistance` | `assist()` | `Session / SecurityConfig` |

### `AiAvailabilityController` · AI 服务与智能辅助

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `GET` | `/api/v1/ai/status` | `status()` | `isAuthenticated()` |

### `AiBookClassificationController` · AI 服务与智能辅助

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `POST` | `/api/v1/ai/book-classification` | `classify()` | `Session / SecurityConfig` |

### `AiBookKnowledgeController` · AI 服务与智能辅助

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `POST` | `/api/v1/ai/book-knowledge` | `generate()` | `Session / SecurityConfig` |

### `AiController` · AI 服务与智能辅助

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `GET` | `/api/v1/ai/providers` | `providers()` | `hasAnyRole('OWNER','ADMIN')` |
| `GET` | `/api/v1/ai/settings` | `settings()` | `hasAnyRole('OWNER','ADMIN')` |
| `POST` | `/api/v1/ai/test` | `test()` | `hasAnyRole('OWNER','ADMIN')` |
| `POST` | `/api/v1/ai/models` | `models()` | `hasAnyRole('OWNER','ADMIN')` |
| `PUT` | `/api/v1/ai/settings` | `update()` | `hasAnyRole('OWNER','ADMIN')` |

### `AiMetadataTermsController` · AI 服务与智能辅助

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `POST` | `/api/v1/ai/metadata-terms` | `generate()` | `Session / SecurityConfig` |

### `AnnotationController` · 阅读批注、导出与随笔

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `GET` | `/api/v1/annotations` | `list()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/annotations/books` | `listBooks()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/annotations/books/{bookId}/export/{format}` | `export()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/annotations` | `create()` | `Session / SecurityConfig` |
| `DELETE` | `/api/v1/annotations/{id}` | `delete()` | `Session / SecurityConfig` |

### `ReadingPostsController` · 阅读批注、导出与随笔

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `GET` | `/api/v1/reading-posts` | `mine()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/reading-posts/{kind}/{id}` | `get()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/reading-posts` | `create()` | `Session / SecurityConfig` |
| `PUT` | `/api/v1/reading-posts/{kind}/{id}` | `update()` | `Session / SecurityConfig` |

### `ArticleCollectionController` · 网页文章剪藏与文章合集

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `GET` | `/api/v1/article-collections` | `list()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/article-collections` | `create()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/article-collections/{id}` | `get()` | `Session / SecurityConfig` |
| `PUT` | `/api/v1/article-collections/{id}` | `update()` | `Session / SecurityConfig` |
| `DELETE` | `/api/v1/article-collections/{id}` | `delete()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/article-collections/{id}/articles` | `addArticles()` | `Session / SecurityConfig` |
| `DELETE` | `/api/v1/article-collections/{id}/articles/{articleId}` | `removeArticle()` | `Session / SecurityConfig` |
| `PUT` | `/api/v1/article-collections/{id}/order` | `reorder()` | `Session / SecurityConfig` |

### `ArticleController` · 网页文章剪藏与文章合集

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `GET` | `/api/v1/articles` | `list()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/articles/fetch` | `fetch()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/articles/fetch-stream` | `fetchStream()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/articles/batch-import` | `batchImport()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/articles/batch-import-stream` | `batchImportStream()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/articles/knowledge` | `knowledge()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/articles/{id}` | `get()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/articles` | `create()` | `Session / SecurityConfig` |
| `PUT` | `/api/v1/articles/{id}` | `update()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/articles/prepare` | `prepare()` | `hasAnyRole('OWNER','ADMIN')` |
| `DELETE` | `/api/v1/articles/{id}` | `delete()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/articles/{id}/reading` | `reading()` | `Session / SecurityConfig` |
| `PUT` | `/api/v1/articles/{id}/reading` | `reading()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/articles/{id}/knowledge` | `generate()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/articles/assets/{id}` | `image()` | `Session / SecurityConfig` |

### `ArticleNotesController` · 网页文章剪藏与文章合集

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `GET` | `/api/v1/articles/notes` | `notes()` | `Session / SecurityConfig` |

### `LoginLogController` · 登录安全审计日志

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `GET` | `/api/v1/users/login-logs` | `list()` | `hasAnyRole('OWNER','ADMIN')` |

### `AuthController` · 认证、会话、初始化与两步验证

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `GET` | `/api/v1/auth/csrf` | `csrf()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/auth/setup-status` | `setupStatus()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/auth/setup` | `setup()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/auth/login` | `login()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/auth/login/two-factor/verify` | `verifyTwoFactorLogin()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/auth/login/two-factor/enrollment` | `beginTwoFactorLoginEnrollment()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/auth/login/two-factor/confirm` | `confirmTwoFactorLoginEnrollment()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/auth/login/two-factor/cancel` | `cancelTwoFactorLogin()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/auth/session` | `session()` | `Session / SecurityConfig` |
| `PUT` | `/api/v1/auth/preferences` | `updatePreferences()` | `Session / SecurityConfig` |
| `PUT` | `/api/v1/auth/password` | `changePassword()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/auth/logout` | `logout()` | `Session / SecurityConfig` |

### `PasswordPolicyController` · 认证、会话、初始化与两步验证

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `GET` | `/api/v1/auth/password-policy` | `policy()` | `Session / SecurityConfig` |
| `PUT` | `/api/v1/users/password-policy` | `save()` | `hasRole('OWNER')` |

### `ProfileController` · 认证、会话、初始化与两步验证

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `PUT` | `/api/v1/auth/profile` | `update()` | `Session / SecurityConfig` |

### `RecoveryController` · 认证、会话、初始化与两步验证

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `GET` | `/api/v1/mail/settings` | `settings()` | `hasRole('OWNER')` |
| `PUT` | `/api/v1/mail/settings` | `save()` | `hasRole('OWNER')` |
| `POST` | `/api/v1/mail/test` | `test()` | `hasRole('OWNER')` |
| `GET` | `/api/v1/auth/recovery-email` | `email()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/auth/recovery-email` | `bind()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/auth/recovery/request` | `request()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/auth/recovery/verify` | `verify()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/auth/recovery/reset` | `reset()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/auth/recovery/options` | `options()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/auth/recovery/two-factor/reset` | `resetWithTwoFactor()` | `Session / SecurityConfig` |

### `RegistrationController` · 认证、会话、初始化与两步验证

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `GET` | `/api/v1/auth/registration-status` | `status()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/users/security-settings` | `settings()` | `hasAnyRole('OWNER','ADMIN')` |
| `PUT` | `/api/v1/users/security-settings` | `configure()` | `hasRole('OWNER')` |
| `POST` | `/api/v1/auth/register` | `register()` | `Session / SecurityConfig` |

### `RolePermissionController` · 认证、会话、初始化与两步验证

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `GET` | `/api/v1/auth/permissions` | `current()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/role-permissions` | `policy()` | `hasRole('OWNER')` |
| `GET` | `/api/v1/role-permissions/definitions` | `definitions()` | `hasRole('OWNER')` |
| `PUT` | `/api/v1/role-permissions` | `update()` | `hasRole('OWNER')` |

### `SessionLifecycleController` · 认证、会话、初始化与两步验证

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `GET` | `/api/v1/auth/session-status` | `status()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/users/active-sessions` | `active()` | `hasAnyRole('OWNER','ADMIN')` |
| `GET` | `/api/v1/users/session-policy` | `policy()` | `hasAnyRole('OWNER','ADMIN')` |
| `PUT` | `/api/v1/users/session-policy` | `save()` | `hasRole('OWNER')` |

### `TwoFactorController` · 认证、会话、初始化与两步验证

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `GET` | `/api/v1/users/vault-policy` | `policy()` | `hasAnyRole('OWNER','ADMIN')` |
| `PUT` | `/api/v1/users/vault-policy` | `policy()` | `hasRole('OWNER')` |
| `GET` | `/api/v1/users/login-two-factor-policy` | `loginPolicy()` | `hasAnyRole('OWNER','ADMIN')` |
| `PUT` | `/api/v1/users/login-two-factor-policy` | `loginPolicy()` | `hasRole('OWNER')` |
| `GET` | `/api/v1/auth/two-factor/status` | `status()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/auth/two-factor/enrollment` | `begin()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/auth/two-factor/confirm` | `confirm()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/auth/two-factor/verify` | `verify()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/auth/two-factor/lock` | `lock()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/auth/two-factor/renew` | `renew()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/auth/two-factor/reset` | `reset()` | `Session / SecurityConfig` |

### `BookController` · 馆藏书目、分类、封面与书单

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `GET` | `/api/v1/books` | `list()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/books/revision` | `revision()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/books/{id}` | `get()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/books/{id}/cover` | `cover()` | `Session / SecurityConfig` |

### `BooklistController` · 馆藏书目、分类、封面与书单

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `GET` | `/api/v1/booklists` | `list()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/booklists` | `create()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/booklists/{id}` | `get()` | `Session / SecurityConfig` |
| `PATCH` | `/api/v1/booklists/{id}` | `update()` | `Session / SecurityConfig` |
| `DELETE` | `/api/v1/booklists/{id}` | `delete()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/booklists/{id}/books` | `books()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/booklists/{id}/books` | `addBooks()` | `Session / SecurityConfig` |
| `DELETE` | `/api/v1/booklists/{id}/books/{bookId}` | `removeBook()` | `Session / SecurityConfig` |
| `PUT` | `/api/v1/booklists/{id}/order` | `reorder()` | `Session / SecurityConfig` |

### `CategoryController` · 馆藏书目、分类、封面与书单

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `GET` | `/api/v1/categories` | `list()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/categories` | `create()` | `hasAnyRole('OWNER','ADMIN')` |
| `GET` | `/api/v1/categories/{id}` | `get()` | `Session / SecurityConfig` |
| `PATCH` | `/api/v1/categories/{id}` | `update()` | `hasAnyRole('OWNER','ADMIN')` |
| `DELETE` | `/api/v1/categories/{id}` | `delete()` | `hasAnyRole('OWNER','ADMIN')` |
| `PUT` | `/api/v1/categories/order` | `reorder()` | `hasAnyRole('OWNER','ADMIN')` |
| `GET` | `/api/v1/categories/{id}/books` | `books()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/books/{bookId}/categories` | `categoriesForBook()` | `Session / SecurityConfig` |
| `PUT` | `/api/v1/books/{bookId}/categories` | `replaceBookCategories()` | `hasAnyRole('OWNER','ADMIN')` |

### `DisplayCatalogController` · 馆藏书目、分类、封面与书单

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `GET` | `/api/v1/display-books` | `list()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/display-books/{id}` | `get()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/display-books/{id}/cover` | `cover()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/display-books` | `add()` | `Session / SecurityConfig` |
| `DELETE` | `/api/v1/display-books/{id}` | `remove()` | `Session / SecurityConfig` |
| `PUT` | `/api/v1/display-books/order` | `reorder()` | `Session / SecurityConfig` |

### `MetadataController` · 馆藏书目、分类、封面与书单

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `GET` | `/api/v1/books/{id}/metadata` | `get()` | `hasAnyRole('OWNER','ADMIN','MEMBER')` |
| `GET` | `/api/v1/books/{id}/bibliography-source` | `source()` | `hasAnyRole('OWNER','ADMIN','MEMBER')` |
| `PATCH` | `/api/v1/books/{id}/metadata` | `update()` | `hasAnyRole('OWNER','ADMIN')` |
| `PUT` | `/api/v1/books/{id}/cover` | `cover()` | `hasAnyRole('OWNER','ADMIN')` |
| `DELETE` | `/api/v1/books/{id}/cover` | `resetCover()` | `hasAnyRole('OWNER','ADMIN')` |

### `PublicBookMetadataController` · 馆藏书目、分类、封面与书单

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `GET` | `/api/v1/display-books/{id}/metadata` | `get()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/display-books/{id}/bibliography-source` | `source()` | `Session / SecurityConfig` |

### `KnowledgeBookDraftController` · 馆藏书目、分类、封面与书单

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `GET` | `/api/v1/knowledge/books/{bookId}` | `get()` | `Session / SecurityConfig` |

### `KnowledgeController` · 馆藏书目、分类、封面与书单

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `GET` | `/api/v1/knowledge` | `list()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/knowledge/books/{bookId}/generate` | `generate()` | `hasAnyRole('OWNER','ADMIN')` |

### `MetadataTermController` · 馆藏书目、分类、封面与书单

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `GET` | `/api/v1/metadata-terms` | `search()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/metadata-terms` | `create()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/metadata-terms/ensure` | `ensure()` | `Session / SecurityConfig` |

### `FileOperationController` · 受控文件操作与回收站

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `POST` | `/api/v1/file-operations/preview` | `preview()` | `hasAnyRole('OWNER','ADMIN')` |
| `POST` | `/api/v1/file-operations` | `execute()` | `hasAnyRole('OWNER','ADMIN')` |
| `GET` | `/api/v1/file-operations/book-files/{bookFileId}/versions` | `versions()` | `hasAnyRole('OWNER','ADMIN')` |
| `POST` | `/api/v1/file-operations/versions/{versionId}/restore/preview` | `previewVersionRestore()` | `hasAnyRole('OWNER','ADMIN')` |
| `POST` | `/api/v1/file-operations/versions/{versionId}/restore` | `restoreVersion()` | `hasAnyRole('OWNER','ADMIN')` |
| `GET` | `/api/v1/file-operations/{id}` | `get()` | `hasAnyRole('OWNER','ADMIN')` |

### `FileTaskHistoryController` · 受控文件操作与回收站

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `GET` | `/api/v1/file-task-history` | `list()` | `hasAnyRole('OWNER','ADMIN')` |

### `RecycleBinController` · 受控文件操作与回收站

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `GET` | `/api/v1/recycle-bin` | `list()` | `hasAnyRole('OWNER','ADMIN')` |
| `POST` | `/api/v1/recycle-bin/{id}/restore` | `restore()` | `hasAnyRole('OWNER','ADMIN')` |
| `DELETE` | `/api/v1/recycle-bin/{id}` | `purge()` | `hasRole('OWNER')` |

### `LibraryRootController` · 书库根目录扫描与存储巡检

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `GET` | `/api/v1/library-roots/content-storage` | `contentStorage()` | `hasAnyRole('OWNER','ADMIN')` |
| `GET` | `/api/v1/library-roots` | `list()` | `hasAnyRole('OWNER','ADMIN')` |
| `POST` | `/api/v1/library-roots/preview` | `preview()` | `hasAnyRole('OWNER','ADMIN')` |
| `POST` | `/api/v1/library-roots` | `create()` | `hasAnyRole('OWNER','ADMIN')` |
| `POST` | `/api/v1/library-roots/check` | `check()` | `hasAnyRole('OWNER','ADMIN')` |

### `BookUploadController` · 书库根目录扫描与存储巡检

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `POST` | `/api/v1/book-uploads` | `create()` | `hasAnyRole('OWNER','ADMIN')` |
| `PUT` | `/api/v1/book-uploads/{id}/content` | `content()` | `hasAnyRole('OWNER','ADMIN')` |
| `GET` | `/api/v1/book-uploads` | `list()` | `hasAnyRole('OWNER','ADMIN')` |
| `GET` | `/api/v1/book-uploads/{id}` | `get()` | `hasAnyRole('OWNER','ADMIN')` |
| `PATCH` | `/api/v1/book-uploads/{id}/metadata` | `metadata()` | `hasAnyRole('OWNER','ADMIN')` |
| `POST` | `/api/v1/book-uploads/{id}/enrich` | `enrich()` | `hasAnyRole('OWNER','ADMIN')` |
| `POST` | `/api/v1/book-uploads/{id}/match` | `match()` | `hasAnyRole('OWNER','ADMIN')` |
| `POST` | `/api/v1/book-uploads/{id}/ai-match` | `aiMatch()` | `hasAnyRole('OWNER','ADMIN')` |
| `PUT` | `/api/v1/book-uploads/{id}/cover` | `cover()` | `hasAnyRole('OWNER','ADMIN')` |
| `POST` | `/api/v1/book-uploads/{id}/cover-selection` | `selectCover()` | `hasAnyRole('OWNER','ADMIN')` |
| `GET` | `/api/v1/book-uploads/{id}/cover` | `cover()` | `hasAnyRole('OWNER','ADMIN')` |
| `POST` | `/api/v1/book-uploads/{id}/commit` | `commit()` | `hasAnyRole('OWNER','ADMIN')` |
| `DELETE` | `/api/v1/book-uploads/{id}` | `cancel()` | `hasAnyRole('OWNER','ADMIN')` |

### `MetadataProviderSettingsController` · 书库根目录扫描与存储巡检

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `GET` | `/api/v1/metadata-providers` | `view()` | `hasAnyRole('OWNER','ADMIN')` |
| `PUT` | `/api/v1/metadata-providers` | `update()` | `hasAnyRole('OWNER','ADMIN')` |

### `UploadPrecheckController` · 书库根目录扫描与存储巡检

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `POST` | `/api/v1/book-uploads/precheck` | `check()` | `hasAnyRole('OWNER','ADMIN')` |

### `BookExcerptController` · 阅读进度、流式内容与自定义字体

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `GET` | `/api/v1/books/{bookId}/excerpt` | `bookExcerpt()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/display-books/{bookId}/excerpt` | `publicExcerpt()` | `Session / SecurityConfig` |

### `PublicReadingController` · 阅读进度、流式内容与自定义字体

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `GET` | `/api/v1/display-books/{bookId}/content` | `content()` | `Session / SecurityConfig` |

### `ReaderFontController` · 阅读进度、流式内容与自定义字体

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `GET` | `/api/v1/reader-fonts` | `list()` | `isAuthenticated()` |
| `POST` | `/api/v1/reader-fonts` | `create()` | `hasAnyRole('OWNER','ADMIN')` |
| `PUT` | `/api/v1/reader-fonts/{id}/content` | `content()` | `hasAnyRole('OWNER','ADMIN')` |
| `PATCH` | `/api/v1/reader-fonts/{id}` | `status()` | `hasAnyRole('OWNER','ADMIN')` |
| `GET` | `/api/v1/reader-fonts/{id}/content` | `content()` | `isAuthenticated()` |

### `ReadingController` · 阅读进度、流式内容与自定义字体

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `GET` | `/api/v1/books/{bookId}/position` | `position()` | `Session / SecurityConfig` |
| `PUT` | `/api/v1/books/{bookId}/position` | `savePosition()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/books/{bookId}/reading-time` | `addReadingTime()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/books/{bookId}/content` | `content()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/books/{bookId}/download` | `download()` | `Session / SecurityConfig` |

### `ReadingOverviewController` · 阅读进度、流式内容与自定义字体

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `GET` | `/api/v1/reading-overview` | `current()` | `Session / SecurityConfig` |

### `SystemUpdateController` · 系统在线更新检查与升级任务

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `GET` | `/api/v1/system-updates/status` | `status()` | `hasAnyRole('OWNER','ADMIN')` |
| `PUT` | `/api/v1/system-updates/settings` | `updateSettings()` | `hasAnyRole('OWNER','ADMIN')` |
| `POST` | `/api/v1/system-updates/check` | `checkNow()` | `hasAnyRole('OWNER','ADMIN')` |
| `POST` | `/api/v1/system-updates/dismiss` | `dismiss()` | `hasAnyRole('OWNER','ADMIN')` |
| `POST` | `/api/v1/system-updates/upgrade` | `triggerUpgrade()` | `hasAnyRole('OWNER','ADMIN')` |
| `GET` | `/api/v1/system-updates/upgrade/current` | `currentUpgrade()` | `hasAnyRole('OWNER','ADMIN')` |

### `SiteSettingsController` · 用户管理、角色切换与站点设置

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `GET` | `/api/v1/site-settings` | `get()` | `Session / SecurityConfig` |
| `PUT` | `/api/v1/site-settings` | `save()` | `hasRole('OWNER')` |
| `GET` | `/robots.txt` | `robots()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/site-settings/robots.txt` | `robots()` | `Session / SecurityConfig` |

### `UserController` · 用户管理、角色切换与站点设置

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `GET` | `/api/v1/users` | `list()` | `hasAnyRole('OWNER','ADMIN')` |
| `POST` | `/api/v1/users` | `create()` | `hasAnyRole('OWNER','ADMIN')` |
| `PATCH` | `/api/v1/users/{id}/status` | `toggle()` | `hasAnyRole('OWNER','ADMIN')` |
| `POST` | `/api/v1/users/{id}/temporary-password` | `resetTemporaryPassword()` | `hasAnyRole('OWNER','ADMIN')` |
| `POST` | `/api/v1/users/{id}/sessions/revoke` | `revokeSessions()` | `hasAnyRole('OWNER','ADMIN')` |

### `UserRoleController` · 用户管理、角色切换与站点设置

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `PATCH` | `/api/v1/users/{id}/role` | `change()` | `hasRole('OWNER')` |

### `VaultController` · 加密书库密钥信封与分块密文

| HTTP 方法 | 完整路径 | 控制器方法 | 方法级鉴权 / 保护策略 |
| --- | --- | --- | --- |
| `POST` | `/api/v1/vault/key/open` | `openKey()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/vault/key/migrate` | `migrateKey()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/vault/config` | `getConfig()` | `Session / SecurityConfig` |
| `PUT` | `/api/v1/vault/config` | `updateConfig()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/vault/objects` | `listObjects()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/vault/objects/{id}` | `createObject()` | `Session / SecurityConfig` |
| `PUT` | `/api/v1/vault/objects/{id}/chunks/{index}` | `uploadChunk()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/vault/objects/{id}/chunks/{index}` | `downloadChunk()` | `Session / SecurityConfig` |
| `PUT` | `/api/v1/vault/objects/{id}/state` | `updateState()` | `Session / SecurityConfig` |
| `DELETE` | `/api/v1/vault/objects/{id}` | `deleteObject()` | `Session / SecurityConfig` |

## `SpaForwardController` 前端同源深链转发（43 条）

当用户直接在浏览器刷新前端页面地址时，后端通过以下映射将请求转发回前端单页入口 `index.html`：

| HTTP 方法 | 前端路由匹配模式 | 转发方法 |
| --- | --- | --- |
| `GET` | `/` | `fixedRoutes()` |
| `GET` | `/recover` | `fixedRoutes()` |
| `GET` | `/forgot-password` | `fixedRoutes()` |
| `GET` | `/discover` | `fixedRoutes()` |
| `GET` | `/articles` | `fixedRoutes()` |
| `GET` | `/article-collections` | `fixedRoutes()` |
| `GET` | `/vault` | `fixedRoutes()` |
| `GET` | `/profile` | `fixedRoutes()` |
| `GET` | `/login` | `fixedRoutes()` |
| `GET` | `/register` | `fixedRoutes()` |
| `GET` | `/setup` | `fixedRoutes()` |
| `GET` | `/change-password` | `fixedRoutes()` |
| `GET` | `/library` | `fixedRoutes()` |
| `GET` | `/recycle-bin` | `fixedRoutes()` |
| `GET` | `/annotations` | `fixedRoutes()` |
| `GET` | `/annotations/books` | `fixedRoutes()` |
| `GET` | `/annotations/articles` | `fixedRoutes()` |
| `GET` | `/annotations/all` | `fixedRoutes()` |
| `GET` | `/library/all` | `fixedRoutes()` |
| `GET` | `/library/overview` | `fixedRoutes()` |
| `GET` | `/search` | `fixedRoutes()` |
| `GET` | `/categories` | `fixedRoutes()` |
| `GET` | `/booklists` | `fixedRoutes()` |
| `GET` | `/virtual-library` | `fixedRoutes()` |
| `GET` | `/knowledge-graph` | `fixedRoutes()` |
| `GET` | `/settings` | `fixedRoutes()` |
| `GET` | `/settings/display-books` | `fixedRoutes()` |
| `GET` | `/display-books` | `fixedRoutes()` |
| `GET` | `/admin/users` | `fixedRoutes()` |
| `GET` | `/admin/file-operations` | `fixedRoutes()` |
| `GET` | `/admin/recycle-bin` | `fixedRoutes()` |
| `GET` | `/admin/library-roots` | `fixedRoutes()` |
| `GET` | `/admin/reader-fonts` | `fixedRoutes()` |
| `GET` | `/admin/updates` | `fixedRoutes()` |
| `GET` | `/annotations/posts/{kind}/{postId}` | `readerRoute()` |
| `GET` | `/articles/{articleId}` | `readerRoute()` |
| `GET` | `/article-collections/{collectionId}` | `readerRoute()` |
| `GET` | `/library/uploads/{uploadId}` | `readerRoute()` |
| `GET` | `/library/books/{bookId}` | `readerRoute()` |
| `GET` | `/library/books/{bookId}/edit` | `readerRoute()` |
| `GET` | `/reader/{bookId}` | `readerRoute()` |
| `GET` | `/categories/{categoryId}` | `readerRoute()` |
| `GET` | `/booklists/{booklistId}` | `readerRoute()` |
