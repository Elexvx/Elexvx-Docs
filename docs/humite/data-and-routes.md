---
title: 数据字典、存储结构与前端路由
description: 完整查阅 Humite PostgreSQL 全部 69 张物理表分域字典、NAS 与应用卷物理目录树契约，以及前端 SPA 全量路由门禁矩阵。
---

# 数据字典、存储结构与前端路由

本页汇总 Humite 后端数据库基线（`apps/server/src/main/resources/db/migration/V1__initial_schema.sql`）、物理磁盘目录契约以及前端路由表（`apps/web/src/App.tsx`），方便研发排障、二次开发与备份审计时按名索骥。

![Humite 核心领域实体关系图（ERD）](/humite-assets/diagrams/domain-model.svg)

## 一、PostgreSQL 数据库全量字典（69 张表 + 2 个函数）

当前数据库结构由单一合并基线 `V1__initial_schema.sql`（1,554 行）定义，运行于 PostgreSQL 18，共包含 **2 个核心 PL/pgSQL 函数** 与 **69 张物理数据表**。

### 数据库存储函数（2 个）

| 函数名 | 作用说明 |
| --- | --- |
| `humite_bump_catalog_revision()` | 馆藏目录变更触发函数：每当书目、作者、分类、标签或公开陈列状态发生变更时递增 `catalog_state` 修订号，驱动缓存失效与三维书楼目录同步 |
| `humite_claim_book_content(...)` | 原子内容认领函数：基于全文件 SHA-256 指纹在 `book_content_claims` 上执行并发互斥认领，从数据库底层杜绝相同字节内容重复入库 |

### 1. 账户、会话、RBAC 权限与安全审计域（13 张表）

| 表名 | 核心主键 / 唯一约束 | 业务职责 |
| --- | --- | --- |
| `app_users` | `id`, `UNIQUE(username)` | 系统用户主表（保存用户名、显示名、密码哈希、角色 `OWNER/ADMIN/MEMBER`、启用状态与强制改密标记） |
| `role_permission_policy` | `role`, `permission_code` | 动态角色权限配置表（持久化 Owner 对各角色 60 项权限码的开关定制与乐观锁 `revision`） |
| `security_settings` | 单行配置表 | 开放注册开关、会话安全策略等全局安全配置 |
| `password_policy` | 单行配置表 | 密码最小长度、字符类别复杂度等校验规则 |
| `site_settings` | 单行配置表 | 站点名称（默认 `Humite`）、欢迎文案、公开陈列总开关与三维书楼开关 |
| `spring_session` | `primary_id`, `UNIQUE(session_id)` | Spring Session JDBC 服务端会话主表（映射 `HUMITE_SESSION` Cookie） |
| `spring_session_attributes` | `(session_primary_id, attribute_name)` | 会话属性表（保存安全上下文及秘阁 5 分钟二次验证时间窗标记） |
| `session_revocation` | `id` | 会话强制吊销记录表（支持按单个会话或按用户时间戳即时踢下线） |
| `recovery_mailboxes` | `user_id` | 用户绑定的安全找回邮箱及验证状态 |
| `recovery_tokens` | `id`, `token_hash` | 密码找回一次性邮件令牌哈希与过期时间 |
| `two_factor_credentials` | `user_id` | 用户 TOTP 二次验证加密种子（由 `HUMITE_TWO_FACTOR_ENCRYPTION_KEY` 保护）与激活状态 |
| `two_factor_recovery_codes` | `id` | 绑定 TOTP 时签发的 10 组单次有效应急恢复码哈希及使用状态 |
| `audit_events` | `id` | 登录成功/失败、权限变更、密码重置与高危管理操作脱敏审计日志 |

### 2. 馆藏编目、流式上传与公开陈列域（22 张表）

| 表名 | 核心主键 / 关联关系 | 业务职责 |
| --- | --- | --- |
| `library_roots` | `id`, `UNIQUE(path)` | 物理书库根目录登记表（路径、显示名、在线状态、磁盘容量统计） |
| `content_storage_scans` | `id` → `library_roots` | 书库目录增量/全量巡检执行记录、扫描统计与异常摘要 |
| `books` | `id` | 馆藏图书核心编目主表（题名、副标题、简介、ISBN、出版日期、出版社、页数、语言、评分、乐观锁 `revision`） |
| `book_files` | `id` → `books`, `library_roots` | 图书物理文件表（相对路径、格式 `EPUB/PDF`、字节大小、SHA-256 指纹、内嵌元数据快照） |
| `book_content_claims` | `UNIQUE(sha256)` | 全馆文件字节级 SHA-256 唯一认领锁表，防止并发上传或扫描产生重复馆藏 |
| `book_cover_assets` | `id` → `books` | 书籍封面资源表（记录自动提取或手工上传封面的存储路径、尺寸与 MIME 类型） |
| `book_uploads` | `id` → `app_users` | 流式上传工作台会话表（跟踪暂存路径、解析出的初始元数据、候选匹配结果与状态机流转） |
| `authors` | `id` | 规范化作者词表 |
| `book_authors` | `(book_id, author_id)` | 图书—作者多对多关联及作者排序序号 |
| `categories` | `id` | 分类与 Thema 1.6 学科树字典表（支持层级结构） |
| `book_categories` | `(book_id, category_id)` | 图书—学科分类关联表 |
| `tags` | `id` | 自由标签词表 |
| `book_tags` | `(book_id, tag_id)` | 图书—标签多对多关联表 |
| `series` | `id` | 丛书/系列字典表（`books` 可关联所属丛书与卷次号） |
| `language_terms` | `code` | 标准语言词表（ISO 语言代码与本地化名称） |
| `catalog_state` | 单行状态表 | 全局馆藏目录修订版本号（由 `humite_bump_catalog_revision` 维护） |
| `catalog_duplicate_candidates` | `id` | 疑似近似重复书目候选记录（题名/作者/ISBN 相近供管理员复核） |
| `display_catalog` | 单行配置表 | 面向匿名访客的公开陈列馆配置状态 |
| `display_catalog_entries` | `book_id` | 管理员显式选入公开展示目录的书籍白名单 |
| `booklists` | `id` → `app_users` | 主题推荐书单主表（标题、导语、公开/私有可见性、`revision`） |
| `booklist_entries` | `(booklist_id, book_id)` | 书单条目关联表（含排序权重与单本推荐评语） |
| `metadata_lookup_cache` | 查询键哈希 | Open Library / Google Books / Wikidata 在线书目检索响应缓存 |

### 3. 阅读进度、高亮批注、读书录与阅读字体域（6 张表）

| 表名 | 隔离粒度 | 业务职责 |
| --- | --- | --- |
| `reading_positions` | `(user_id, book_id)` | 个人精确阅读位置表（EPUB CFI 或 PDF 页码+滚动偏移、0~1 完成度、`revision`） |
| `reading_time_daily` | `(user_id, book_id, reading_date)` | 按自然日聚合的个人单书专注阅读时长统计（驱动「楼中一览」热力与排行） |
| `annotations` | `id` → `user_id` | 个人书籍与文章划线高亮、颜色样式、精确锚点定位（CFI / 页码坐标 / 段落偏移）与批注正文 |
| `book_reviews` | `id` → `(user_id, book_id)` | 读者对单本藏书撰写的星级评分与结构化长篇书评 |
| `article_posts` | `id` → `user_id` | 读书录独立长文随笔与跨书札记帖子 |
| `reader_fonts` | `id` | 管理员上传的阅读器自定义字体元数据表（家族名、格式、文件大小、启用状态） |

### 4. 学脉图知识提取、AI 与外部服务配置域（7 张表）

| 表名 | 业务职责 |
| --- | --- |
| `knowledge_terms` | 跨书共享的规范化核心概念、人物、学派与主题术语节点表 |
| `book_knowledge` | 单书学脉结构化摘要、核心论点草稿与发布状态表 |
| `book_knowledge_terms` | 图书与知识术语节点的关联边及**原文引证片段（Evidence）**记录表 |
| `ai_settings` | 全局 AI 辅助开关、上传自动匹配策略、候选上限与超时配置 |
| `ai_provider_settings` | 8 家内置 AI 提供方的启用状态、自定义 Base URL、模型名与加密 API Key |
| `metadata_provider_settings` | Open Library、Google Books、Wikidata 启用开关、优先级与加密凭据 |
| `mail_settings` | SMTP 邮件服务器主机、端口、TLS 模式、发件人及加密认证密码 |

> 七大业务域物理表数合计：13 + 22 + 6 + 7 + 6 + 4 + 11 = **69 张表**。

### 5. 文钞馆与文章选集域（6 张表）

| 表名 | 隔离与可见性 | 业务职责 |
| --- | --- | --- |
| `articles` | 馆藏共享或按权限访问 | 剪藏网页与原创 Markdown 文章主表（标题、来源 URL、作者、摘要、正文字数、存储路径、`revision`） |
| `article_assets` | 关联 `articles` | 网页剪藏时离线抓取并净化的本地化图片与媒体资源表 |
| `article_asset_links` | `(article_id, asset_id)` | 文章正文引用离线媒体资源的映射关系表（支撑无损清理孤儿图片） |
| `article_reading` | `(user_id, article_id)` | 成员个人文章阅读进度、已读状态与最近打开时间 |
| `article_collections` | `id` → `user_id` | 文章选集主表（支持个人私有或站内公开共享） |
| `article_collection_articles` | `(collection_id, article_id)` | 选集内收录文章的排序与归类关联表 |

### 6. 个人加密秘阁域（4 张表）

| 表名 | 加密与安全边界 | 业务职责 |
| --- | --- | --- |
| `personal_vault` | `PRIMARY KEY (user_id)` | 用户秘阁根配置表：保存 `envelope`（`{"version":3,"kind":"two-factor"}`）及用 `HUMITE_TWO_FACTOR_ENCRYPTION_KEY` 密封的 32 字节主密钥密文 `access_key_ciphertext` |
| `vault_policy` | 单行配置表 | 秘阁全局安全策略与单对象容量约束 |
| `vault_objects` | `id` → `user_id` | 秘阁加密藏书对象表（客户端加密后的元数据密文、总字节数、分块总数、上传完成状态，单对象上限 `100 MiB`） |
| `vault_chunks` | `(object_id, chunk_index)` | `1 MiB` `AES-256-GCM` 密文分块索引表（记录磁盘分块路径、随机 `12B IV`、字节长度与完整性校验信息） |

### 7. 受控物理文件事务与 Spring Batch 作业域（11 张表）

| 表名 | 业务职责 |
| --- | --- |
| `file_operation_previews` | 文件变更两阶段协议的第一阶段 **5 分钟有效期**预览令牌、预期指纹与冲突快照表 |
| `file_operations` | 异步文件操作主任务队列（绑定操作人 `Idempotency-Key`、当前状态 `PENDING/RUNNING/SUCCEEDED/FAILED`、阶段 `stage` 与 `errorCode`） |
| `file_leases` | Worker 操作物理文件时持有的 **30 秒排他租约锁表**，防止并发任务踩踏同一本书 |
| `file_versions` | 元数据写回原书或覆盖前自动保存在 `.humite-versions` 的历史版本登记表 |
| `recycle_bin_entries` | 移入 `.humite-trash` 回收站的书籍快照、原始路径与删除人记录表 |
| `batch_job_instance` | Spring Batch 批处理作业实例元数据表 |
| `batch_job_execution` | Spring Batch 作业执行记录表 |
| `batch_job_execution_params` | Spring Batch 作业启动参数表 |
| `batch_job_execution_context` | Spring Batch 作业级上下文持久化表 |
| `batch_step_execution` | Spring Batch 作业步骤（Step）执行统计表 |
| `batch_step_execution_context` | Spring Batch 步骤级断点上下文表 |

## 二、物理磁盘目录树契约

```text
/library/main/                      # NAS 物理书库挂载根（HUMITE_LIBRARY_MAIN）
├── <任意分类或作者子目录>/          # 原始 EPUB / PDF 藏书文件
├── .humite-assets/                 # 自动提取与裁剪的书籍封面缓存（扫描自动跳过）
├── .humite-staging/                # 流式上传未 commit 前的二进制暂存区（24h 超时自动清理）
├── .humite-trash/                  # 移入回收站的隔离原书文件（仅 Owner 可触发物理清除）
├── .humite-versions/               # 元数据写回原书前留存的不可变历史副本
└── .silvae-*/                      # （可选历史遗留）旧版兼容只读识别目录，切勿手工改名

/var/lib/humite/                    # 应用私有命名卷（humite-data）
├── keys/                           # 容器首次启动自动生成的实例加密密钥（若 .env 未显式指定）
├── fonts/                          # 管理员上传的自定义阅读器字体（WOFF2 / TTF / OTF）
└── content/
    ├── articles/                   # 文钞馆离线 Markdown 正文与防盗链本地化图片资源
    └── vault/                      # 按用户与对象拆分的 1 MiB AES-256-GCM 密文分块文件
```

## 三、前端 SPA 全量路由与门禁矩阵（`App.tsx`）

服务端 `SpaForwardController` 将 **32 条前端 GET 页面路径** 统一回退至 `index.html`，前端按认证状态与角色权限分级守卫：

### 1. 认证与初始化门禁路由

| 前端路径 | 访问条件 | 页面功能 |
| --- | --- | --- |
| `/setup` | 仅当系统尚无 `OWNER` 时开放 | 首次部署初始化向导，创建唯一系统主人账户 |
| `/login` | 公开（已登录自动跳转 `/library`） | 用户名密码登录页 |
| `/register` | 公开（受 `#users/security` 开放注册开关控制） | 访客自助注册普通成员账户 |
| `/forgot-password` / `/recover` | 公开（需已配置 SMTP 与找回邮箱） | 发起找回邮件与凭一次性令牌重置密码 |
| `/change-password` | `RequireAuth`（已登录） | 首次临时密码强制改密或主动修改登录密码 |

### 2. 公开与混合壳层路由（`PublicShell`）

未登录访客仅看到管理员设为公开陈列的子集；已登录成员在同一路径下自动加载完整馆藏视图：

| 前端路径 | 页面功能 |
| --- | --- |
| `/library` | 藏书楼主页：关键词过滤、高级多维筛选抽屉（作者/分类/Thema/标签/丛书/语言/格式/阅读状态）、排序与公开陈列切换 |
| `/library/books/:bookId` | 书籍详情页：封面、完整编目、阅读进度、个人书评、关联书单、所属学脉节点及在线阅读/下载入口 |
| `/reader/:bookId` | 双引擎沉浸阅读器（EPUB 重排引擎 + PDF 分片引擎，含目录、搜索、字号排版与右侧批注栏） |
| `/search` | 全站多源并行搜索页（同时检索藏书、作者、主题书单、文钞文章与个人读书札记） |
| `/booklists`、` /booklists/:booklistId` | 主题书目广场与单个推荐书单详情页 |
| `/virtual-library` | **观文藏阁**：内嵌 Three.js 两层明式宫殿三维藏书楼（3,672 书格 + 开放古典园林漫游） |
| `/categories`、`/categories/:categoryId` | 分类快捷入口（自动携带筛选参数跳转至 `/library?...&advanced=1`） |

### 3. 登录受保护壳层路由（`ProtectedShell`）

未登录访问会自动记录来源路径并重定向至 `/login`：

| 前端路径 | 角色门禁 | 页面功能 |
| --- | --- | --- |
| `/library/overview` | 登录成员（`library.overview`） | **楼中一览**：馆藏规模、格式占比、个人每日阅读时长统计与最近在读面板 |
| `/library/uploads/:uploadId` | `OWNER` / `ADMIN` | 流式上传编目工作台：实时上传进度、元数据修订、外部书源/AI 匹配、封面挑选与正式入库提交 |
| `/library/books/:bookId/edit` | `OWNER` / `ADMIN` | 馆藏编目深度编辑、封面更换、公开陈列开关、物理重命名与元数据写回原书 |
| `/knowledge-graph` | 登录成员（生成需 `OWNER/ADMIN`） | **学脉图**：跨书籍核心概念知识网络可视化与原文证据卡片检视 |
| `/articles`、`/articles/:articleId` | 登录成员（采集编辑需 `articles.edit`） | **文钞馆**列表、URL 离线剪藏弹窗与渲染态直编沉浸阅读页 |
| `/article-collections`、`/article-collections/:collectionId` | 登录成员 | 个人与站内共享文章选集管理及选集详情 |
| `/annotations`、`/annotations/books`、`/annotations/articles` | 登录成员（严格个人隔离） | **读书录**：集中检索、筛选与导出个人书籍札记、阅文札记及随笔列表 |
| `/annotations/posts/:kind/:postId` | 登录成员 | 单篇长篇书评或独立读书随笔详情与编辑器 |
| `/vault` | 登录成员 + 会话 TOTP 验证 | **个人秘阁**：TOTP 绑定/解锁、浏览器端 AES-256-GCM 加密上传与内存流式解密阅读 |
| `/profile` | 登录成员 | 个人中心：修改显示名、绑定/更换找回邮箱、配置 TOTP 验证器与恢复码、管理本人设备会话 |
| `/settings` | 依具体 Hash 面板权限动态展示 | 系统设置工作台（5 大分区 13 个管理面板，详见[管理员指南](administration.md)） |
| `/admin/users` | `OWNER` / `ADMIN` | 用户管理独立快捷页 |

### 4. 内置兼容重定向路由

为保证历史书签平滑可用，前端内置以下无感重定向：

- `/`、`/library/all`、`/display-books`、`/settings/display-books` → `/library`
- `/recycle-bin`、`/admin/recycle-bin` → `/settings#catalog/recycle-bin`
- `/admin/library-roots` → `/settings#catalog/library-roots`
- `/admin/file-operations` → `/settings#catalog/operations`
- `/admin/reader-fonts` → `/settings#services/reader-fonts`
- `/annotations/all` → `/annotations`
- 其余未匹配路径 `*` → 渲染站内 `NotFoundPage`
