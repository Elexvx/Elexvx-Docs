---
title: 环境变量与配置参考
description: 完整查阅 Humite 的 Docker Compose 环境变量、Spring Boot 运行参数、8 家内置 AI 提供方变量及双实例加密密钥职责。
---

# 环境变量与配置参考

Humite 支持通过仓库根目录 `.env`（Docker Compose 部署）、操作系统环境变量或 `apps/server/src/main/resources/application.yml` 配置运行参数。修改 `.env` 后执行 `docker compose up -d` 即可重建容器使新配置生效；**切勿将包含真实密码或加密密钥的 `.env` 提交到版本库**。

## 一、Docker Compose 核心环境变量（`.env`）

以下变量由 `compose.yaml` 直接读取并映射进 `app`、`worker` 与 `postgres` 容器：

| 变量名 | 默认值 | 说明与生产建议 |
| --- | --- | --- |
| `POSTGRES_DB` | `humite` | PostgreSQL 数据库名称（首次初始化数据卷时创建） |
| `POSTGRES_USER` | `humite` | PostgreSQL 数据库用户名 |
| `POSTGRES_PASSWORD` | 示例占位值 | **必填修改**：PostgreSQL 强密码；已有数据卷时修改 `.env` 不会自动改写库内密码 |
| `HUMITE_IMAGE` | `humite:local` | `app` 与 `worker` 共用的容器镜像标签 |
| `HUMITE_PULL_POLICY` | `build` | Compose 镜像策略（本地源码构建为 `build`，使用预构建镜像可设为 `always` / `if_not_present`） |
| `HUMITE_HTTP_PORT` | `8080` | 宿主机暴露的 HTTP/API 端口（仅本机反代可写 `127.0.0.1:8080`） |
| `HUMITE_PUBLIC_BASE_URL` | `http://localhost:8080` | 站点对外权威访问根 URL，用于密码找回邮件链接与安全校验 |
| `HUMITE_SESSION_COOKIE_SECURE` | `false` | 是否为 `HUMITE_SESSION` 附加 `Secure` 属性；HTTPS 生产环境必须设为 `true` |
| `HUMITE_LIBRARY_MAIN` | `./data/library` | 宿主机或 NAS 书库目录 bind mount 源路径（容器内挂载至 `/library/main`） |
| `HUMITE_LIBRARY_NAME` | `主书库` | 首次初始化时登记的默认书库显示名称 |
| `HUMITE_UID` / `HUMITE_GID` | `1000` / `1000` | 容器内 `app` 与 `worker` 运行进程的 UID 与 GID，须具备书库目录读写权限 |
| `HUMITE_AI_SETTINGS_ENCRYPTION_KEY` | 空（自动生成） | 加密数据库中 AI 提供方 API Key 的 256-bit 稳定实例密钥 |
| `HUMITE_TWO_FACTOR_ENCRYPTION_KEY` | 空（自动生成） | 加密 TOTP 种子与个人秘阁服务端信封密钥（`VaultKeyCipher`）的 256-bit 稳定实例密钥 |
| `HUMITE_UPLOAD_MAX_FILE_SIZE` | `2147483648` | 流式上传单本图书最大字节数（默认 `2 GiB`） |
| `HUMITE_UPLOAD_MAX_BATCH_FILES` | `20` | 单次批量上传最多允许同时入队的文件数 |
| `HUMITE_UPLOAD_RETENTION` | `24h` | 未提交（`COMMITTED` 前）上传暂存会话的保留时长，超时由 Worker 自动回收 |
| `HUMITE_UPLOAD_MAX_COVER_SIZE` | `20971520` | 自定义上传封面图片最大字节数（默认 `20 MiB`） |
| `HUMITE_METADATA_OPEN_LIBRARY_ENABLED` | `true` | 是否默认启用 Open Library 公开书目源 |
| `HUMITE_METADATA_GOOGLE_API_KEY` | 空 | 可选 Google Books API Key（提升配额与检索稳定性） |
| `TZ` | `Asia/Shanghai` | 容器运行与日志时区 |

## 二、后端 `application.yml` 直接支持的环境参数

在本地裸机运行、自定义编排或高级调优场景下，Spring Boot 服务还直接读取以下环境变量：

### 数据库、端口与会话

| 变量名 | 默认值 | 用途 |
| --- | --- | --- |
| `HUMITE_API_PORT` | `8080` | Spring Boot 内嵌 Web 服务监听端口 |
| `HUMITE_DATABASE_URL` | `jdbc:postgresql://localhost:5432/humite` | JDBC 连接串（Compose 内部自动拼装指向 `postgres:5432`） |
| `HUMITE_DATABASE_USER` | `humite` | 数据库连接用户名 |
| `HUMITE_DATABASE_PASSWORD` | — | 数据库连接密码 |
| `HUMITE_DB_POOL_SIZE` | `10` | HikariCP 数据库连接池上限 |
| `HUMITE_COOKIE_SECURE` | `false` | 直接映射 `HUMITE_SESSION` 的 `Secure` 标志（Compose 中由 `HUMITE_SESSION_COOKIE_SECURE` 传入） |

### 存储路径与容量上限

| 变量名 | 容器内默认值 | 用途 |
| --- | --- | --- |
| `HUMITE_STORAGE_ROOTS_0_NAME` | `${HUMITE_LIBRARY_NAME}` | 默认书库名称 |
| `HUMITE_STORAGE_ROOTS_0_PATH` | `/library/main` | 容器内默认书库物理根路径 |
| `HUMITE_CONTENT_STORAGE_PATH` | `/var/lib/humite/content` | 私有内容根存储目录 |
| `HUMITE_ARTICLE_STORAGE_PATH` | `${HUMITE_CONTENT_STORAGE_PATH}/articles` | 文钞馆离线正文与本地化配图存储路径 |
| `HUMITE_VAULT_STORAGE_PATH` | `${HUMITE_CONTENT_STORAGE_PATH}/vault` | 个人秘阁 AES-256-GCM 密文分块存储路径（单对象上限固定 `100 MiB`，分块 `1 MiB`） |
| `HUMITE_FONT_STORAGE_PATH` | `/var/lib/humite/fonts` | 自定义阅读器字体存储路径 |
| `HUMITE_FONT_MAX_FILE_SIZE` | `26214400`（`25 MiB`） | 上传单个阅读器字体文件（WOFF2/TTF/OTF）的最大字节数 |
| `HUMITE_KEY_STORAGE_PATH` | `/var/lib/humite/keys` | 容器 entrypoint 自动生成并持久化实例密钥的目录 |

### AI 全局与 8 家内置提供方变量

虽然推荐直接在后台 **「系统设置 → AI 服务配置」**（`#services/ai`）中可视化管理提供方参数，但系统同样支持通过环境变量提供初始默认值（后台数据库保存的加密设置优先级高于环境变量默认值）：

- **全局控制变量**：
  - `HUMITE_AI_ENABLED`：全局启用或关闭 AI 辅助能力（默认 `false`）。
  - `HUMITE_AI_AUTO_MATCH`：流式上传解析完成后是否自动触发 AI 元数据候选匹配（默认 `false`）。
  - `HUMITE_AI_MAX_CANDIDATES`：单次 AI 匹配返回的候选条数上限（默认 `3`）。
  - `HUMITE_AI_TIMEOUT`：上游模型 HTTP 调用超时时长（如 `30s`）。
- **8 家内置提供方独立变量前缀**：
  系统内置 `OPENAI`、`DEEPSEEK`、`ZHIPU`、`QWEN`、`SILICONFLOW`、`ANTHROPIC`、`GEMINI`、`OLLAMA` 八个提供方标识。每个 `<PROVIDER>` 均支持以下四项环境变量：
  - `HUMITE_AI_<PROVIDER>_ENABLED`（`true` / `false`）
  - `HUMITE_AI_<PROVIDER>_BASE_URL`（自定义兼容网关或本地 Ollama 地址，如 `http://host.docker.internal:11434`）
  - `HUMITE_AI_<PROVIDER>_API_KEY`（上游平台密钥；Ollama 本地免密可留空）
  - `HUMITE_AI_<PROVIDER>_MODEL`（模型 ID，如 `deepseek-chat`、`gpt-4o-mini`、`gemini-2.5-flash` 等）

> 注意：若希望通过 Docker Compose 直接注入 `HUMITE_AI_<PROVIDER>_*` 变量，需在 `compose.yaml`（或 `compose.override.yaml`）的 `app` / `worker` `environment` 段显式透传对应变量，否则建议直接在 Web 后台 `#services/ai` 中配置并加密保存。

## 三、双实例加密密钥职责与安全红线

Humite 严格隔离两把服务端对称主密钥，**二者用途独立，严禁混用或随意轮换覆盖**：

1. **`HUMITE_AI_SETTINGS_ENCRYPTION_KEY`**
   - **保护对象**：`ai_provider_settings` 表中保存的各家大模型 API Key。
   - **丢失后果**：已保存的 AI 平台密钥无法解密，需在后台重新输入保存新的 API Key。

2. **`HUMITE_TWO_FACTOR_ENCRYPTION_KEY`**
   - **保护对象**：`two_factor_credentials` 中的用户 TOTP 种子，以及 `personal_vault` 表中所有成员秘阁 32 字节内容主密钥的服务端信封密文（`access_key_ciphertext`，域标识 `humite:vault:content-key:v1` 并兼容读取 `silvae:vault:content-key:v1`）。
   - **丢失后果**：**灾难性不可逆**——一旦丢失且无备份，所有用户已上传至秘阁的加密书籍分块将因无法解封主密钥而永久无法解密，且所有已绑定的 TOTP 验证器均会失效。

### 自动生成与备份要求

当 `.env` 中上述两个变量留空时，容器启动脚本会在 `/var/lib/humite/keys/`（位于命名卷 `humite-data` 内）首次生成随机密钥文件并在后续重启时自动读取。无论采用 `.env` 显式注入还是卷内自动生成，**都必须将这两把密钥与 PostgreSQL 数据库、应用数据卷纳入同一批次的加密离线备份**（详见[备份、恢复与日常运维](operations.md)）。
