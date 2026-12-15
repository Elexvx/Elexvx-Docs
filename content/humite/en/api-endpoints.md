---
title: Full HTTP Endpoints Inventory (Engineering)
description: Static inventory of all 46 business controllers, 204 HTTP API endpoints, and 43 SPA forward routes extracted from Humite v1.0.0 (commit 9baa438).
---

This **Engineering Reference** is statically extracted from the Humite `v1.0.0` (`9baa438`) backend source tree, covering **46 REST controllers (204 HTTP routes)** and **43 `SpaForwardController` frontend deep-link forwarders**.

![Humite HTTP API Panorama](/humite-assets/diagrams/api-panorama.svg)

## Global Protocol Conventions

- **Session & CSRF Protection**: Requests authenticate via same-origin `HttpOnly` session cookies; mutating `POST` / `PUT` / `PATCH` / `DELETE` calls require the `X-XSRF-TOKEN` header matching the `XSRF-TOKEN` cookie.
- **Layered Authorization**: Endpoints marked `Session / SecurityConfig` are governed by `SecurityConfig` filter rules and `RolePermissionService` fine-grained permission checks (62 permission codes); admin endpoints additionally enforce method-level `@PreAuthorize` expressions.
- **Error Contract**: Failures return RFC 9457 `application/problem+json` payloads with `X-Request-ID` correlation headers.
- **Machine-Readable Spec**: Download `/humite-assets/openapi/humite-api.yaml`.

## Business Controller Endpoints (46 Controllers · 204 Routes)

### `AiAssistanceController` · AI Services & Assistance

| Method | Full Path | Handler Method | Method Guard / Policy |
| --- | --- | --- | --- |
| `POST` | `/api/v1/ai/assistance` | `assist()` | `Session / SecurityConfig` |

### `AiAvailabilityController` · AI Services & Assistance

| Method | Full Path | Handler Method | Method Guard / Policy |
| --- | --- | --- | --- |
| `GET` | `/api/v1/ai/status` | `status()` | `isAuthenticated()` |

### `AiBookClassificationController` · AI Services & Assistance

| Method | Full Path | Handler Method | Method Guard / Policy |
| --- | --- | --- | --- |
| `POST` | `/api/v1/ai/book-classification` | `classify()` | `Session / SecurityConfig` |

### `AiBookKnowledgeController` · AI Services & Assistance

| Method | Full Path | Handler Method | Method Guard / Policy |
| --- | --- | --- | --- |
| `POST` | `/api/v1/ai/book-knowledge` | `generate()` | `Session / SecurityConfig` |

### `AiController` · AI Services & Assistance

| Method | Full Path | Handler Method | Method Guard / Policy |
| --- | --- | --- | --- |
| `GET` | `/api/v1/ai/providers` | `providers()` | `hasAnyRole('OWNER','ADMIN')` |
| `GET` | `/api/v1/ai/settings` | `settings()` | `hasAnyRole('OWNER','ADMIN')` |
| `POST` | `/api/v1/ai/test` | `test()` | `hasAnyRole('OWNER','ADMIN')` |
| `POST` | `/api/v1/ai/models` | `models()` | `hasAnyRole('OWNER','ADMIN')` |
| `PUT` | `/api/v1/ai/settings` | `update()` | `hasAnyRole('OWNER','ADMIN')` |

### `AiMetadataTermsController` · AI Services & Assistance

| Method | Full Path | Handler Method | Method Guard / Policy |
| --- | --- | --- | --- |
| `POST` | `/api/v1/ai/metadata-terms` | `generate()` | `Session / SecurityConfig` |

### `AnnotationController` · Highlights, Notes, Export & Essays

| Method | Full Path | Handler Method | Method Guard / Policy |
| --- | --- | --- | --- |
| `GET` | `/api/v1/annotations` | `list()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/annotations/books` | `listBooks()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/annotations/books/{bookId}/export/{format}` | `export()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/annotations` | `create()` | `Session / SecurityConfig` |
| `DELETE` | `/api/v1/annotations/{id}` | `delete()` | `Session / SecurityConfig` |

### `ReadingPostsController` · Highlights, Notes, Export & Essays

| Method | Full Path | Handler Method | Method Guard / Policy |
| --- | --- | --- | --- |
| `GET` | `/api/v1/reading-posts` | `mine()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/reading-posts/{kind}/{id}` | `get()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/reading-posts` | `create()` | `Session / SecurityConfig` |
| `PUT` | `/api/v1/reading-posts/{kind}/{id}` | `update()` | `Session / SecurityConfig` |

### `ArticleCollectionController` · Web Articles & Collections

| Method | Full Path | Handler Method | Method Guard / Policy |
| --- | --- | --- | --- |
| `GET` | `/api/v1/article-collections` | `list()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/article-collections` | `create()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/article-collections/{id}` | `get()` | `Session / SecurityConfig` |
| `PUT` | `/api/v1/article-collections/{id}` | `update()` | `Session / SecurityConfig` |
| `DELETE` | `/api/v1/article-collections/{id}` | `delete()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/article-collections/{id}/articles` | `addArticles()` | `Session / SecurityConfig` |
| `DELETE` | `/api/v1/article-collections/{id}/articles/{articleId}` | `removeArticle()` | `Session / SecurityConfig` |
| `PUT` | `/api/v1/article-collections/{id}/order` | `reorder()` | `Session / SecurityConfig` |

### `ArticleController` · Web Articles & Collections

| Method | Full Path | Handler Method | Method Guard / Policy |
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

### `ArticleNotesController` · Web Articles & Collections

| Method | Full Path | Handler Method | Method Guard / Policy |
| --- | --- | --- | --- |
| `GET` | `/api/v1/articles/notes` | `notes()` | `Session / SecurityConfig` |

### `LoginLogController` · Login Audit Logs

| Method | Full Path | Handler Method | Method Guard / Policy |
| --- | --- | --- | --- |
| `GET` | `/api/v1/users/login-logs` | `list()` | `hasAnyRole('OWNER','ADMIN')` |

### `AuthController` · Authentication, Sessions, Setup & 2FA

| Method | Full Path | Handler Method | Method Guard / Policy |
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

### `PasswordPolicyController` · Authentication, Sessions, Setup & 2FA

| Method | Full Path | Handler Method | Method Guard / Policy |
| --- | --- | --- | --- |
| `GET` | `/api/v1/auth/password-policy` | `policy()` | `Session / SecurityConfig` |
| `PUT` | `/api/v1/users/password-policy` | `save()` | `hasRole('OWNER')` |

### `ProfileController` · Authentication, Sessions, Setup & 2FA

| Method | Full Path | Handler Method | Method Guard / Policy |
| --- | --- | --- | --- |
| `PUT` | `/api/v1/auth/profile` | `update()` | `Session / SecurityConfig` |

### `RecoveryController` · Authentication, Sessions, Setup & 2FA

| Method | Full Path | Handler Method | Method Guard / Policy |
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

### `RegistrationController` · Authentication, Sessions, Setup & 2FA

| Method | Full Path | Handler Method | Method Guard / Policy |
| --- | --- | --- | --- |
| `GET` | `/api/v1/auth/registration-status` | `status()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/users/security-settings` | `settings()` | `hasAnyRole('OWNER','ADMIN')` |
| `PUT` | `/api/v1/users/security-settings` | `configure()` | `hasRole('OWNER')` |
| `POST` | `/api/v1/auth/register` | `register()` | `Session / SecurityConfig` |

### `RolePermissionController` · Authentication, Sessions, Setup & 2FA

| Method | Full Path | Handler Method | Method Guard / Policy |
| --- | --- | --- | --- |
| `GET` | `/api/v1/auth/permissions` | `current()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/role-permissions` | `policy()` | `hasRole('OWNER')` |
| `GET` | `/api/v1/role-permissions/definitions` | `definitions()` | `hasRole('OWNER')` |
| `PUT` | `/api/v1/role-permissions` | `update()` | `hasRole('OWNER')` |

### `SessionLifecycleController` · Authentication, Sessions, Setup & 2FA

| Method | Full Path | Handler Method | Method Guard / Policy |
| --- | --- | --- | --- |
| `GET` | `/api/v1/auth/session-status` | `status()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/users/active-sessions` | `active()` | `hasAnyRole('OWNER','ADMIN')` |
| `GET` | `/api/v1/users/session-policy` | `policy()` | `hasAnyRole('OWNER','ADMIN')` |
| `PUT` | `/api/v1/users/session-policy` | `save()` | `hasRole('OWNER')` |

### `TwoFactorController` · Authentication, Sessions, Setup & 2FA

| Method | Full Path | Handler Method | Method Guard / Policy |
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

### `BookController` · Catalog, Categories, Covers & Booklists

| Method | Full Path | Handler Method | Method Guard / Policy |
| --- | --- | --- | --- |
| `GET` | `/api/v1/books` | `list()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/books/revision` | `revision()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/books/{id}` | `get()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/books/{id}/cover` | `cover()` | `Session / SecurityConfig` |

### `BooklistController` · Catalog, Categories, Covers & Booklists

| Method | Full Path | Handler Method | Method Guard / Policy |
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

### `CategoryController` · Catalog, Categories, Covers & Booklists

| Method | Full Path | Handler Method | Method Guard / Policy |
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

### `DisplayCatalogController` · Catalog, Categories, Covers & Booklists

| Method | Full Path | Handler Method | Method Guard / Policy |
| --- | --- | --- | --- |
| `GET` | `/api/v1/display-books` | `list()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/display-books/{id}` | `get()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/display-books/{id}/cover` | `cover()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/display-books` | `add()` | `Session / SecurityConfig` |
| `DELETE` | `/api/v1/display-books/{id}` | `remove()` | `Session / SecurityConfig` |
| `PUT` | `/api/v1/display-books/order` | `reorder()` | `Session / SecurityConfig` |

### `MetadataController` · Catalog, Categories, Covers & Booklists

| Method | Full Path | Handler Method | Method Guard / Policy |
| --- | --- | --- | --- |
| `GET` | `/api/v1/books/{id}/metadata` | `get()` | `hasAnyRole('OWNER','ADMIN','MEMBER')` |
| `GET` | `/api/v1/books/{id}/bibliography-source` | `source()` | `hasAnyRole('OWNER','ADMIN','MEMBER')` |
| `PATCH` | `/api/v1/books/{id}/metadata` | `update()` | `hasAnyRole('OWNER','ADMIN')` |
| `PUT` | `/api/v1/books/{id}/cover` | `cover()` | `hasAnyRole('OWNER','ADMIN')` |
| `DELETE` | `/api/v1/books/{id}/cover` | `resetCover()` | `hasAnyRole('OWNER','ADMIN')` |

### `PublicBookMetadataController` · Catalog, Categories, Covers & Booklists

| Method | Full Path | Handler Method | Method Guard / Policy |
| --- | --- | --- | --- |
| `GET` | `/api/v1/display-books/{id}/metadata` | `get()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/display-books/{id}/bibliography-source` | `source()` | `Session / SecurityConfig` |

### `KnowledgeBookDraftController` · Catalog, Categories, Covers & Booklists

| Method | Full Path | Handler Method | Method Guard / Policy |
| --- | --- | --- | --- |
| `GET` | `/api/v1/knowledge/books/{bookId}` | `get()` | `Session / SecurityConfig` |

### `KnowledgeController` · Catalog, Categories, Covers & Booklists

| Method | Full Path | Handler Method | Method Guard / Policy |
| --- | --- | --- | --- |
| `GET` | `/api/v1/knowledge` | `list()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/knowledge/books/{bookId}/generate` | `generate()` | `hasAnyRole('OWNER','ADMIN')` |

### `MetadataTermController` · Catalog, Categories, Covers & Booklists

| Method | Full Path | Handler Method | Method Guard / Policy |
| --- | --- | --- | --- |
| `GET` | `/api/v1/metadata-terms` | `search()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/metadata-terms` | `create()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/metadata-terms/ensure` | `ensure()` | `Session / SecurityConfig` |

### `FileOperationController` · Controlled File Operations & Recycle Bin

| Method | Full Path | Handler Method | Method Guard / Policy |
| --- | --- | --- | --- |
| `POST` | `/api/v1/file-operations/preview` | `preview()` | `hasAnyRole('OWNER','ADMIN')` |
| `POST` | `/api/v1/file-operations` | `execute()` | `hasAnyRole('OWNER','ADMIN')` |
| `GET` | `/api/v1/file-operations/book-files/{bookFileId}/versions` | `versions()` | `hasAnyRole('OWNER','ADMIN')` |
| `POST` | `/api/v1/file-operations/versions/{versionId}/restore/preview` | `previewVersionRestore()` | `hasAnyRole('OWNER','ADMIN')` |
| `POST` | `/api/v1/file-operations/versions/{versionId}/restore` | `restoreVersion()` | `hasAnyRole('OWNER','ADMIN')` |
| `GET` | `/api/v1/file-operations/{id}` | `get()` | `hasAnyRole('OWNER','ADMIN')` |

### `FileTaskHistoryController` · Controlled File Operations & Recycle Bin

| Method | Full Path | Handler Method | Method Guard / Policy |
| --- | --- | --- | --- |
| `GET` | `/api/v1/file-task-history` | `list()` | `hasAnyRole('OWNER','ADMIN')` |

### `RecycleBinController` · Controlled File Operations & Recycle Bin

| Method | Full Path | Handler Method | Method Guard / Policy |
| --- | --- | --- | --- |
| `GET` | `/api/v1/recycle-bin` | `list()` | `hasAnyRole('OWNER','ADMIN')` |
| `POST` | `/api/v1/recycle-bin/{id}/restore` | `restore()` | `hasAnyRole('OWNER','ADMIN')` |
| `DELETE` | `/api/v1/recycle-bin/{id}` | `purge()` | `hasRole('OWNER')` |

### `LibraryRootController` · Library Roots & Storage Inspection

| Method | Full Path | Handler Method | Method Guard / Policy |
| --- | --- | --- | --- |
| `GET` | `/api/v1/library-roots/content-storage` | `contentStorage()` | `hasAnyRole('OWNER','ADMIN')` |
| `GET` | `/api/v1/library-roots` | `list()` | `hasAnyRole('OWNER','ADMIN')` |
| `POST` | `/api/v1/library-roots/preview` | `preview()` | `hasAnyRole('OWNER','ADMIN')` |
| `POST` | `/api/v1/library-roots` | `create()` | `hasAnyRole('OWNER','ADMIN')` |
| `POST` | `/api/v1/library-roots/check` | `check()` | `hasAnyRole('OWNER','ADMIN')` |

### `BookUploadController` · Library Roots & Storage Inspection

| Method | Full Path | Handler Method | Method Guard / Policy |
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

### `MetadataProviderSettingsController` · Library Roots & Storage Inspection

| Method | Full Path | Handler Method | Method Guard / Policy |
| --- | --- | --- | --- |
| `GET` | `/api/v1/metadata-providers` | `view()` | `hasAnyRole('OWNER','ADMIN')` |
| `PUT` | `/api/v1/metadata-providers` | `update()` | `hasAnyRole('OWNER','ADMIN')` |

### `UploadPrecheckController` · Library Roots & Storage Inspection

| Method | Full Path | Handler Method | Method Guard / Policy |
| --- | --- | --- | --- |
| `POST` | `/api/v1/book-uploads/precheck` | `check()` | `hasAnyRole('OWNER','ADMIN')` |

### `BookExcerptController` · Reading Progress, Content Streaming & Fonts

| Method | Full Path | Handler Method | Method Guard / Policy |
| --- | --- | --- | --- |
| `GET` | `/api/v1/books/{bookId}/excerpt` | `bookExcerpt()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/display-books/{bookId}/excerpt` | `publicExcerpt()` | `Session / SecurityConfig` |

### `PublicReadingController` · Reading Progress, Content Streaming & Fonts

| Method | Full Path | Handler Method | Method Guard / Policy |
| --- | --- | --- | --- |
| `GET` | `/api/v1/display-books/{bookId}/content` | `content()` | `Session / SecurityConfig` |

### `ReaderFontController` · Reading Progress, Content Streaming & Fonts

| Method | Full Path | Handler Method | Method Guard / Policy |
| --- | --- | --- | --- |
| `GET` | `/api/v1/reader-fonts` | `list()` | `isAuthenticated()` |
| `POST` | `/api/v1/reader-fonts` | `create()` | `hasAnyRole('OWNER','ADMIN')` |
| `PUT` | `/api/v1/reader-fonts/{id}/content` | `content()` | `hasAnyRole('OWNER','ADMIN')` |
| `PATCH` | `/api/v1/reader-fonts/{id}` | `status()` | `hasAnyRole('OWNER','ADMIN')` |
| `GET` | `/api/v1/reader-fonts/{id}/content` | `content()` | `isAuthenticated()` |

### `ReadingController` · Reading Progress, Content Streaming & Fonts

| Method | Full Path | Handler Method | Method Guard / Policy |
| --- | --- | --- | --- |
| `GET` | `/api/v1/books/{bookId}/position` | `position()` | `Session / SecurityConfig` |
| `PUT` | `/api/v1/books/{bookId}/position` | `savePosition()` | `Session / SecurityConfig` |
| `POST` | `/api/v1/books/{bookId}/reading-time` | `addReadingTime()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/books/{bookId}/content` | `content()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/books/{bookId}/download` | `download()` | `Session / SecurityConfig` |

### `ReadingOverviewController` · Reading Progress, Content Streaming & Fonts

| Method | Full Path | Handler Method | Method Guard / Policy |
| --- | --- | --- | --- |
| `GET` | `/api/v1/reading-overview` | `current()` | `Session / SecurityConfig` |

### `SystemUpdateController` · System Update Checks & Upgrade Jobs

| Method | Full Path | Handler Method | Method Guard / Policy |
| --- | --- | --- | --- |
| `GET` | `/api/v1/system-updates/status` | `status()` | `hasAnyRole('OWNER','ADMIN')` |
| `PUT` | `/api/v1/system-updates/settings` | `updateSettings()` | `hasAnyRole('OWNER','ADMIN')` |
| `POST` | `/api/v1/system-updates/check` | `checkNow()` | `hasAnyRole('OWNER','ADMIN')` |
| `POST` | `/api/v1/system-updates/dismiss` | `dismiss()` | `hasAnyRole('OWNER','ADMIN')` |
| `POST` | `/api/v1/system-updates/upgrade` | `triggerUpgrade()` | `hasAnyRole('OWNER','ADMIN')` |
| `GET` | `/api/v1/system-updates/upgrade/current` | `currentUpgrade()` | `hasAnyRole('OWNER','ADMIN')` |

### `SiteSettingsController` · Users, Role Switching & Site Settings

| Method | Full Path | Handler Method | Method Guard / Policy |
| --- | --- | --- | --- |
| `GET` | `/api/v1/site-settings` | `get()` | `Session / SecurityConfig` |
| `PUT` | `/api/v1/site-settings` | `save()` | `hasRole('OWNER')` |
| `GET` | `/robots.txt` | `robots()` | `Session / SecurityConfig` |
| `GET` | `/api/v1/site-settings/robots.txt` | `robots()` | `Session / SecurityConfig` |

### `UserController` · Users, Role Switching & Site Settings

| Method | Full Path | Handler Method | Method Guard / Policy |
| --- | --- | --- | --- |
| `GET` | `/api/v1/users` | `list()` | `hasAnyRole('OWNER','ADMIN')` |
| `POST` | `/api/v1/users` | `create()` | `hasAnyRole('OWNER','ADMIN')` |
| `PATCH` | `/api/v1/users/{id}/status` | `toggle()` | `hasAnyRole('OWNER','ADMIN')` |
| `POST` | `/api/v1/users/{id}/temporary-password` | `resetTemporaryPassword()` | `hasAnyRole('OWNER','ADMIN')` |
| `POST` | `/api/v1/users/{id}/sessions/revoke` | `revokeSessions()` | `hasAnyRole('OWNER','ADMIN')` |

### `UserRoleController` · Users, Role Switching & Site Settings

| Method | Full Path | Handler Method | Method Guard / Policy |
| --- | --- | --- | --- |
| `PATCH` | `/api/v1/users/{id}/role` | `change()` | `hasRole('OWNER')` |

### `VaultController` · Encrypted Vault Key Envelope & Chunks

| Method | Full Path | Handler Method | Method Guard / Policy |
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

## `SpaForwardController` Deep-Link Forwarders (43 Routes)

Direct browser refreshes on SPA routes are forwarded to `index.html` by these `GET` mappings:

| Method | Frontend Route Pattern | Forward Handler |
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
