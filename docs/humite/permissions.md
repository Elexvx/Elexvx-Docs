---
title: 权限目录
description: 查阅 Humite 服务端权限配置生成的 60 项权限码、默认角色和依赖。
---

# 权限目录

由 `python3 scripts/generate-api-reference.py` 从 `role-permissions.json` 生成。角色列是默认策略；Owner 可调整其他角色授权，当前生效策略以 `GET /api/v1/auth/permissions` 为准。领域层仍检查资源归属及固定 Owner 约束。

| 分组 | 权限码 | 名称 | 默认角色 | 依赖 |
| --- | --- | --- | --- | --- |
| 藏书楼 | `library.view` | 全部藏书与书籍详情 | OWNER, ADMIN, MEMBER | — |
| 藏书楼 | `library.query` | 查询书籍目录 | OWNER, ADMIN, MEMBER | library.view |
| 藏书楼 | `library.download` | 下载原书文件 | OWNER, ADMIN, MEMBER | library.view |
| 藏书楼 | `library.overview` | 阅读概览 | OWNER, ADMIN, MEMBER | library.view |
| 藏书楼 | `library.upload` | 上传书籍 | OWNER, ADMIN | library.view |
| 藏书楼 | `library.edit` | 编辑书目、封面与公开状态 | OWNER, ADMIN | library.view |
| 藏书楼 | `library.organize` | 管理书籍分类 | OWNER, ADMIN | library.view |
| 藏书楼 | `library.files` | 重命名与写回文件 | OWNER, ADMIN | library.view |
| 藏书楼 | `library.trash` | 删除书籍到回收站 | OWNER, ADMIN | library.view |
| 阅读器 | `reader.read` | 阅读书籍与保存个人进度 | OWNER, ADMIN, MEMBER | library.view |
| 阅读器 | `reader.annotate` | 创建、删除个人书籍批注与书签 | OWNER, ADMIN, MEMBER | reader.read |
| 学脉图 | `knowledge.view` | 查看书籍学脉图 | OWNER, ADMIN, MEMBER | library.view |
| 学脉图 | `knowledge.generate` | 分析书籍正文 | OWNER, ADMIN | knowledge.view |
| 书楼漫游 | `virtual.view` | 访问书楼漫游 | OWNER, ADMIN, MEMBER | library.view |
| 文章收藏 | `articles.view` | 查看与阅读文章收藏 | OWNER, ADMIN, MEMBER | — |
| 文章收藏 | `articles.edit` | 采集、创建、编辑和删除文章 | OWNER, ADMIN | articles.view |
| 文章收藏 | `articles.collections.edit` | 管理自己的选集与文章归类 | OWNER, ADMIN, MEMBER | articles.collections.view |
| 书单 | `booklists.view` | 查看书单 | OWNER, ADMIN, MEMBER | library.view |
| 书单 | `booklists.edit` | 管理自己的书单与书目 | OWNER, ADMIN, MEMBER | booklists.view |
| 阅读笔记 | `notes.view` | 查看自己的批注、书评与随笔 | OWNER, ADMIN, MEMBER | — |
| 阅读笔记 | `notes.edit` | 撰写和编辑自己的书评、随笔 | OWNER, ADMIN, MEMBER | notes.posts.view |
| 禁书库 | `vault.use` | 使用自己的加密禁书库 | OWNER, ADMIN, MEMBER | — |
| 禁书库 | `vault.read` | 读取个人禁书库密文 | OWNER, ADMIN, MEMBER | vault.use |
| 禁书库 | `vault.upload` | 导入与上传个人密文 | OWNER, ADMIN, MEMBER | vault.use |
| 禁书库 | `vault.delete` | 删除自己的禁书密文 | OWNER, ADMIN, MEMBER | vault.use |
| 书库目录 | `settings.roots.view` | 访问书库目录 | OWNER, ADMIN | — |
| 书库目录 | `settings.roots.edit` | 扫描与管理书库目录 | OWNER, ADMIN | settings.roots.view |
| 文件任务 | `settings.operations.view` | 访问文件任务 | OWNER, ADMIN | — |
| 回收站 | `settings.recycle.view` | 访问回收站 | OWNER, ADMIN | — |
| 回收站 | `settings.recycle.restore` | 恢复书籍 | OWNER, ADMIN | settings.recycle.view |
| 回收站 | `settings.recycle.purge` | 永久清理文件 | OWNER | settings.recycle.view |
| 用户管理 | `settings.users.view` | 访问用户列表 | OWNER, ADMIN | — |
| 用户管理 | `settings.users.create` | 创建成员账户 | OWNER, ADMIN | settings.users.view |
| 用户管理 | `settings.users.manage` | 停用成员、重置凭据和撤销会话 | OWNER, ADMIN | settings.users.view |
| 在线会话 | `settings.sessions.view` | 访问在线会话 | OWNER, ADMIN | — |
| 在线会话 | `settings.sessions.revoke` | 撤销成员在线会话 | OWNER, ADMIN | settings.sessions.view |
| 登录日志 | `settings.logs.view` | 访问登录日志 | OWNER, ADMIN | — |
| 安全设置 | `settings.security.view` | 访问安全设置 | OWNER, ADMIN | — |
| 安全设置 | `settings.security.edit` | 修改注册、密码与会话策略 | OWNER | settings.security.view |
| 阅读字体 | `settings.fonts.view` | 访问阅读字体管理 | OWNER, ADMIN | — |
| 阅读字体 | `settings.fonts.edit` | 上传和管理阅读字体 | OWNER, ADMIN | settings.fonts.view |
| AI 服务 | `settings.ai.view` | 访问AI 服务配置 | OWNER, ADMIN | — |
| AI 服务 | `settings.ai.edit` | 修改 AI 服务配置 | OWNER, ADMIN | settings.ai.view |
| 网站设置 | `settings.site.view` | 访问网站设置 | OWNER | — |
| 网站设置 | `settings.site.edit` | 修改网站配置 | OWNER | settings.site.view |
| 邮件服务 | `settings.mail.view` | 访问邮件服务 | OWNER | — |
| 邮件服务 | `settings.mail.edit` | 修改 SMTP 与发送配置测试邮件 | OWNER | settings.mail.view |
| 角色权限 | `roles.manage` | 配置角色权限与调整用户角色 | OWNER | — |
| 藏书楼 | `library.details.view` | 访问书籍详情 | OWNER, ADMIN, MEMBER | — |
| 藏书楼 | `library.search.view` | 搜索书籍目录 | OWNER, ADMIN, MEMBER | — |
| 书单 | `booklists.details.view` | 访问书目详情 | OWNER, ADMIN, MEMBER | — |
| 文章收藏 | `articles.read` | 阅读文章 | OWNER, ADMIN, MEMBER | — |
| 文章收藏 | `articles.annotate` | 创建和删除个人文章批注与书签 | OWNER, ADMIN, MEMBER | articles.read |
| 文章收藏 | `articles.collections.view` | 查看选集 | OWNER, ADMIN, MEMBER | — |
| 文章收藏 | `articles.collections.details.view` | 查看选集详情 | OWNER, ADMIN, MEMBER | — |
| 阅读笔记 | `notes.books.view` | 查看读书札记 | OWNER, ADMIN, MEMBER | — |
| 阅读笔记 | `notes.articles.view` | 查看阅文札记 | OWNER, ADMIN, MEMBER | — |
| 阅读笔记 | `notes.posts.view` | 查看读书帖子 | OWNER, ADMIN, MEMBER | — |
| AI 服务 | `settings.metadata.view` | 访问元数据来源设置 | OWNER, ADMIN | — |
| AI 服务 | `settings.metadata.edit` | 修改元数据来源设置 | OWNER, ADMIN | settings.metadata.view |
