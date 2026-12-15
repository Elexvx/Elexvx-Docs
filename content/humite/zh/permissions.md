---
title: RBAC 角色与 62 项权限矩阵（研发文档）
description: 基于 role-permissions.json（v1.0.0 / 9baa438）生成的 OWNER / ADMIN / MEMBER 默认授权表、前置依赖关系与前后端双重强校验机制。
---

本页属于**研发文档**，完整收录 Humite `v1.0.0`（`apps/server/src/main/resources/role-permissions.json`）定义的全部 **`62` 项细粒度权限码**、默认角色分配与前置依赖约束。

## 权限模型与执行链路

1. **三层内置角色**：
   - `OWNER`（站点所有者）：全站唯一最高权限角色，固定拥有全部 `62` 项权限，不可被降级或剥夺系统级专属权限（如角色权限编排 `roles.manage`、邮件配置 `settings.mail.manage`、网站设置 `settings.site.manage`、回收站永久物理清理 `settings.recycle.purge`）。
   - `ADMIN`（管理员）：默认授予日常馆藏编目、文件受控操作、用户创建、会话与日志审计、AI 与书目源配置、系统版本检查等管理权限，可由 `OWNER` 在 `/settings#users/roles` 动态增减并通过乐观锁版本号 `revision` 持久化至 `role_permission_policy` 表。
   - `MEMBER`（普通成员）：默认授予藏书浏览、在线阅读、批注划线、文章剪藏、书单/合集创作、知识图谱、3D 书库与个人加密书库权限。
2. **前置依赖树（`requires`）**：操作级权限（`kind: "action"`）声明了页面级或读级前置权限（例如 `library.upload` 依赖 `library.view`）。当 `OWNER` 关闭某项父权限时，前后端同步剥夺所有依赖它的子权限。
3. **前后端双重防越权**：
   - **后端强拦截**：`ApiPermissionFilter` + `ApiPermissionPolicy` 在每次 HTTP 请求进入业务 Service 前实时计算生效权限集，并结合资源所有权（如个人批注、私密书单、加密书库对象 `user_id` 隔离）执行服务端强校验。
   - **前端动态收敛**：`PermissionBoundary` 每 10 秒增量校对 `GET /api/v1/auth/permissions`，越权访问深链路由立即渲染拒绝页，未授权操作按钮自动隐藏。

## 全量 62 项权限码分组字典

### 藏书楼（11 项）

| 权限码 (`code`) | 名称 | 类型 | 默认角色 (`OWNER / ADMIN / MEMBER`) | 前置依赖 (`requires`) |
| --- | --- | --- | --- | --- |
| `library.view` | 全部藏书与书籍详情 | `page` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | 无 |
| `library.query` | 查询书籍目录 | `action` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | `library.view` |
| `library.download` | 下载原书文件 | `action` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | `library.view` |
| `library.overview` | 阅读概览 | `page` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | `library.view` |
| `library.upload` | 上传书籍 | `action` | ✓ OWNER / ✓ ADMIN / — | `library.view` |
| `library.edit` | 编辑书目、封面与公开状态 | `action` | ✓ OWNER / ✓ ADMIN / — | `library.view` |
| `library.organize` | 管理书籍分类 | `action` | ✓ OWNER / ✓ ADMIN / — | `library.view` |
| `library.files` | 重命名与写回文件 | `action` | ✓ OWNER / ✓ ADMIN / — | `library.view` |
| `library.trash` | 删除书籍到回收站 | `action` | ✓ OWNER / ✓ ADMIN / — | `library.view` |
| `library.details.view` | 访问书籍详情 | `page` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | 无 |
| `library.search.view` | 搜索书籍目录 | `page` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | 无 |

### 阅读器（2 项）

| 权限码 (`code`) | 名称 | 类型 | 默认角色 (`OWNER / ADMIN / MEMBER`) | 前置依赖 (`requires`) |
| --- | --- | --- | --- | --- |
| `reader.read` | 阅读书籍与保存个人进度 | `page` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | `library.view` |
| `reader.annotate` | 创建、删除个人书籍批注与书签 | `action` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | `reader.read` |

### 知识图谱（2 项）

| 权限码 (`code`) | 名称 | 类型 | 默认角色 (`OWNER / ADMIN / MEMBER`) | 前置依赖 (`requires`) |
| --- | --- | --- | --- | --- |
| `knowledge.view` | 查看书籍知识图谱 | `page` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | `library.view` |
| `knowledge.generate` | 分析书籍正文 | `action` | ✓ OWNER / ✓ ADMIN / — | `knowledge.view` |

### 3D 书库（1 项）

| 权限码 (`code`) | 名称 | 类型 | 默认角色 (`OWNER / ADMIN / MEMBER`) | 前置依赖 (`requires`) |
| --- | --- | --- | --- | --- |
| `virtual.view` | 访问3D 书库 | `page` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | `library.view` |

### 文章（7 项）

| 权限码 (`code`) | 名称 | 类型 | 默认角色 (`OWNER / ADMIN / MEMBER`) | 前置依赖 (`requires`) |
| --- | --- | --- | --- | --- |
| `articles.view` | 查看和阅读文章 | `page` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | 无 |
| `articles.edit` | 采集、创建、编辑和删除文章 | `action` | ✓ OWNER / ✓ ADMIN / — | `articles.view` |
| `articles.collections.edit` | 管理自己的合集及其中的文章 | `action` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | `articles.collections.view` |
| `articles.read` | 阅读文章 | `page` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | 无 |
| `articles.annotate` | 创建和删除个人文章批注与书签 | `action` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | `articles.read` |
| `articles.collections.view` | 查看合集 | `page` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | 无 |
| `articles.collections.details.view` | 查看合集详情 | `page` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | 无 |

### 书单（3 项）

| 权限码 (`code`) | 名称 | 类型 | 默认角色 (`OWNER / ADMIN / MEMBER`) | 前置依赖 (`requires`) |
| --- | --- | --- | --- | --- |
| `booklists.view` | 查看书单 | `page` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | `library.view` |
| `booklists.edit` | 管理自己的书单 | `action` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | `booklists.view` |
| `booklists.details.view` | 访问书单详情 | `page` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | 无 |

### 阅读笔记（5 项）

| 权限码 (`code`) | 名称 | 类型 | 默认角色 (`OWNER / ADMIN / MEMBER`) | 前置依赖 (`requires`) |
| --- | --- | --- | --- | --- |
| `notes.view` | 查看自己的批注、书评与随笔 | `page` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | 无 |
| `notes.edit` | 撰写和编辑自己的书评、随笔 | `action` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | `notes.posts.view` |
| `notes.books.view` | 查看书籍笔记 | `page` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | 无 |
| `notes.articles.view` | 查看文章笔记 | `page` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | 无 |
| `notes.posts.view` | 查看读书帖子 | `page` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | 无 |

### 加密书库（4 项）

| 权限码 (`code`) | 名称 | 类型 | 默认角色 (`OWNER / ADMIN / MEMBER`) | 前置依赖 (`requires`) |
| --- | --- | --- | --- | --- |
| `vault.use` | 访问自己的加密书库 | `page` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | 无 |
| `vault.read` | 浏览和阅读自己的加密书籍 | `action` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | `vault.use` |
| `vault.upload` | 上传加密书籍 | `action` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | `vault.use` |
| `vault.delete` | 删除自己的加密书籍 | `action` | ✓ OWNER / ✓ ADMIN / ✓ MEMBER | `vault.use` |

### 书库目录（2 项）

| 权限码 (`code`) | 名称 | 类型 | 默认角色 (`OWNER / ADMIN / MEMBER`) | 前置依赖 (`requires`) |
| --- | --- | --- | --- | --- |
| `settings.roots.view` | 访问书库目录 | `page` | ✓ OWNER / ✓ ADMIN / — | 无 |
| `settings.roots.edit` | 扫描与管理书库目录 | `action` | ✓ OWNER / ✓ ADMIN / — | `settings.roots.view` |

### 文件任务（1 项）

| 权限码 (`code`) | 名称 | 类型 | 默认角色 (`OWNER / ADMIN / MEMBER`) | 前置依赖 (`requires`) |
| --- | --- | --- | --- | --- |
| `settings.operations.view` | 查看文件操作记录 | `page` | ✓ OWNER / ✓ ADMIN / — | 无 |

### 回收站（3 项）

| 权限码 (`code`) | 名称 | 类型 | 默认角色 (`OWNER / ADMIN / MEMBER`) | 前置依赖 (`requires`) |
| --- | --- | --- | --- | --- |
| `settings.recycle.view` | 访问回收站 | `page` | ✓ OWNER / ✓ ADMIN / — | 无 |
| `settings.recycle.restore` | 恢复书籍 | `action` | ✓ OWNER / ✓ ADMIN / — | `settings.recycle.view` |
| `settings.recycle.purge` | 永久清理文件 | `action` | ✓ OWNER / — / — | `settings.recycle.view` |

### 用户管理（3 项）

| 权限码 (`code`) | 名称 | 类型 | 默认角色 (`OWNER / ADMIN / MEMBER`) | 前置依赖 (`requires`) |
| --- | --- | --- | --- | --- |
| `settings.users.view` | 访问用户列表 | `page` | ✓ OWNER / ✓ ADMIN / — | 无 |
| `settings.users.create` | 创建成员账户 | `action` | ✓ OWNER / ✓ ADMIN / — | `settings.users.view` |
| `settings.users.manage` | 停用成员、重置凭据和撤销会话 | `action` | ✓ OWNER / ✓ ADMIN / — | `settings.users.view` |

### 在线会话（2 项）

| 权限码 (`code`) | 名称 | 类型 | 默认角色 (`OWNER / ADMIN / MEMBER`) | 前置依赖 (`requires`) |
| --- | --- | --- | --- | --- |
| `settings.sessions.view` | 查看登录会话 | `page` | ✓ OWNER / ✓ ADMIN / — | 无 |
| `settings.sessions.revoke` | 让成员退出所有登录会话 | `action` | ✓ OWNER / ✓ ADMIN / — | `settings.sessions.view` |

### 登录日志（1 项）

| 权限码 (`code`) | 名称 | 类型 | 默认角色 (`OWNER / ADMIN / MEMBER`) | 前置依赖 (`requires`) |
| --- | --- | --- | --- | --- |
| `settings.logs.view` | 访问登录日志 | `page` | ✓ OWNER / ✓ ADMIN / — | 无 |

### 安全设置（2 项）

| 权限码 (`code`) | 名称 | 类型 | 默认角色 (`OWNER / ADMIN / MEMBER`) | 前置依赖 (`requires`) |
| --- | --- | --- | --- | --- |
| `settings.security.view` | 访问安全设置 | `page` | ✓ OWNER / ✓ ADMIN / — | 无 |
| `settings.security.edit` | 修改注册、密码与会话策略 | `action` | ✓ OWNER / — / — | `settings.security.view` |

### 阅读字体（2 项）

| 权限码 (`code`) | 名称 | 类型 | 默认角色 (`OWNER / ADMIN / MEMBER`) | 前置依赖 (`requires`) |
| --- | --- | --- | --- | --- |
| `settings.fonts.view` | 访问阅读字体管理 | `page` | ✓ OWNER / ✓ ADMIN / — | 无 |
| `settings.fonts.edit` | 上传和管理阅读字体 | `action` | ✓ OWNER / ✓ ADMIN / — | `settings.fonts.view` |

### AI 服务（4 项）

| 权限码 (`code`) | 名称 | 类型 | 默认角色 (`OWNER / ADMIN / MEMBER`) | 前置依赖 (`requires`) |
| --- | --- | --- | --- | --- |
| `settings.ai.view` | 访问AI 服务配置 | `page` | ✓ OWNER / ✓ ADMIN / — | 无 |
| `settings.ai.edit` | 修改 AI 服务配置 | `action` | ✓ OWNER / ✓ ADMIN / — | `settings.ai.view` |
| `settings.metadata.view` | 访问元数据来源设置 | `page` | ✓ OWNER / ✓ ADMIN / — | 无 |
| `settings.metadata.edit` | 修改元数据来源设置 | `action` | ✓ OWNER / ✓ ADMIN / — | `settings.metadata.view` |

### 网站设置（2 项）

| 权限码 (`code`) | 名称 | 类型 | 默认角色 (`OWNER / ADMIN / MEMBER`) | 前置依赖 (`requires`) |
| --- | --- | --- | --- | --- |
| `settings.site.view` | 访问网站设置 | `page` | ✓ OWNER / — / — | 无 |
| `settings.site.edit` | 修改网站配置 | `action` | ✓ OWNER / — / — | `settings.site.view` |

### 邮件服务（2 项）

| 权限码 (`code`) | 名称 | 类型 | 默认角色 (`OWNER / ADMIN / MEMBER`) | 前置依赖 (`requires`) |
| --- | --- | --- | --- | --- |
| `settings.mail.view` | 访问邮件服务 | `page` | ✓ OWNER / — / — | 无 |
| `settings.mail.edit` | 修改 SMTP 与发送配置测试邮件 | `action` | ✓ OWNER / — / — | `settings.mail.view` |

### 角色权限（1 项）

| 权限码 (`code`) | 名称 | 类型 | 默认角色 (`OWNER / ADMIN / MEMBER`) | 前置依赖 (`requires`) |
| --- | --- | --- | --- | --- |
| `roles.manage` | 配置角色权限与调整用户角色 | `page` | ✓ OWNER / — / — | 无 |

### 系统更新（2 项）

| 权限码 (`code`) | 名称 | 类型 | 默认角色 (`OWNER / ADMIN / MEMBER`) | 前置依赖 (`requires`) |
| --- | --- | --- | --- | --- |
| `settings.updates.view` | 访问系统更新 | `page` | ✓ OWNER / ✓ ADMIN / — | 无 |
| `settings.updates.manage` | 管理系统更新 | `action` | ✓ OWNER / ✓ ADMIN / — | `settings.updates.view` |

