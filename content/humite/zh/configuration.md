---
title: 环境变量与运行时配置参考
description: Humite v1.0.0 配置架构全解：严格区分容器启动级 .env 基础设施环境变量、entrypoint.sh 自动密钥托管机制以及后台「高级设置（#advanced）」数据库热生效参数。
---

在 **Humite `v1.0.0`（`015539f`）** 中，配置体系完成了彻底的「基础设施与业务配额解耦」重构：**旧版繁琐的 `.env.example` 已被正式移除**；容器启动只需要极简的 3 行基础设施参数，而所有上传体积限制、批量上限、保留天数与 3D 书库开关均已迁入后台数据库单行表 `advanced_settings`，在网页修改后**零重启即时生效**。

## 一、`deploy.sh` 自动生成的极简 `.env` 与可选基础设施变量

执行 `bash docker/deploy.sh` 时，若项目根目录不存在 `.env`，脚本会自动以 `0600` 权限生成包含随机数据库密码的最小配置。全部受支持的 `.env` / Compose 环境变量如下：

| 变量名 | 默认值 | 必填 | 作用说明 |
| --- | --- | --- | --- |
| `POSTGRES_PASSWORD` | `deploy.sh` 自动生成随机串 | 是 | PostgreSQL 数据库连接密码（`app`、`worker` 与 `postgres` 共享） |
| `POSTGRES_DB` | `humite` | 否 | PostgreSQL 数据库实例名 |
| `POSTGRES_USER` | `humite` | 否 | PostgreSQL 数据库用户名 |
| `HUMITE_HTTP_PORT` | `8080` | 否 | `app` 容器映射到宿主机的 HTTP 监听端口 |
| `HUMITE_LIBRARY_MAIN` | `./data/library` | 否 | 默认主书库在宿主机上的挂载目录路径 |
| `HUMITE_LIBRARY_NAME` | `主书库` | 否 | 默认主书库（索引 `0`）在界面上展示的名称 |
| `HUMITE_IMAGE` | `ghcr.io/elexvx/humite:latest` | 否 | 部署与在线升级拉取的容器镜像地址 |
| `HUMITE_PUBLIC_BASE_URL` | `http://localhost:8080` | 否 | 站点外部基准 URL（用于邮件找回密码链接与 SEO 元数据） |
| `HUMITE_COOKIE_SECURE` | `false` | 否 | 是否为 `HUMITE_SESSION` 附加 `Secure` 属性（仅在全程 `HTTPS` 下设为 `true`） |
| `HUMITE_UID` / `HUMITE_GID` | `1000` / `1000` | 否 | `app` 与 `worker` 容器运行的用户与组 ID（用于对齐群晖/威联通 NAS 共享目录权限） |
| `TZ` | `Asia/Shanghai` | 否 | 容器与数据库日志时区 |
| `HUMITE_APP_SCAN_WATCH_ENABLED` | `false` | 否 | 是否在 `app` 节点启用文件系统监听（默认由后台任务与显式扫描接管） |
| `HUMITE_UPDATES_DOCKER_PULL_TIMEOUT` | `15m` | 否 | 应用内在线升级拉取新镜像的超时阈值 |

## 二、实例级双 256-bit 加密主密钥自动持久化机制

书林在落盘第三方 AI 平台 API Key 以及用户双因素/加密书库主密钥信封时，分别使用两把独立的 256-bit 对称主密钥：

| Spring 环境变量 | 容器密钥卷自动托管路径 | 保护的核心敏感数据 |
| --- | --- | --- |
| `HUMITE_AI_SETTINGS_ENCRYPTION_KEY` | `/var/lib/humite/keys/ai-settings-encryption-key` | `ai_settings` 与 `mail_settings` 中的第三方 API Key / SMTP 密码密文 |
| `HUMITE_TWO_FACTOR_ENCRYPTION_KEY` | `/var/lib/humite/keys/two-factor-encryption-key` | `two_factor_credentials` TOTP 种子密文与 `personal_vault.access_key_ciphertext` 32B 主密钥信封 |

**密钥解析优先级（`docker/entrypoint.sh`）**：
1. 若环境变量中已显式传入非空密钥字符串，优先采用环境变量值；
2. 否则自动检查 `HUMITE_KEY_STORAGE_PATH`（默认 `/var/lib/humite/keys`）下对应的密钥文件；
3. 若首次启动尚不存在文件，则使用密码学安全随机数自动生成 64 位十六进制（256-bit）密钥并写入 `0600` 文件持久化于 `humite-data` 卷中。

## 三、多书库分馆挂载索引变量（`HUMITE_STORAGE_ROOTS_N_*`）

Spring Boot 配置绑定支持按数组下标 `0, 1, 2...` 注册任意数量的物理书库卷（必须在 `app` 与 `worker` 两个服务中保持完全一致的环境变量与 `volumes` 映射）：

- `HUMITE_STORAGE_ROOTS_0_NAME` / `HUMITE_STORAGE_ROOTS_0_PATH`（默认主书库：`/library/main`）
- `HUMITE_STORAGE_ROOTS_1_NAME` / `HUMITE_STORAGE_ROOTS_1_PATH`（第二分馆，例如 `/library/archive`）

## 四、数据库热生效「高级设置（`advanced_settings`）」参数字典

以下配额参数已全部移出 `.env`，由站点所有者在 **「管理设置 → 高级设置（`#advanced`）」**（对应 `GET / PUT /api/v1/advanced-settings`）在线调整并即时生效：

| JSON 字段名 | 数据库列名 | 默认值 | 允许取值范围 | 运行时作用 |
| --- | --- | --- | --- | --- |
| `virtualLibraryEnabled` | `virtual_library_enabled` | `true` | `true` / `false` | 控制全站是否开放 `/virtual-library`（3D 观文藏阁）入口 |
| `uploadMaxFileSizeBytes` | `upload_max_file_size_bytes` | `2147483648`（`2048 MB`） | `1 MB` – `100 GB` | 单本上传电子书允许的最大字节体积 |
| `uploadMaxBatchFiles` | `upload_max_batch_files` | `20` | `1` – `500` | 前端单次拖拽批量上传允许的最大文件数 |
| `uploadRetentionHours` | `upload_retention_hours` | `24` | `1` – `720` 小时 | 未点击「确认入库」的暂存上传草稿保留小时数 |
| `uploadMaxCoverSizeBytes` | `upload_max_cover_size_bytes` | `20971520`（`20 MB`） | `1 MB` – `100 MB` | 自定义替换书封图片允许的最大字节数 |
| `fontMaxFileSizeBytes` | `font_max_file_size_bytes` | `26214400`（`25 MB`） | `1 MB` – `200 MB` | 上传自定义阅读器字体文件允许的最大字节数 |
| `recycleBinRetentionDays` | `recycle_bin_retention_days` | `30` | `1` – `3650` 天 | `.humite-trash` 回收站条目自动物理清理前的保留天数 |
| `fileVersionsRetentionDays` | `file_versions_retention_days` | `30` | `1` – `3650` 天 | `.humite-versions` 历史文件回滚副本的保留天数 |
| `updatesManifestUrl` | `updates_manifest_url` | 官方 GitHub Releases 源 | 合法 `HTTPS` URL 或留空 | 在线版本更新检查使用的自定义版本清单地址 |

下一章查阅版本平滑升级机制与 `docker-socket-proxy` 安全自更新架构：[版本升级与数据库自动迁移](upgrading.md)。
