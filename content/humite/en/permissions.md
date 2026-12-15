---
title: RBAC Roles & 62-Permission Matrix
description: Complete source-generated reference of all 62 RBAC permission codes, default OWNER/ADMIN/MEMBER grants, and prerequisite rules in Humite v1.0.0.
---

This **Engineering Reference** documents all **`62` permission codes** defined in `apps/server/src/main/resources/role-permissions.json` (`Humite v1.0.0 / 9baa438`).

## Enforcement Architecture

1. **Three Built-In Roles**:
   - `OWNER`: Immutable full-access site owner holding all `62` permissions, including owner-exclusive controls (`roles.manage`, `settings.site.manage`, `settings.mail.manage`, `settings.recycle.purge`).
   - `ADMIN`: Configurable curator/administrator role persisted in `role_permission_policy` with optimistic-lock `revision` checks.
   - `MEMBER`: Standard household/team reader role with catalog browsing, reading, private annotations, essays, booklists, collections, 3D Ming Library, Knowledge Graph, and isolated personal Encrypted Vault access.
2. **Prerequisite Graph (`requires`)**: Every `action` permission declares its parent `page` or read permission; revoking a prerequisite automatically invalidates dependent actions in both `ApiPermissionPolicy` and `PermissionBoundary`.
3. **Dual Enforcement**: Server-side `ApiPermissionFilter` enforces every API call alongside row-level ownership checks, while React `PermissionBoundary` polls `GET /api/v1/auth/permissions` every 10 seconds.

## Complete 62-Permission Catalog

### 藏书楼 (11 Permissions)

| Code | Label (zh-CN) | Kind | Default Roles | Requires |
| --- | --- | --- | --- | --- |
| `library.view` | 全部藏书与书籍详情 | `page` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | None |
| `library.query` | 查询书籍目录 | `action` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | `library.view` |
| `library.download` | 下载原书文件 | `action` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | `library.view` |
| `library.overview` | 阅读概览 | `page` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | `library.view` |
| `library.upload` | 上传书籍 | `action` | ✓ OWNER / ✓ ADMIN / — | `library.view` |
| `library.edit` | 编辑书目、封面与公开状态 | `action` | ✓ OWNER / ✓ ADMIN / — | `library.view` |
| `library.organize` | 管理书籍分类 | `action` | ✓ OWNER / ✓ ADMIN / — | `library.view` |
| `library.files` | 重命名与写回文件 | `action` | ✓ OWNER / ✓ ADMIN / — | `library.view` |
| `library.trash` | 删除书籍到回收站 | `action` | ✓ OWNER / ✓ ADMIN / — | `library.view` |
| `library.details.view` | 访问书籍详情 | `page` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | None |
| `library.search.view` | 搜索书籍目录 | `page` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | None |

### 阅读器 (2 Permissions)

| Code | Label (zh-CN) | Kind | Default Roles | Requires |
| --- | --- | --- | --- | --- |
| `reader.read` | 阅读书籍与保存个人进度 | `page` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | `library.view` |
| `reader.annotate` | 创建、删除个人书籍批注与书签 | `action` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | `reader.read` |

### 知识图谱 (2 Permissions)

| Code | Label (zh-CN) | Kind | Default Roles | Requires |
| --- | --- | --- | --- | --- |
| `knowledge.view` | 查看书籍知识图谱 | `page` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | `library.view` |
| `knowledge.generate` | 分析书籍正文 | `action` | ✓ OWNER / ✓ ADMIN / — | `knowledge.view` |

### 3D 书库 (1 Permissions)

| Code | Label (zh-CN) | Kind | Default Roles | Requires |
| --- | --- | --- | --- | --- |
| `virtual.view` | 访问3D 书库 | `page` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | `library.view` |

### 文章 (7 Permissions)

| Code | Label (zh-CN) | Kind | Default Roles | Requires |
| --- | --- | --- | --- | --- |
| `articles.view` | 查看和阅读文章 | `page` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | None |
| `articles.edit` | 采集、创建、编辑和删除文章 | `action` | ✓ OWNER / ✓ ADMIN / — | `articles.view` |
| `articles.collections.edit` | 管理自己的合集及其中的文章 | `action` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | `articles.collections.view` |
| `articles.read` | 阅读文章 | `page` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | None |
| `articles.annotate` | 创建和删除个人文章批注与书签 | `action` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | `articles.read` |
| `articles.collections.view` | 查看合集 | `page` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | None |
| `articles.collections.details.view` | 查看合集详情 | `page` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | None |

### 书单 (3 Permissions)

| Code | Label (zh-CN) | Kind | Default Roles | Requires |
| --- | --- | --- | --- | --- |
| `booklists.view` | 查看书单 | `page` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | `library.view` |
| `booklists.edit` | 管理自己的书单 | `action` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | `booklists.view` |
| `booklists.details.view` | 访问书单详情 | `page` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | None |

### 阅读笔记 (5 Permissions)

| Code | Label (zh-CN) | Kind | Default Roles | Requires |
| --- | --- | --- | --- | --- |
| `notes.view` | 查看自己的批注、书评与随笔 | `page` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | None |
| `notes.edit` | 撰写和编辑自己的书评、随笔 | `action` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | `notes.posts.view` |
| `notes.books.view` | 查看书籍笔记 | `page` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | None |
| `notes.articles.view` | 查看文章笔记 | `page` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | None |
| `notes.posts.view` | 查看读书帖子 | `page` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | None |

### 加密书库 (4 Permissions)

| Code | Label (zh-CN) | Kind | Default Roles | Requires |
| --- | --- | --- | --- | --- |
| `vault.use` | 访问自己的加密书库 | `page` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | None |
| `vault.read` | 浏览和阅读自己的加密书籍 | `action` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | `vault.use` |
| `vault.upload` | 上传加密书籍 | `action` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | `vault.use` |
| `vault.delete` | 删除自己的加密书籍 | `action` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | `vault.use` |

### 书库目录 (2 Permissions)

| Code | Label (zh-CN) | Kind | Default Roles | Requires |
| --- | --- | --- | --- | --- |
| `settings.roots.view` | 访问书库目录 | `page` | ✓ OWNER / ✓ ADMIN / — | None |
| `settings.roots.edit` | 扫描与管理书库目录 | `action` | ✓ OWNER / ✓ ADMIN / — | `settings.roots.view` |

### 文件任务 (1 Permissions)

| Code | Label (zh-CN) | Kind | Default Roles | Requires |
| --- | --- | --- | --- | --- |
| `settings.operations.view` | 查看文件操作记录 | `page` | ✓ OWNER / ✓ ADMIN / — | None |

### 回收站 (3 Permissions)

| Code | Label (zh-CN) | Kind | Default Roles | Requires |
| --- | --- | --- | --- | --- |
| `settings.recycle.view` | 访问回收站 | `page` | ✓ OWNER / ✓ ADMIN / — | None |
| `settings.recycle.restore` | 恢复书籍 | `action` | ✓ OWNER / ✓ ADMIN / — | `settings.recycle.view` |
| `settings.recycle.purge` | 永久清理文件 | `action` | ✓ OWNER / — / — | `settings.recycle.view` |

### 用户管理 (3 Permissions)

| Code | Label (zh-CN) | Kind | Default Roles | Requires |
| --- | --- | --- | --- | --- |
| `settings.users.view` | 访问用户列表 | `page` | ✓ OWNER / ✓ ADMIN / — | None |
| `settings.users.create` | 创建成员账户 | `action` | ✓ OWNER / ✓ ADMIN / — | `settings.users.view` |
| `settings.users.manage` | 停用成员、重置凭据和撤销会话 | `action` | ✓ OWNER / ✓ ADMIN / — | `settings.users.view` |

### 在线会话 (2 Permissions)

| Code | Label (zh-CN) | Kind | Default Roles | Requires |
| --- | --- | --- | --- | --- |
| `settings.sessions.view` | 查看登录会话 | `page` | ✓ OWNER / ✓ ADMIN / — | None |
| `settings.sessions.revoke` | 让成员退出所有登录会话 | `action` | ✓ OWNER / ✓ ADMIN / — | `settings.sessions.view` |

### 登录日志 (1 Permissions)

| Code | Label (zh-CN) | Kind | Default Roles | Requires |
| --- | --- | --- | --- | --- |
| `settings.logs.view` | 访问登录日志 | `page` | ✓ OWNER / ✓ ADMIN / — | None |

### 安全设置 (2 Permissions)

| Code | Label (zh-CN) | Kind | Default Roles | Requires |
| --- | --- | --- | --- | --- |
| `settings.security.view` | 访问安全设置 | `page` | ✓ OWNER / ✓ ADMIN / — | None |
| `settings.security.edit` | 修改注册、密码与会话策略 | `action` | ✓ OWNER / — / — | `settings.security.view` |

### 阅读字体 (2 Permissions)

| Code | Label (zh-CN) | Kind | Default Roles | Requires |
| --- | --- | --- | --- | --- |
| `settings.fonts.view` | 访问阅读字体管理 | `page` | ✓ OWNER / ✓ ADMIN / — | None |
| `settings.fonts.edit` | 上传和管理阅读字体 | `action` | ✓ OWNER / ✓ ADMIN / — | `settings.fonts.view` |

### AI 服务 (4 Permissions)

| Code | Label (zh-CN) | Kind | Default Roles | Requires |
| --- | --- | --- | --- | --- |
| `settings.ai.view` | 访问AI 服务配置 | `page` | ✓ OWNER / ✓ ADMIN / — | None |
| `settings.ai.edit` | 修改 AI 服务配置 | `action` | ✓ OWNER / ✓ ADMIN / — | `settings.ai.view` |
| `settings.metadata.view` | 访问元数据来源设置 | `page` | ✓ OWNER / ✓ ADMIN / — | None |
| `settings.metadata.edit` | 修改元数据来源设置 | `action` | ✓ OWNER / ✓ ADMIN / — | `settings.metadata.view` |

### 网站设置 (2 Permissions)

| Code | Label (zh-CN) | Kind | Default Roles | Requires |
| --- | --- | --- | --- | --- |
| `settings.site.view` | 访问网站设置 | `page` | ✓ OWNER / — / — | None |
| `settings.site.edit` | 修改网站配置 | `action` | ✓ OWNER / — / — | `settings.site.view` |

### 邮件服务 (2 Permissions)

| Code | Label (zh-CN) | Kind | Default Roles | Requires |
| --- | --- | --- | --- | --- |
| `settings.mail.view` | 访问邮件服务 | `page` | ✓ OWNER / — / — | None |
| `settings.mail.edit` | 修改 SMTP 与发送配置测试邮件 | `action` | ✓ OWNER / — / — | `settings.mail.view` |

### 角色权限 (1 Permissions)

| Code | Label (zh-CN) | Kind | Default Roles | Requires |
| --- | --- | --- | --- | --- |
| `roles.manage` | 配置角色权限与调整用户角色 | `page` | ✓ OWNER / — / — | None |

### 系统更新 (2 Permissions)

| Code | Label (zh-CN) | Kind | Default Roles | Requires |
| --- | --- | --- | --- | --- |
| `settings.updates.view` | 访问系统更新 | `page` | ✓ OWNER / ✓ ADMIN / — | None |
| `settings.updates.manage` | 管理系统更新 | `action` | ✓ OWNER / ✓ ADMIN / — | `settings.updates.view` |

