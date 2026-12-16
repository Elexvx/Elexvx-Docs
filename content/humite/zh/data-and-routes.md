---
title: 数据库字典（74 表）、存储布局与前端路由（39 条）
description: Humite v1.0.0（015539f）完整数据与路由参考手册：收录 14 个 Flyway 迁移脚本（V1–V15）、74 张 PostgreSQL 应用与框架物理表、宿主机受管存储目录结构以及前端 App.tsx 全部 39 条路由守卫规则。
---

本页直接从 **Humite `v1.0.0`（`015539f`）** 实机 PostgreSQL 数据库元数据与 `apps/web/src/App.tsx` 源码提取，作为前后端研发、DBA 备份审计与二次开发的权威契约字典。

## 一、14 个 Flyway 数据库迁移版本演进（`V1`–`V15`）

容器启动时，Flyway 自动按序校验并执行 `apps/server/src/main/resources/db/migration/` 下的 **14 个版本脚本**（注：历史版本号 `V8` 留空跳过，总表数为 **74 张应用/框架表 + 1 张 `flyway_schema_history` = 75 张 `public` 物理表**）：

| 序号 | 版本号 | 脚本文件名 | 核心架构演进内容 |
| --- | --- | --- | --- |
| 1 | `V1` | `V1__initial_schema.sql` | 初始化用户、RBAC、馆藏、流式上传、受控文件锁、批注、文章、知识图谱、加密书库及 Spring Session/Batch 基础表 |
| 2 | `V2` | `V2__unique_reading_list_titles.sql` | 引入归一化阅读清单标题唯一性校验触发器 |
| 3 | `V3` | `V3__lower_default_password_minimum.sql` | 将初始默认密码最小长度下调为更符合家庭场景的 8 位 |
| 4 | `V4` | `V4__cap_new_password_length.sql` | 为新密码长度上限增加防 DoS 边界约束 |
| 5 | `V5` | `V5__independent_booklist_and_collection_titles.sql` | 解耦 `booklists` 与 `article_collections` 的标题命名空间，各自独立判重 |
| 6 | `V6` | `V6__remove_google_books_metadata_provider.sql` | 移除不稳定的 Google Books 书源，聚焦 Open Library 与 Wikidata |
| 7 | `V7` | `V7__widen_books_language.sql` | 扩宽 `books.language` 字段以兼容标准 BCP-47 多语言标签 |
| 8 | `V9` | `V9__user_preferred_language.sql` | `app_users` 新增个人界面语言偏好 `preferred_language`（`zh-CN` / `en`） |
| 9 | `V10` | `V10__system_updates.sql` | 新增 `system_update_settings` 与 `system_update_jobs` 支持在线更新检查与容器自升级 |
| 10 | `V11` | `V11__login_two_factor.sql` | `security_settings` 新增全站登录双因素验证开关 `login_two_factor_enabled` |
| 11 | `V12` | `V12__book_detail_enhancements.sql` | 新增 `user_book_states`（成员独立已读/归档标记），`books` 新增多书号 `identifiers` 与 `rating` |
| 12 | `V13` | `V13__user_deletion_foreign keys.sql` | 完善删除用户时的级联清理与审计日志置空外键约束 |
| 13 | `V14` | `V14__multi_format_transfer_indexes_and_advanced_settings.sql` | 扩展 10 种电子书格式检查约束，新增整馆迁移表 `library_transfer_jobs` 与运行时配额表 `advanced_settings` |
| 14 | `V15` | `V15__article_excerpt_and_normalized_term_indexes.sql` | `articles` 新增纯文本摘要 `excerpt`，并创建 `humite_normalized_term_name()` NFKC 函数索引 |

## 二、PostgreSQL 全部 74 张应用与框架物理表字典

| # | 表名 | 所属领域 | 核心字段（前 6 列摘要） | 职责与隔离契约 |
| --- | --- | --- | --- | --- |
| 1 | `advanced_settings` | 站点设置、AI、更新与批处理 | `id`, `settings`, `updated_at` | V14 新增：单行运行时高级设置表（3D 书库开关、上传大小/批量上限、草稿与回收站保留期、更新清单 URL） |
| 2 | `ai_provider_settings` | 核心业务扩展表 | `provider_id`, `label`, `provider_type`, `enabled`, `base_url`, `api_key_ciphertext` (+3) | 持久化 `ai_provider_settings` 领域状态与关联记录 |
| 3 | `ai_settings` | 站点设置、AI、更新与批处理 | `id`, `enabled`, `auto_match`, `max_candidates`, `timeout_seconds`, `updated_by` (+1) | 单行多厂商 AI 服务开关、超时策略与 AES-GCM 加密 API 密钥配置表 |
| 4 | `annotations` | 阅读、批注与随笔 | `id`, `user_id`, `book_id`, `annotation_type`, `locator`, `quote` (+5) | 账号严格隔离的五色三样式书籍划线、批注与书签主表 |
| 5 | `app_users` | 认证与用户治理 | `id`, `username`, `display_name`, `password_hash`, `role`, `status` (+6) | 系统账户主表（用户名、BCrypt密码哈希、角色、显示名、语言偏好、强改密标记） |
| 6 | `article_asset_links` | 核心业务扩展表 | `article_id`, `asset_id` | 持久化 `article_asset_links` 领域状态与关联记录 |
| 7 | `article_assets` | 网页剪藏与合集 | `id`, `owner_id`, `mime` | 剪藏文章内嵌插图本地化离线存储文件映射表 |
| 8 | `article_collection_articles` | 核心业务扩展表 | `collection_id`, `article_id`, `position` | 持久化 `article_collection_articles` 领域状态与关联记录 |
| 9 | `article_collections` | 网页剪藏与合集 | `id`, `owner_id`, `title`, `description`, `visibility`, `revision` (+2) | 主题文章合集主表（支持私有、成员共享与公开） |
| 10 | `article_posts` | 核心业务扩展表 | `id`, `article_id`, `user_id`, `author_name`, `title`, `markdown` (+4) | 持久化 `article_posts` 领域状态与关联记录 |
| 11 | `article_reading` | 核心业务扩展表 | `article_id`, `user_id`, `state`, `revision` | 持久化 `article_reading` 领域状态与关联记录 |
| 12 | `articles` | 网页剪藏与合集 | `id`, `owner_id`, `title`, `author`, `source_url`, `published_at` (+11) | 离线剪藏网页与公众号文章主表（标题、作者、来源 URL、净化 HTML、V15 纯文本摘要 excerpt、可见范围） |
| 13 | `audit_events` | 核心业务扩展表 | `id`, `actor_id`, `event_type`, `subject_type`, `subject_id`, `source_path` (+8) | 持久化 `audit_events` 领域状态与关联记录 |
| 14 | `authors` | 馆藏编目与分类 | `id`, `name`, `sort_name` | 归一化作者与译者词典主表（含 NFKC 函数索引） |
| 15 | `batch_job_execution` | 站点设置、AI、更新与批处理 | `job_execution_id`, `version`, `job_instance_id`, `create_time`, `start_time`, `end_time` (+4) | Spring Batch 作业执行运行周期与退出状态表 |
| 16 | `batch_job_execution_context` | 站点设置、AI、更新与批处理 | `job_execution_id`, `short_context`, `serialized_context` | Spring Batch 作业级断点续跑上下文状态表 |
| 17 | `batch_job_execution_params` | 站点设置、AI、更新与批处理 | `job_execution_id`, `parameter_name`, `parameter_type`, `parameter_value`, `identifying` | Spring Batch 作业启动输入参数记录表 |
| 18 | `batch_job_instance` | 站点设置、AI、更新与批处理 | `job_instance_id`, `version`, `job_name`, `job_key` | Spring Batch 批处理作业逻辑实例元数据表 |
| 19 | `batch_step_execution` | 站点设置、AI、更新与批处理 | `step_execution_id`, `version`, `step_name`, `job_execution_id`, `create_time`, `start_time` (+13) | Spring Batch 步骤级读写计数与提交统计表 |
| 20 | `batch_step_execution_context` | 站点设置、AI、更新与批处理 | `step_execution_id`, `short_context`, `serialized_context` | Spring Batch 步骤级断点持久化上下文表 |
| 21 | `book_authors` | 馆藏编目与分类 | `book_id`, `author_id`, `position`, `contributor_role` | 书籍与作者/译者多对多有序关联表 |
| 22 | `book_categories` | 馆藏编目与分类 | `book_id`, `category_id`, `created_by`, `created_at` | 书籍与自定义分类多对多关联表 |
| 23 | `book_content_claims` | 核心业务扩展表 | `fingerprint`, `book_id`, `updated_at` | 持久化 `book_content_claims` 领域状态与关联记录 |
| 24 | `book_cover_assets` | 核心业务扩展表 | `id`, `book_id`, `library_root_id`, `relative_path`, `fingerprint`, `mime_type` (+7) | 持久化 `book_cover_assets` 领域状态与关联记录 |
| 25 | `book_files` | 存储、上传与文件事务 | `id`, `book_id`, `library_root_id`, `relative_path`, `normalized_path`, `format` (+13) | 物理磁盘电子书文件定位、状态与存储根目录映射表 |
| 26 | `book_knowledge` | 发现、书单与知识图谱 | `book_id`, `file_id`, `fingerprint`, `status`, `operation_id`, `started_at` (+5) | 单书 AI 原文引证知识点抽取结果（JSONB points 含 name/quote/locator）与状态表 |
| 27 | `book_knowledge_terms` | 发现、书单与知识图谱 | `book_id`, `term_id`, `created_at` | 书籍与归一化知识概念节点多对多索引表 |
| 28 | `book_reviews` | 核心业务扩展表 | `id`, `book_id`, `user_id`, `author_name`, `title`, `markdown` (+4) | 持久化 `book_reviews` 领域状态与关联记录 |
| 29 | `book_tags` | 馆藏编目与分类 | `book_id`, `tag_id` | 书籍与自定义标签多对多关联表 |
| 30 | `book_uploads` | 存储、上传与文件事务 | `id`, `requested_by`, `library_root_id`, `original_filename`, `staging_path`, `format` (+24) | 多格式流式上传暂存草稿与解析/富化状态机主表（10 种格式） |
| 31 | `booklist_entries` | 发现、书单与知识图谱 | `booklist_id`, `book_id`, `sort_order`, `created_at`, `updated_at` | 书单内包含书籍及自定义排序序号关联表 |
| 32 | `booklists` | 发现、书单与知识图谱 | `id`, `owner_id`, `kind`, `visibility`, `title`, `description` (+4) | 官方与个人主题书单主表（OFFICIAL/PERSONAL × PRIVATE/MEMBERS/PUBLIC） |
| 33 | `books` | 馆藏编目与分类 | `id`, `title`, `sort_title`, `subtitle`, `primary_author`, `description` (+17) | 正式藏书核心主表（标题、副标题、简介、出版社、出版日期、多书号 identifiers、评分 rating、字数） |
| 34 | `catalog_duplicate_candidates` | 核心业务扩展表 | `library_root_id`, `normalized_path`, `relative_path`, `quick_fingerprint`, `fingerprint`, `existing_book_id` (+2) | 持久化 `catalog_duplicate_candidates` 领域状态与关联记录 |
| 35 | `catalog_state` | 馆藏编目与分类 | `id`, `revision` | 单行全馆目录全局修订版本号表（驱动前端与 3D 书库缓存刷新） |
| 36 | `categories` | 馆藏编目与分类 | `id`, `name`, `description`, `sort_order`, `created_by`, `created_at` (+1) | 自定义馆藏分类树定义与排序表 |
| 37 | `content_storage_scans` | 核心业务扩展表 | `kind`, `path_hash`, `last_scan_at` | 持久化 `content_storage_scans` 领域状态与关联记录 |
| 38 | `display_catalog` | 核心业务扩展表 | `id`, `revision`, `updated_at` | 持久化 `display_catalog` 领域状态与关联记录 |
| 39 | `display_catalog_entries` | 馆藏编目与分类 | `id`, `catalog_id`, `book_id`, `sort_order`, `created_by`, `created_at` (+1) | 向未登录访客公开陈列的白名单书籍与展示顺序表 |
| 40 | `file_leases` | 存储、上传与文件事务 | `id`, `book_file_id`, `holder_id`, `lease_type`, `acquired_at`, `expires_at` | 活跃阅读流与物理文件写事务互斥/共享租约锁表 |
| 41 | `file_operation_previews` | 存储、上传与文件事务 | `token`, `requested_by`, `operation_type`, `book_file_id`, `recycle_bin_entry_id`, `file_version_id` (+11) | 5 分钟有效期的两阶段物理文件变更预览快照令牌表 |
| 42 | `file_operations` | 存储、上传与文件事务 | `id`, `idempotency_key`, `requested_by`, `preview_token`, `operation_type`, `status` (+17) | 受控物理文件操作（重命名/写回元数据/移入回收站/恢复）异步任务表 |
| 43 | `file_versions` | 存储、上传与文件事务 | `id`, `book_file_id`, `library_root_id`, `version_path`, `source_path`, `fingerprint` (+6) | 元数据写回或覆盖前在 .humite-versions 留存的回滚历史版本表 |
| 44 | `knowledge_terms` | 发现、书单与知识图谱 | `id`, `normalized_value`, `value`, `label`, `created_at` | 全馆跨书归一化知识点概念节点词典表 |
| 45 | `language_terms` | 核心业务扩展表 | `id`, `normalized_value`, `value`, `label`, `created_at` | 持久化 `language_terms` 领域状态与关联记录 |
| 46 | `library_roots` | 存储、上传与文件事务 | `id`, `name`, `configured_path`, `canonical_path`, `status`, `can_read` (+9) | 受管书库物理根目录注册表（名称、路径、默认主库标记、健康状态） |
| 47 | `library_transfer_jobs` | 存储、上传与文件事务 | `id`, `kind`, `status`, `requested_by`, `library_root_id`, `source_name` (+9) | V14 新增：整馆 ZIP 归档批量导出、上传导入与服务器目录扫描异步任务表 |
| 48 | `mail_settings` | 站点设置、AI、更新与批处理 | `id`, `enabled`, `host`, `port`, `security`, `username` (+4) | 单行 SMTP 邮件服务器加密凭据与发信人配置表 |
| 49 | `metadata_lookup_cache` | 核心业务扩展表 | `provider`, `query_hash`, `normalized_response`, `expires_at`, `created_at` | 持久化 `metadata_lookup_cache` 领域状态与关联记录 |
| 50 | `metadata_provider_settings` | 馆藏编目与分类 | `provider_id`, `enabled`, `updated_by`, `updated_at` | 外部公开书目源（Open Library / Wikidata）启用开关与优先级表 |
| 51 | `password_policy` | 认证与用户治理 | `id`, `min_length`, `require_uppercase`, `require_lowercase`, `require_digit`, `require_special` | 单行密码复杂度策略表（最小/最大长度与字符类别要求） |
| 52 | `personal_vault` | 端到端加密书库 | `user_id`, `envelope`, `revision`, `access_key_ciphertext` | 用户个人加密书库实例密钥封装信封表（access_key_ciphertext 保护 32B 随机主密钥） |
| 53 | `reader_fonts` | 阅读、批注与随笔 | `id`, `display_name`, `family_name`, `font_kind`, `source`, `status` (+10) | 管理员上传的自定义阅读器字体文件元数据与启用状态表 |
| 54 | `reading_positions` | 阅读、批注与随笔 | `user_id`, `book_id`, `locator`, `progress`, `device_id`, `updated_at` | 账号严格隔离的个人阅读定位锚点（CFI / 页码）与进度百分比表 |
| 55 | `reading_time_daily` | 阅读、批注与随笔 | `user_id`, `book_id`, `reading_date`, `seconds`, `updated_at` | 账号严格隔离的每日单书累计阅读秒数统计表（驱动书库概览图表） |
| 56 | `recovery_mailboxes` | 核心业务扩展表 | `user_id`, `email` | 持久化 `recovery_mailboxes` 领域状态与关联记录 |
| 57 | `recovery_tokens` | 核心业务扩展表 | `token_hash`, `user_id`, `purpose`, `email`, `password_hash`, `expires_at` | 持久化 `recovery_tokens` 领域状态与关联记录 |
| 58 | `recycle_bin_entries` | 存储、上传与文件事务 | `id`, `book_file_id`, `library_root_id`, `original_path`, `trash_path`, `fingerprint` (+6) | .humite-trash 回收站暂存书籍快照与到期自动清理时间表 |
| 59 | `role_permission_policy` | 认证与用户治理 | `id`, `revision`, `grants`, `updated_by`, `updated_at` | 单行 64 项 RBAC 角色权限授予矩阵（JSONB grants + 乐观锁 revision） |
| 60 | `security_settings` | 认证与用户治理 | `id`, `registration_enabled`, `updated_at`, `session_max_minutes`, `login_two_factor_enabled`, `login_two_factor_revision` | 单行全局登录安全策略表（开放注册、会话时长、登录 2FA 总开关、乐观锁 revision） |
| 61 | `series` | 馆藏编目与分类 | `id`, `name`, `sort_name` | 丛书系列词典表（关联书籍卷次） |
| 62 | `session_revocation` | 认证与用户治理 | `session_primary_id`, `revoke_at` | 用户级会话吊销水位线表（按 revoked_before 秒级踢出全部历史会话） |
| 63 | `site_settings` | 站点设置、AI、更新与批处理 | `id`, `settings`, `updated_at` | 单行站点品牌、默认语言、SEO 收录开关与页脚备案信息表 |
| 64 | `spring_session` | 认证与用户治理 | `primary_id`, `session_id`, `creation_time`, `last_access_time`, `max_inactive_interval`, `expiry_time` (+1) | Spring Session JDBC 持久化会话主表（HUMITE_SESSION） |
| 65 | `spring_session_attributes` | 认证与用户治理 | `session_primary_id`, `attribute_name`, `attribute_bytes` | Spring Session JDBC 会话属性键值序列化表 |
| 66 | `system_update_state` | 核心业务扩展表 | `id`, `auto_check_enabled`, `channel`, `check_interval_hours`, `last_checked_at`, `check_lease_until` (+15) | 持久化 `system_update_state` 领域状态与关联记录 |
| 67 | `system_upgrade_jobs` | 核心业务扩展表 | `id`, `target_tag`, `target_version`, `from_version`, `channel`, `strategy` (+11) | 持久化 `system_upgrade_jobs` 领域状态与关联记录 |
| 68 | `tags` | 馆藏编目与分类 | `id`, `name` | 归一化馆藏标签词典表（含 NFKC 函数索引） |
| 69 | `two_factor_credentials` | 认证与用户治理 | `user_id`, `secret_ciphertext`, `credential_version`, `pending_ciphertext`, `pending_id`, `pending_expires_at` (+3) | 用户已激活的 TOTP 双因素密钥密文与验证时间记录 |
| 70 | `two_factor_recovery_codes` | 认证与用户治理 | `user_id`, `code_hash` | 10 组一次性恢复备用码单向哈希表（已用时间标记） |
| 71 | `user_book_states` | 馆藏编目与分类 | `user_id`, `book_id`, `is_read`, `archived`, `updated_at` | V12 新增：成员个人对单书的独立「已读 is_read」与「归档 archived」状态表 |
| 72 | `vault_chunks` | 端到端加密书库 | `user_id`, `object_id`, `chunk_index`, `storage_id`, `digest` | 加密书库 1 MiB 密文分块磁盘路径、IV 与完整性索引表 |
| 73 | `vault_objects` | 端到端加密书库 | `id`, `user_id`, `manifest`, `state`, `revision`, `created_at` (+1) | 加密书库逻辑文件对象表（元数据与阅读进度均为客户端 AES-GCM 密文） |
| 74 | `vault_policy` | 端到端加密书库 | `id`, `enabled`, `revision` | 单行全站加密书库启用策略与乐观锁版本表 |

## 三、受管磁盘目录契约

除 PostgreSQL 外，所有二进制大对象均按受控目录层次落盘，绝不将百兆电子书塞入数据库 `BYTEA`：

| 容器路径 | 内部子目录 / 文件 | 职责与并发安全机制 |
| --- | --- | --- |
| `/library/main`（及分馆） | `<规范化书名与文件>` | 正式入库的 10 种格式电子书原件，受 `file_leases` 读写租约保护 |
| `/library/main` | `.humite-staging/` | 上传完成待人工确认入库的草稿暂存文件（默认 24h 未确认自动回收） |
| `/library/main` | `.humite-versions/` | 执行元数据写回原书前自动保留的原始文件回滚快照（默认保留 30d） |
| `/library/main` | `.humite-trash/` | 移入回收站的物理原文件（默认保留 30d，支持一键原位恢复） |
| `/var/lib/humite` | `keys/ai-settings-encryption-key` | `entrypoint.sh` 自动生成的 256-bit AI 凭据主密钥（权限 `600`） |
| `/var/lib/humite` | `keys/two-factor-encryption-key` | `entrypoint.sh` 自动生成的 256-bit TOTP 与加密书库信封主密钥（权限 `600`） |
| `/var/lib/humite` | `content/articles/` | 网页与公众号剪藏文章的离线本地化图片资产 |
| `/var/lib/humite` | `content/vault/<userId>/` | 按用户隔离的 `1 MiB` `AES-256-GCM` 密文分块文件 |
| `/var/lib/humite` | `fonts/` | 管理员上传的 `.ttf / .otf / .woff / .woff2` 自定义阅读字体 |
| `/tmp/humite` | `tmpfs` 内存盘 | 上传流式接收与 ZIP 导入导出高速临时缓冲 |

## 四、前端 `App.tsx` 全部 39 条路由与守卫矩阵

前端路由外层统一包裹 `<SetupGate>`（未初始化时强制跳转 `/setup`），内部划分为 **独立认证壳（6 条）**、**`PublicShell` 公开/可选登录壳（14 条）**、**`ProtectedShell` 强制登录壳（18 条）** 及 **根路径重定向（1 条）**，合计 **39 条 `<Route>` 声明**（含 23 条核心业务页面、15 条历史路径平滑兼容重定向与 1 条 `*` 404 兜底）：

| # | 路由路径 | 外层路由壳 | 渲染组件 / 重定向目标 | 访问与权限说明 |
| --- | --- | --- | --- | --- |
| 1 | `/` | 顶层路由 | 重定向至 `/library` | 站点默认首页入口 |
| 2 | `/setup` | 独立认证壳 | `SetupPage` | 仅在无 `OWNER` 时开放；初始化后自动跳回书库 |
| 3 | `/login` | 独立认证壳 | `LoginPage` | 密码登录与可选全站登录 2FA 挑战页 |
| 4 | `/register` | 独立认证壳 | `RegisterPage` | 仅当 `security_settings.registration_enabled` 开启时允许注册 |
| 5 | `/forgot-password` | 独立认证壳 | `RecoveryPage` | 基于恢复邮箱验证码的自助重置密码页 |
| 6 | `/recover` | 独立认证壳 | `RecoverRedirect` → `/forgot-password` | 兼容旧版找回密码链接重定向 |
| 7 | `/change-password` | `RequireAuth(passwordChangeOnly)` | `ChangePasswordPage` | 临时密码首次登录强制改密隔离页 |
| 8 | `/library` | `PublicShell` | `LibraryPage` | 藏书楼全部藏书主书架（访客仅见公开藏书） |
| 9 | `/library/books/:bookId` | `PublicShell` | `BookDetailPage` | 书籍详情、个人已读/归档标记、评分与书评 |
| 10 | `/reader/:bookId` | `PublicShell` | `ReaderPage` | 三引擎多格式在线阅读工作台 |
| 11 | `/virtual-library` | `PublicShell` | `VirtualLibraryRoute` | 三维明式藏书阁「观文藏阁」（受 `virtualLibraryEnabled` 控制） |
| 12 | `/knowledge-graph` | `PublicShell` | `KnowledgeGraphPage` | 基于原文证据的全馆跨书力导向知识图谱 |
| 13 | `/discover` | `PublicShell` | `DiscoverPage` | 发现频道（推荐 / 书单 / 文章合集三页签） |
| 14 | `/discover/recommendations/:shelfId` | `PublicShell` | `RecommendationDetailPage` | 专题推荐书架完整列表页 |
| 15 | `/booklists/:booklistId` | `PublicShell` | `BooklistDetailPage` | 书单详情与条目编排页 |
| 16 | `/articles` | `PublicShell` | `ArticlesPage` | 网页与公众号离线剪藏画廊与剪藏抽屉 |
| 17 | `/articles/:articleId` | `PublicShell` | `ArticleReaderPage` | 离线剪藏文章沉浸式阅读与批注页 |
| 18 | `/search` | `PublicShell` | `SearchPage` | 跨书籍、文章、书单与个人笔记全局搜索页 |
| 19 | `/booklists` | `PublicShell` | 重定向至 `/discover?tab=booklists` | 兼容独立书单列表旧路径 |
| 20 | `/categories` | `PublicShell` | `LegacyCategoryRedirect` → `/library?advanced=1` | 兼容旧分类路由自动展开高级学科筛选 |
| 21 | `/categories/:categoryId` | `PublicShell` | `LegacyCategoryRedirect` → `/library?category=...&advanced=1` | 兼容指定分类 ID 深链跳转 |
| 22 | `/library/overview` | `ProtectedShell` | `LibraryOverviewPage` | 登录成员专属阅读统计概览与本周时长趋势 |
| 23 | `/library/uploads/:uploadId` | `ProtectedShell` | `MetadataEditPage` | 上传暂存草稿核对、书源/AI 补全与确认入库 |
| 24 | `/library/books/:bookId/edit` | `ProtectedShell` | `MetadataEditPage` | 已入库书籍书目与 2:3 封面回改页 |
| 25 | `/article-collections/:collectionId` | `ProtectedShell` | `ArticleCollectionDetailPage` | 文章合集详情与文章编排页 |
| 26 | `/annotations` | `ProtectedShell` | `ReadingNotesIndex` (`ReadingNotesPage`) | 阅读笔记总览（自动兼容旧查询参数跳转） |
| 27 | `/annotations/books` | `ProtectedShell` | `ReadingNotesPage(kind="BOOK")` | 书籍五色划线批注与书籍随笔专栏 |
| 28 | `/annotations/articles` | `ProtectedShell` | `ReadingNotesPage(kind="ARTICLE")` | 文章五色划线批注与文章随笔专栏 |
| 29 | `/annotations/posts/:kind/:postId` | `ProtectedShell` | `ReadingPostPage` | Markdown 长篇阅读随笔阅读与原位编辑页 |
| 30 | `/vault` | `ProtectedShell` | `VaultPage` | TOTP 双因素门禁与浏览器端加密书库 |
| 31 | `/profile` | `ProtectedShell` | `ProfilePage` | 个人语言偏好、用户名/昵称、改密与个人 2FA |
| 32 | `/settings` | `ProtectedShell` | `SettingsPage` | 7 大分组 17 面板后台治理中心（按 `#hash` 切换面板） |
| 33 | `/article-collections` | `ProtectedShell` | 重定向至 `/discover?tab=collections` | 兼容独立合集列表旧路径 |
| 34 | `/library/all` | `ProtectedShell` | `LegacyLibraryRedirect` → `/library` | 兼容旧全部藏书路径 |
| 35 | `/display-books` | `ProtectedShell` | `LegacyLibraryRedirect` → `/library` | 兼容旧公开展示列表路径 |
| 36 | `/settings/display-books` | `ProtectedShell` | `LegacyLibraryRedirect` → `/library` | 兼容旧公开藏书设置路径 |
| 37 | `/annotations/all` | `ProtectedShell` | `LegacyNotesOverviewRedirect` → `/annotations` | 兼容旧全部笔记路径 |
| 38 | `/recycle-bin` 及 `/admin/*`（6 条） | `ProtectedShell` | 重定向至 `/settings#...` 对应锚点 | 包含 `/recycle-bin`、`/admin/library-roots`、`/admin/users`、`/admin/file-operations`、`/admin/reader-fonts`、`/admin/recycle-bin`、`/admin/updates` 平滑映射（注：`App.tsx` 中含 `/recycle-bin` + 6 条 `/admin/*` 共 15 条兼容重定向） |
| 39 | `*` | `ProtectedShell` | `NotFoundPage` | 未匹配前端深链的本地化 404 页面 |

下一章查看 `.env` 启动环境变量与 `#advanced` 数据库运行时配置的完整边界对照：[环境变量与运行时配置参考](configuration.md)。
