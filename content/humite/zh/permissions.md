---
title: RBAC 角色权限矩阵（64 项）
description: Humite v1.0.0（015539f）完整 64 项细粒度 RBAC 权限编码字典：列出每项页面与操作权限码、前置依赖链（requires）、四级角色默认授权矩阵及站点所有者独占硬守卫。
---

Humite 的鉴权体系由 **`apps/server/src/main/resources/role-permissions.json`** 权威定义，并在运行时与数据库 `role_permission_policy` 表合并计算。全站共包含 **64 项权限编码**，按页面访问（`page`）与功能操作（`action`）构建有向无环前置依赖树。

## 一、四级角色默认授权与硬边界规则

| 角色代码 | 名称 | 默认拥有权限数 | 硬边界与可定制范围 |
| --- | --- | --- | --- |
| `OWNER` | 站点所有者 | **64 / 64** | 恒拥有全部权限且不可被裁减；独占角色矩阵编辑（`#users/roles`）、角色升降级、网站设置（`#services/personalization`）、邮件服务（`#services/mail`）、回收站永久清理（`settings.recycle.purge`）及高级设置（`#advanced`） |
| `ADMIN` | 管理员 | **64 / 64**（受上述 `OWNER` 独占接口硬守卫约束） | 可在 `#users/roles` 中按需裁剪日常馆藏与用户治理权限 |
| `MEMBER` | 普通成员 | **29 / 64** | 默认拥有完整阅读、下载、批注、随笔、书单、文章剪藏与个人加密书库权限；禁止被授予后台 `/settings` 管理权限 |
| `GUEST` | 未登录访客 | **8 / 64** | 仅允许勾选公开只读类页面与检索权限（且服务端自动将结果集限制在 `display_catalog_entries` 与 `PUBLIC` 资源内） |

## 二、全部 64 项 RBAC 权限编码与依赖矩阵

| # | 权限编码（`code`） | 所属分组与功能说明 | 前置依赖（`requires`） | 默认授予角色 |
| --- | --- | --- | --- | --- |
| 1 | `library.view` | 藏书楼 · 全部藏书与书籍详情（页面访问） | — | `OWNER / ADMIN / MEMBER / GUEST` |
| 2 | `library.query` | 藏书楼 · 查询书籍目录（功能操作） | `library.view` | `OWNER / ADMIN / MEMBER / GUEST` |
| 3 | `library.download` | 藏书楼 · 下载原书文件（功能操作） | `library.view` | `OWNER / ADMIN / MEMBER` |
| 4 | `library.overview` | 藏书楼 · 阅读概览（页面访问） | `library.view` | `OWNER / ADMIN / MEMBER` |
| 5 | `library.upload` | 藏书楼 · 上传书籍（功能操作） | `library.view` | `OWNER / ADMIN / MEMBER` |
| 6 | `library.edit` | 藏书楼 · 编辑书目、封面与公开状态（功能操作） | `library.view` | `OWNER / ADMIN` |
| 7 | `library.organize` | 藏书楼 · 管理书籍分类（功能操作） | `library.view` | `OWNER / ADMIN` |
| 8 | `library.files` | 藏书楼 · 重命名与写回文件（功能操作） | `library.view` | `OWNER / ADMIN` |
| 9 | `library.trash` | 藏书楼 · 删除书籍到回收站（功能操作） | `library.view` | `OWNER / ADMIN` |
| 10 | `reader.read` | 阅读器 · 阅读书籍与保存个人进度（页面访问） | `library.details.view` | `OWNER / ADMIN / MEMBER / GUEST` |
| 11 | `reader.annotate` | 阅读器 · 创建、删除个人书籍批注与书签（功能操作） | `reader.read` | `OWNER / ADMIN / MEMBER` |
| 12 | `knowledge.view` | 知识图谱 · 查看书籍知识图谱（页面访问） | `library.view` | `OWNER / ADMIN / MEMBER` |
| 13 | `knowledge.generate` | 知识图谱 · 分析书籍正文（功能操作） | `knowledge.view` | `OWNER / ADMIN` |
| 14 | `virtual.view` | 3D 书库 · 访问3D 书库（页面访问） | `library.view` | `OWNER / ADMIN / MEMBER / GUEST` |
| 15 | `articles.view` | 文章 · 查看和阅读文章（页面访问） | — | `OWNER / ADMIN / MEMBER` |
| 16 | `articles.edit` | 文章 · 采集、创建、编辑和删除文章（功能操作） | `articles.view` | `OWNER / ADMIN` |
| 17 | `articles.collections.edit` | 文章 · 管理自己的合集及其中的文章（功能操作） | `articles.collections.view` | `OWNER / ADMIN / MEMBER` |
| 18 | `booklists.view` | 书单 · 查看书单（页面访问） | `library.view` | `OWNER / ADMIN / MEMBER / GUEST` |
| 19 | `booklists.edit` | 书单 · 管理自己的书单（功能操作） | `booklists.view` | `OWNER / ADMIN / MEMBER` |
| 20 | `notes.view` | 阅读笔记 · 查看自己的批注、书评与随笔（页面访问） | — | `OWNER / ADMIN / MEMBER` |
| 21 | `notes.edit` | 阅读笔记 · 撰写和编辑自己的书评、随笔（功能操作） | `notes.posts.view` | `OWNER / ADMIN / MEMBER` |
| 22 | `vault.use` | 加密书库 · 访问自己的加密书库（页面访问） | — | `OWNER / ADMIN / MEMBER` |
| 23 | `vault.read` | 加密书库 · 浏览和阅读自己的加密书籍（功能操作） | `vault.use` | `OWNER / ADMIN / MEMBER` |
| 24 | `vault.upload` | 加密书库 · 上传加密书籍（功能操作） | `vault.use` | `OWNER / ADMIN / MEMBER` |
| 25 | `vault.delete` | 加密书库 · 删除自己的加密书籍（功能操作） | `vault.use` | `OWNER / ADMIN / MEMBER` |
| 26 | `settings.roots.view` | 书库目录 · 访问书库目录（页面访问） | — | `OWNER / ADMIN` |
| 27 | `settings.roots.edit` | 书库目录 · 扫描与管理书库目录（功能操作） | `settings.roots.view` | `OWNER / ADMIN` |
| 28 | `settings.operations.view` | 文件任务 · 查看文件操作记录（页面访问） | — | `OWNER / ADMIN` |
| 29 | `settings.recycle.view` | 回收站 · 访问回收站（页面访问） | — | `OWNER / ADMIN` |
| 30 | `settings.recycle.restore` | 回收站 · 恢复书籍（功能操作） | `settings.recycle.view` | `OWNER / ADMIN` |
| 31 | `settings.recycle.purge` | 回收站 · 永久清理文件（功能操作） | `settings.recycle.view` | `OWNER / ADMIN` |
| 32 | `settings.users.view` | 用户管理 · 访问用户列表（页面访问） | — | `OWNER / ADMIN` |
| 33 | `settings.users.create` | 用户管理 · 创建成员账户（功能操作） | `settings.users.view` | `OWNER / ADMIN` |
| 34 | `settings.users.manage` | 用户管理 · 管理成员状态、重置凭据、撤销会话与删除账户（功能操作） | `settings.users.view` | `OWNER / ADMIN` |
| 35 | `settings.sessions.view` | 在线会话 · 查看登录会话（页面访问） | — | `OWNER / ADMIN` |
| 36 | `settings.sessions.revoke` | 在线会话 · 让成员退出所有登录会话（功能操作） | `settings.sessions.view` | `OWNER / ADMIN` |
| 37 | `settings.logs.view` | 登录日志 · 访问登录日志（页面访问） | — | `OWNER / ADMIN` |
| 38 | `settings.security.view` | 安全设置 · 访问安全设置（页面访问） | — | `OWNER / ADMIN` |
| 39 | `settings.security.edit` | 安全设置 · 修改注册、密码与会话策略（功能操作） | `settings.security.view` | `OWNER / ADMIN` |
| 40 | `settings.fonts.view` | 阅读字体 · 访问阅读字体管理（页面访问） | — | `OWNER / ADMIN` |
| 41 | `settings.fonts.edit` | 阅读字体 · 上传和管理阅读字体（功能操作） | `settings.fonts.view` | `OWNER / ADMIN` |
| 42 | `settings.ai.view` | AI 服务 · 访问AI 服务配置（页面访问） | — | `OWNER / ADMIN` |
| 43 | `settings.ai.edit` | AI 服务 · 修改 AI 服务配置（功能操作） | `settings.ai.view` | `OWNER / ADMIN` |
| 44 | `settings.site.view` | 网站设置 · 访问网站设置（页面访问） | — | `OWNER / ADMIN` |
| 45 | `settings.site.edit` | 网站设置 · 修改网站配置（功能操作） | `settings.site.view` | `OWNER / ADMIN` |
| 46 | `settings.advanced.view` | 高级设置 · 访问高级设置（页面访问） | — | `OWNER / ADMIN` |
| 47 | `settings.advanced.edit` | 高级设置 · 修改高级设置（功能操作） | `settings.advanced.view` | `OWNER / ADMIN` |
| 48 | `settings.mail.view` | 邮件服务 · 访问邮件服务（页面访问） | — | `OWNER / ADMIN` |
| 49 | `settings.mail.edit` | 邮件服务 · 修改 SMTP 与发送配置测试邮件（功能操作） | `settings.mail.view` | `OWNER / ADMIN` |
| 50 | `roles.manage` | 角色权限 · 配置角色权限与调整用户角色（页面访问） | — | `OWNER / ADMIN` |
| 51 | `library.details.view` | 藏书楼 · 访问书籍详情（页面访问） | `library.view` | `OWNER / ADMIN / MEMBER / GUEST` |
| 52 | `library.search.view` | 藏书楼 · 搜索书籍目录（页面访问） | — | `OWNER / ADMIN / MEMBER / GUEST` |
| 53 | `booklists.details.view` | 书单 · 访问书单详情（页面访问） | `booklists.view` | `OWNER / ADMIN / MEMBER / GUEST` |
| 54 | `articles.read` | 文章 · 阅读文章（页面访问） | `articles.view` | `OWNER / ADMIN / MEMBER` |
| 55 | `articles.annotate` | 文章 · 创建和删除个人文章批注与书签（功能操作） | `articles.read` | `OWNER / ADMIN / MEMBER` |
| 56 | `articles.collections.view` | 文章 · 查看合集（页面访问） | — | `OWNER / ADMIN / MEMBER` |
| 57 | `articles.collections.details.view` | 文章 · 查看合集详情（页面访问） | `articles.collections.view` | `OWNER / ADMIN / MEMBER` |
| 58 | `notes.books.view` | 阅读笔记 · 查看书籍笔记（页面访问） | `notes.view` | `OWNER / ADMIN / MEMBER` |
| 59 | `notes.articles.view` | 阅读笔记 · 查看文章笔记（页面访问） | `notes.view` | `OWNER / ADMIN / MEMBER` |
| 60 | `notes.posts.view` | 阅读笔记 · 查看读书帖子（页面访问） | `notes.view` | `OWNER / ADMIN / MEMBER` |
| 61 | `settings.metadata.view` | AI 服务 · 访问元数据来源设置（页面访问） | — | `OWNER / ADMIN` |
| 62 | `settings.metadata.edit` | AI 服务 · 修改元数据来源设置（功能操作） | `settings.metadata.view` | `OWNER / ADMIN` |
| 63 | `settings.updates.view` | 系统更新 · 访问系统更新（页面访问） | — | `OWNER / ADMIN` |
| 64 | `settings.updates.manage` | 系统更新 · 管理系统更新（功能操作） | `settings.updates.view` | `OWNER / ADMIN` |

下一章查看全栈交付与发版前的功能、安全与多端响应式验收矩阵：[全量功能与安全 QA 验收清单](qa-checklist.md)。
