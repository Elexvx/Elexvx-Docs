---
title: 数据库字典、存储布局与前端路由矩阵（研发文档）
description: Humite v1.0.0 研发数据与路由规范：完整收录 10 个 Flyway 迁移版本、PostgreSQL 18 全部 71 张物理表、4 个 PL/pgSQL 函数、受管存储目录树与 43 条前端 SPA 路由守卫。
---

本页属于**研发文档**，严格依据 `apps/server/src/main/resources/db/migration/` 下的 **10 个 Flyway SQL 迁移脚本**、`SpaForwardController.java` 与前端 `apps/web/src/App.tsx` 静态核对生成。

## 一、Flyway 数据库迁移演进（共 10 个版本）

Humite 基于 PostgreSQL `18` 运行，启动时由 Flyway 自动按序校验并执行以下迁移（注：`V8` 版本号在历史合并时留空跳过，生产序列为 `V1`–`V7`、`V9`–`V11`）：

| 迁移版本 | 脚本文件名 | 核心结构演进内容 |
| --- | --- | --- |
| `V1` | `V1__initial_schema.sql` | 建立整合基线 Schema（含核心业务表、Spring Session 表、Spring Batch 元数据表与触发器函数） |
| `V2` | `V2__unique_reading_list_titles.sql` | 引入书单/合集标题规范化函数与唯一性校验触发器 |
| `V3` | `V3__lower_default_password_minimum.sql` | 将 `password_policy` 默认最小密码长度下调为 `8` 位 |
| `V4` | `V4__cap_new_password_length.sql` | 为密码策略补充最大长度 `64` 位约束边界 |
| `V5` | `V5__independent_booklist_and_collection_titles.sql` | 解耦 `booklists` 与 `article_collections` 的标题唯一命名空间，允许同名书单与文章合集并存 |
| `V6` | `V6__remove_google_books_metadata_provider.sql` | 彻底清理历史 `GOOGLE_BOOKS` 书目源配置与缓存记录，收敛为 `OPEN_LIBRARY` 与 `WIKIDATA` |
| `V7` | `V7__widen_books_language.sql` | 拓宽 `books.language` 字段长度以兼容复合 BCP-47 语言标签 |
| `V9` | `V9__user_preferred_language.sql` | 在 `app_users` 表新增 `preferred_language` 列持久化用户界面语言偏好 |
| `V10` | `V10__system_updates.sql` | 新增 `system_update_state` 与 `system_upgrade_jobs` 两张在线更新与升级任务跟踪表 |
| `V11` | `V11__login_two_factor.sql` | 在 `security_settings` 表新增 `login_two_factor_enabled` 与 `login_two_factor_revision` 列 |

### 内置 PL/pgSQL 存储函数（4 个）

1. `humite_bump_catalog_revision()`：当 `books`、`authors`、`categories`、`display_catalog_entries` 等馆藏表变更时原子递增 `catalog_state.revision`。
2. `humite_claim_book_content()`：并发安全地声明并锁定书籍底层内容 SHA-256 归属（配合 `book_content_claims` 防并发重复入库）。
3. `reading_list_title_key(text)`：生成去除首尾空白与大小写折叠后的规范化标题键。
4. `check_reading_list_title()`：触发器函数，分别保障同一用户下书单标题、文章合集标题的独立唯一性。

## 二、PostgreSQL 18 全量 71 张物理表分域字典

### 1. 身份认证、RBAC 权限、两步验证与安全审计（15 张表）

| 物理表名 | 主键 / 粒度 | 核心职责说明 |
| --- | --- | --- |
| `app_users` | `id` (UUID) | 用户主表（用户名、密码哈希、显示名、`role`、`enabled`、`must_change_password`、`preferred_language`） |
| `role_permission_policy` | 单行策略 / 角色映射 | 存储 `ADMIN` 与 `MEMBER` 对 62 项权限码的自定义授权覆盖及乐观锁 `revision` |
| `security_settings` | 单行配置表 | 开放注册开关、最长会话分钟数、`login_two_factor_enabled`（`V11`）及各自 `revision` |
| `password_policy` | 单行配置表 | 新密码最小长度（`8–64`）及大小写字母、数字、特殊字符复杂度开关 |
| `spring_session` | `primary_id` | Spring Session JDBC 持久化会话主表（会话创建时间、最后访问时间、最大非活跃间隔） |
| `spring_session_attributes` | `(session_primary_id, attribute_name)` | 序列化的安全上下文与登录挑战态属性 |
| `session_revocation` | `user_id` / 会话级 | 强制踢下线与全局会话吊销水位时间戳 |
| `two_factor_credentials` | `user_id` | 经服务端主密钥 AES-GCM（绑定 `user_id` AAD）加密存储的 TOTP 种子密文、凭据代数版本与 5 分钟限流计数 |
| `two_factor_recovery_codes` | `id` | 每用户 10 组一次性 32 位十六进制备用恢复码的 `SHA-256(userId:code)` 哈希记录（用后即删） |
| `recovery_mailboxes` | `user_id` | 用户已验证绑定的密码找回邮箱地址 |
| `recovery_tokens` | `id` | 邮箱验证码、密码重置令牌有效期限与防暴力尝试计数 |
| `mail_settings` | 单行配置表 | SMTP 服务器主机、端口、TLS/STARTTLS 模式、加密凭据与公开站点基准地址 |
| `site_settings` | 单行配置表 | 站点名称、副标题、默认语言、3D 书库开关、搜索引擎收录开关、ICP/公安备案号与版权页脚 |
| `audit_events` | `id` | 登录成功/失败日志、关键安全变更与管理操作审计轨迹 |
| `vault_policy` | 单行配置表 | 全局加密书库功能启用开关与乐观锁 `revision` |

### 2. 馆藏书目、受控词表、书单与公开展示（17 张表）

| 物理表名 | 主键 / 粒度 | 核心职责说明 |
| --- | --- | --- |
| `books` | `id` (UUID) | 馆藏书籍聚合根（标题、副标题、简介、ISBN、出版社、出版日期、`language`、页数等） |
| `authors` | `id` | 作者规范档（姓名与作者简介） |
| `book_authors` | `(book_id, author_id)` | 书籍与多作者有序多对多关联表 |
| `series` | `id` | 丛书系列实体 |
| `categories` | `id` | Thema 1.6 学科分类与自定义分类层级节点 |
| `book_categories` | `(book_id, category_id)` | 书籍挂载分类关联表（单书上限 4 个 Thema 分类） |
| `tags` | `id` | 书目自由标签词条 |
| `book_tags` | `(book_id, tag_id)` | 书籍与标签多对多关联表 |
| `language_terms` | `code` | 标准语言受控词表 |
| `book_cover_assets` | `book_id` | 书籍提取封面与用户裁剪自定义 WebP 封面元数据 |
| `catalog_state` | 单行状态表 | 全馆书目全局递增修订号 `revision` |
| `catalog_duplicate_candidates` | `id` | 潜在重复书目巡检候选对 |
| `book_content_claims` | `sha256` | 书籍二进制内容 SHA-256 唯一归属锁表 |
| `display_catalog` | 单行配置表 | 匿名访客公开展示目录主状态 |
| `display_catalog_entries` | `book_id` | 显式加入公开藏书架的书籍及展示排序权重 |
| `booklists` | `id` | 主题推荐书单（含 `PRIVATE` / `MEMBERS` / `PUBLIC` 三级可见性） |
| `booklist_entries` | `(booklist_id, book_id)` | 书单内收录书籍及自定义排序序号 |

### 3. 书库挂载、流式上传、受控文件事务与回收站（11 张表）

| 物理表名 | 主键 / 粒度 | 核心职责说明 |
| --- | --- | --- |
| `library_roots` | `id` | 书籍书库根目录路径、读写健康态、剩余可用字节与最近扫描时间 |
| `content_storage_scans` | `id` | 文章存储与加密书库存储目录巡检快照记录 |
| `book_files` | `id` | 书籍关联底层物理文件路径、格式（`EPUB`/`PDF`）、字节大小与 SHA-256 指纹 |
| `book_uploads` | `id` | 流式上传暂存草稿状态机、解析出的初始元数据与过期清理时间 |
| `metadata_provider_settings` | `provider` | 外部书源开关配置（`OPEN_LIBRARY`、`WIKIDATA`） |
| `metadata_lookup_cache` | 查询键哈希 | 外部书源检索响应本地缓存，降低重复外呼延迟 |
| `file_leases` | `resource_key` | 阅读流与后台写文件任务之间的租约互斥/共享锁表 |
| `file_operation_previews` | `id` | 5 分钟有效期的文件改名/移入回收站/恢复预览快照与源指纹令牌 |
| `file_operations` | `id` | 受控文件异步事务主记录（`RENAME`、`MOVE`、`TRASH`、`RESTORE`、`WRITE_METADATA`、`PURGE`） |
| `file_versions` | `id` | 元数据写回或文件变更前的历史物理版本回滚索引 |
| `recycle_bin_entries` | `id` | 移入 `.humite-trash` 的回收站条目、原路径快照与 30 天自动清理到期时间 |

### 4. 阅读进度、批注、随笔、文章剪藏与知识图谱（14 张表）

| 物理表名 | 主键 / 粒度 | 核心职责说明 |
| --- | --- | --- |
| `reading_positions` | `(user_id, book_id)` | 严格按账号隔离的阅读锚点（EPUB CFI / PDF 页码）、百分比进度与书签列表 |
| `reading_time_daily` | `(user_id, book_id, read_date)` | 严格按账号与自然日聚合的阅读有效时长（秒） |
| `reader_fonts` | `id` | 预设字体与管理员上传的自定义阅读字体（`SERIF`/`SANS`、文件校验和、启用状态） |
| `annotations` | `id` | 严格按账号隔离的高亮、下划线、加粗选区（5 色）与私人批注正文 |
| `book_reviews` | `id` | 针对书籍撰写的长篇阅读随笔（支持 `PRIVATE` 或 `LIBRARY` 成员可见） |
| `articles` | `id` | 剪藏或手动创建的网页文章正文、清洗后 HTML/Markdown、来源信息与成员共享标记 |
| `article_assets` | `id` | 离线下载本地化的文章配图与栅格化 SVG 静态资源元数据 |
| `article_asset_links` | `(article_id, asset_id)` | 文章与本地静态图片资源的引用映射表（支撑无孤儿文件垃圾回收） |
| `article_reading` | `(user_id, article_id)` | 个人文章阅读进度、文章内高亮选区与私有文章批注 |
| `article_posts` | `id` | 针对剪藏文章撰写的长篇阅读随笔 |
| `article_collections` | `id` | 文章专题合集（`PRIVATE` 或 `MEMBERS` 可见） |
| `article_collection_articles` | `(collection_id, article_id)` | 合集内文章关联及自定义阅读顺序 |
| `knowledge_terms` | `id` | 跨书籍规范化知识点概念节点 |
| `book_knowledge` / `book_knowledge_terms` | `book_id` / 关联键 | 单书知识点抽取任务快照，以及书籍与概念节点间的原文证据句关联（共 2 张表） |

### 5. 个人加密书库、AI 服务、在线更新与 Spring Batch 基础设施（14 张表）

| 物理表名 | 主键 / 粒度 | 核心职责说明 |
| --- | --- | --- |
| `personal_vault` | `user_id` | 用户个人加密书库主密钥信封密文、盐值、KDF 参数与信封代数版本 |
| `vault_objects` | `id` | 加密书籍对象元数据密文、总块数、上传完成态与所属 `user_id` |
| `vault_chunks` | `(object_id, chunk_index)` | `1 MiB` `AES-256-GCM` 密文分块校验索引与存储路径映射 |
| `ai_settings` | 单行配置表 | 全局 AI 启用总开关、自动补查开关、候选上限（`1–10`）、超时秒数（`5–120`）与当前激活厂商 |
| `ai_provider_settings` | `provider` | 8 大内置 AI 平台（OpenAI / DeepSeek / 智谱 / 通义千问 / SiliconFlow / Anthropic / Gemini / Ollama）接口地址、加密 API Key 与模型 ID |
| `system_update_state` | 单行状态表 | 更新渠道（`STABLE`/`PRERELEASE`）、自动检查开关、间隔小时数（`1–168`）、最近检查结果与忽略版本号（`V10`） |
| `system_upgrade_jobs` | `id` | 应用内升级作业状态机记录（`PENDING` → `CHECKING` → `PULLING` → `APPLYING` → `RESTARTING` → `SUCCEEDED`/`FAILED`/`BLOCKED`） |
| `batch_job_instance` 等 6 张表 | Spring Batch 标准主键 | `batch_job_instance`、`batch_job_execution`、`batch_job_execution_params`、`batch_job_execution_context`、`batch_step_execution`、`batch_step_execution_context`（支撑批处理作业状态持久化） |

## 三、受管物理文件系统目录树契约

`app` 与 `worker` 容器共享主书库目录挂载、`humite-data` 命名数据卷与内存临时区，严禁外部进程直接篡改受管子目录（扫描器自动避让 `.humite-*` 并兼容识别历史 `.silvae-*`）：

```text
/library/main/                        # 宿主机电子书库挂载根目录 (HUMITE_LIBRARY_MAIN)
├── <分类或用户自定义目录>/<书名>.epub  # 正式入库的 EPUB / PDF 原文件
├── .humite-staging/                  # 流式上传未提交入库的草稿暂存区（默认保留 24h）
├── .humite-assets/                   # 提取与裁剪生成的 WebP 书籍封面资产
├── .humite-cache/                    # 书籍目录与摘录解析缓存
├── .humite-versions/                 # 元数据写回前的原文件回滚备份快照（保留 30d）
└── .humite-trash/                    # 受控回收站隐藏隔离区（保留 30d 后由 Worker 清理）

/var/lib/humite/                      # 应用专属持久化命名卷 (humite-data)
├── fonts/                            # 管理员上传的 WOFF2/WOFF/TTF/OTF 阅读字体 (HUMITE_FONT_STORAGE_PATH)
├── content/                          # 内部私有内容存储根 (HUMITE_CONTENT_STORAGE_PATH，禁符号链接)
│   ├── articles/<userId>/            # 剪藏网页离线本地化图片与栅格化 SVG 资源池
│   └── vault/<userId>/               # 按用户隔离的 1 MiB AES-256-GCM 加密书库密文分块
└── keys/                             # 实例自动生成并持久复用的双 256-bit 主密钥文件 (chmod 600)
    ├── ai-settings-encryption-key
    └── two-factor-encryption-key

/tmp/humite/                          # 512 MiB 内存盘 (tmpfs, mode 1777)：流式校验与原子写回缓冲
```

## 四、前端 SPA 路由与权限门禁矩阵（43 条深链路由）

`SpaForwardController` 将全部 **43 条前端 GET 路径模式** 转发至单页入口 `index.html`，由 `App.tsx` 执行客户端路由守卫：

| 前端路径模式 | 外层壳与守卫组件 | 允许访问角色 | 路由行为说明 |
| --- | --- | --- | --- |
| `/` | 根重定向 | 全部 | 重定向至 `/library`（未初始化时由 `SetupGate` 强制导向 `/setup`） |
| `/setup` | `SetupGate` | 未初始化阶段访客 | 创建全站唯一 `OWNER` 账户；初始化完成后自动封闭跳回首页 |
| `/login` | 公开认证页 | 全部 | 账号密码登录、登录 2FA 验证与首次登录 2FA 引导绑定 |
| `/register` | 公开认证页 | 全部（需开启开放注册） | 自助注册 `MEMBER` 账户 |
| `/forgot-password`（及 `/recover` 兼容跳转） | 公开认证页 | 全部 | 恢复邮箱验证码重置密码或 2FA 验证重置密码 |
| `/change-password` | `RequireAuth(passwordChangeOnly)` | 待改密登录态 | 临时密码首次登录强制改密拦截页 |
| `/library`（及 `/library/all`、`/display-books`、`/settings/display-books` 跳转） | `PublicShell` | 匿名看公开藏书；登录看全馆 | 藏书楼书架主页、多维筛选与上传抽屉入口 |
| `/categories`、`/categories/:categoryId` | `PublicShell` | 全部 | 兼容旧分类深链，自动带 `?category=...&advanced=1` 跳转 `/library` |
| `/library/books/:bookId` | `PublicShell` | 匿名仅限公开书；登录全馆 | 书籍详情、开始阅读、加入书单、重命名与移入回收站 |
| `/reader/:bookId` | `PublicShell` | 匿名仅限公开书；登录全馆 | EPUB / PDF 双引擎阅读器 |
| `/discover`（及 `/booklists` 跳转） | `PublicShell` | 匿名看公开书单；登录看成员内容 | 发现中心（全部 / 书单 / 文章合集三标签） |
| `/booklists/:booklistId` | `PublicShell` | 按书单可见性校验 | 书单详情、添加书籍与拖拽排序 |
| `/virtual-library` | `PublicShell` | 受站点 `virtualLibraryEnabled` 控制 | 内嵌 Three.js 明代两层三维藏书楼「观文藏阁」 |
| `/search` | `PublicShell` | 匿名搜公开项；登录搜八大分区 | 八合一并行全局搜索页 |
| `/library/overview` | `ProtectedShell` | `OWNER` / `ADMIN` / `MEMBER` | 书库概览与个人阅读时长连续天数看板 |
| `/library/uploads/:uploadId` | `ProtectedShell` + `roles=[OWNER,ADMIN]` | `OWNER` / `ADMIN` | 上传草稿元数据校对、封面裁剪、外部匹配与确认入库 |
| `/library/books/:bookId/edit` | `ProtectedShell` + `roles=[OWNER,ADMIN]` | `OWNER` / `ADMIN` | 已入库书籍元数据编辑、AI 辅助生成与写回原文件 |
| `/knowledge-graph` | `ProtectedShell` | 已登录全角色（生成需管理权限） | 跨书概念关联知识图谱与书籍知识点分析抽屉 |
| `/articles`、`/articles/:articleId` | `ProtectedShell` | 已登录全角色（按私有/共享隔离） | 网页文章剪藏列表、流式抓取导入与文章精读批注页 |
| `/article-collections`、`/article-collections/:collectionId` | `ProtectedShell` | 已登录全角色（按可见性隔离） | 跳转 `/discover?tab=collections` 及文章合集详情页 |
| `/annotations`、`/annotations/books`、`/annotations/articles`（及 `/annotations/all` 跳转） | `ProtectedShell` | 已登录全角色（严格本人隔离） | 阅读笔记与随笔中心、卡片/表格切换及四格式导出 |
| `/annotations/posts/:kind/:postId` | `ProtectedShell` | 本人或共享随笔可见成员 | 书籍/文章长篇阅读随笔详情与编辑页 |
| `/vault` | `ProtectedShell` + 2FA 门禁 | 具备 `vault.use` 权限且通过 2FA | 个人端到端分块加密书库 |
| `/profile` | `ProtectedShell` | 已登录全角色 | 个人资料、修改密码、恢复邮箱绑定与个人 2FA 绑定/重绑 |
| `/settings`（及 `/recycle-bin`、`/admin/users`、`/admin/file-operations`、`/admin/recycle-bin`、`/admin/library-roots`、`/admin/reader-fonts`、`/admin/updates` 兼容跳转） | `ProtectedShell` | `OWNER` / `ADMIN`（按子面板鉴权） | 统一系统管理后台（6 大分组、15 个 Hash 子面板） |
