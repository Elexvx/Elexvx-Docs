---
title: 环境变量与运行参数全表（研发文档）
description: Humite v1.0.0 研发与运维配置字典：完整列出 .env 与 compose.yaml 容器环境变量、Spring Boot api/worker Profile 参数、双 256-bit 自动密钥机制、在线更新参数与 8 大 AI 平台配置。
---

本页属于**研发文档**，完整汇总 `compose.yaml`、`.env.example`、`docker/entrypoint.sh` 与 `apps/server/src/main/resources/application.yml` 支持的全部运行参数、默认值与校验约束。

## 一、`.env` 与 `compose.yaml` 核心容器环境变量

### 1. 网络端口、书库挂载、容器权限与数据库参数

| 环境变量名 | 默认值 | 作用范围 | 详细说明与约束 |
| --- | --- | --- | --- |
| `SPRING_PROFILES_ACTIVE` | `api`（`app`）/ `worker`（`worker`） | 容器内部 | 控制进程角色：`api` 暴露 Web 与 REST 服务；`worker` 执行异步上传解析、受控文件事务与定时巡检 |
| `HUMITE_HTTP_PORT` | `8080` | 宿主机端口映射 | 宿主机对外监听 HTTP 端口，映射至 `app` 容器内部 `HUMITE_API_PORT`（`8080`） |
| `HUMITE_PUBLIC_BASE_URL` | `http://localhost:8080` | `app` + `worker` | 站点对外公开基准 URL（用于构造密码恢复邮件回调链接等） |
| `HUMITE_LIBRARY_MAIN` | `./data/library` | 宿主机挂载源 | 宿主机电子书库物理目录路径，在 `app` 与 `worker` 容器内统一挂载至 `/library/main`（即 `HUMITE_STORAGE_ROOTS_0_PATH`） |
| `HUMITE_LIBRARY_NAME` | `主书库` | `app` + `worker` | 默认主书库在界面中的显示名称（注入 `HUMITE_STORAGE_ROOTS_0_NAME`） |
| `HUMITE_UID` / `HUMITE_GID` | `1000` / `1000` | `app` + `worker` | 容器运行进程 UID 与 GID，NAS 部署时建议与宿主机藏书共享目录属主对齐 |
| `POSTGRES_DB` | `humite` | `postgres` + 应用 | PostgreSQL 18 数据库名（`compose.yaml` 自动拼装 `HUMITE_DATABASE_URL`） |
| `POSTGRES_USER` | `humite` | `postgres` + 应用 | PostgreSQL 连接用户名（映射至 `HUMITE_DATABASE_USER`） |
| `POSTGRES_PASSWORD` | **必填**（`deploy.sh` 自动生成） | `postgres` + 应用 | 数据库连接强密码（未设置时 `compose.yaml` 校验拦截拒绝启动；映射至 `HUMITE_DATABASE_PASSWORD`） |
| `HUMITE_DB_POOL_SIZE` | `16` | `app` + `worker` | HikariCP 连接池最大活跃连接数（`minimum-idle=2`，低内存 NAS 可下调至 `8`） |
| `TZ` | `Asia/Shanghai` | 全容器栈 | 应用日志、每日阅读统计与数据库时区 |

### 2. 会话安全、内部存储路径与双 256-bit 加密主密钥

| 环境变量名 | 默认值 | 作用范围 | 详细说明与约束 |
| --- | --- | --- | --- |
| `HUMITE_COOKIE_SECURE`（兼容 `HUMITE_SESSION_COOKIE_SECURE`） | `false` | `app` | 设为 `true` 时为 `HUMITE_SESSION`（`HttpOnly`、`SameSite=Strict`）注入 `Secure` 标志；HTTPS 反向代理对外暴露时必开，局域网明文 HTTP 访问必须保持 `false` |
| `HUMITE_TWO_FACTOR_ENCRYPTION_KEY` | 留空自动生成持久化 | `app` + `worker` | 保护 TOTP 种子与个人加密书库主密钥信封的实例密钥。`deploy.sh` 会自动生成 64 位十六进制随机串写入 `.env`；若留空，`entrypoint.sh` 会在 `/var/lib/humite/keys/two-factor-encryption-key` 中自动生成并跨重启复用。一旦写入加密书库数据，严禁丢失或随意轮换 |
| `HUMITE_AI_SETTINGS_ENCRYPTION_KEY` | 留空自动生成持久化 | `app` + `worker` | 保护数据库内 AI 平台 API Key 与 SMTP 邮箱密码的对称主密钥。留空时由 `entrypoint.sh` 自动持久化至 `/var/lib/humite/keys/ai-settings-encryption-key`（也可通过 `openssl rand -hex 32` 显式指定） |
| `HUMITE_FONT_STORAGE_PATH` | `/var/lib/humite/fonts` | `app` + `worker` | 自定义阅读字体存储目录（位于 `humite-data` 卷） |
| `HUMITE_CONTENT_STORAGE_PATH` | `/var/lib/humite/content` | `app` + `worker` | 剪藏文章离线资源（`articles/`）与加密书库分块（`vault/`）存储根目录（禁止符号链接，支持以 `HUMITE_ARTICLE_STORAGE_PATH` / `HUMITE_VAULT_STORAGE_PATH` 单独覆盖为独立绝对路径） |
| `HUMITE_KEY_STORAGE_PATH` | `/var/lib/humite/keys` | `app` + `worker` | 自动生成主密钥文件的受保护持久化目录（权限 `0600`） |

### 3. 上传配额、外部书源与在线更新参数

| 环境变量名 | 默认值 | 说明 |
| --- | --- | --- |
| `HUMITE_UPLOAD_MAX_FILE_SIZE` | `2147483648`（`2 GiB`） | 单本 `.epub` / `.pdf` 上传体积上限（字节） |
| `HUMITE_UPLOAD_MAX_BATCH_FILES` | `20` | 单次批量流式上传最大文件数 |
| `HUMITE_UPLOAD_RETENTION` | `24h` | 未确认入库的上传草稿保留时长 |
| `HUMITE_UPLOAD_MAX_COVER_SIZE` | `20971520`（`20 MiB`） | 书籍封面图片上传体积上限（字节） |
| `HUMITE_FONT_MAX_FILE_SIZE` | `26214400`（`25 MiB`） | 单个自定义字体文件（`WOFF2`/`WOFF`/`TTF`/`OTF`）上传上限 |
| `HUMITE_METADATA_OPEN_LIBRARY_ENABLED` | `true` | 首次初始化时是否默认开启 Open Library 在线书目匹配 |
| `HUMITE_IMAGE` / `HUMITE_PULL_POLICY` | `ghcr.io/johntao2004/humite:latest` / `missing` | 容器镜像仓库坐标与拉取策略，亦供系统在线更新模块比对目标镜像 |
| `HUMITE_UPDATES_GITHUB_OWNER` / `HUMITE_UPDATES_GITHUB_REPO` | `johntao2004` / `Humite` | 在线检查更新所查询的 GitHub 仓库坐标（可选配 `HUMITE_UPDATES_GITHUB_TOKEN` 提升 API 限额） |
| `HUMITE_UPDATES_UPGRADE_MODE` | `auto` | 应用内升级执行策略（`auto` 自动探测环境能力，隔离容器自动回退展示手动升级命令） |

### 4. AI 服务初始默认值（可在 `/settings#services/ai` 动态覆盖）

| 环境变量名 | 默认值 | 说明 |
| --- | --- | --- |
| `HUMITE_AI_ENABLED` | `false` | 全局 AI 能力初始开关 |
| `HUMITE_AI_AUTO_MATCH` | `true` | 常规公开书源未命中时是否允许调用 AI 辅助补查书目候选 |
| `HUMITE_AI_MAX_CANDIDATES` | `4` | AI 书目匹配单次返回的最大候选条目数（合法区间 `1–10`） |
| `HUMITE_AI_TIMEOUT` | `20s` | 调用外部大模型接口的请求超时时间（Web 后台可设 `5–120` 秒） |

## 二、内置 8 大 AI 服务提供商标识与协议规范

后端 `humite.ai.providers` 原生内置 8 家主流大模型服务商（亦可通过 `HUMITE_AI_<PROVIDER>_ENABLED` / `_BASE_URL` / `_API_KEY` / `_MODEL` 注入初始值），API 密钥在写入 `ai_provider_settings` 表前均经服务端对称加密保护，读取接口仅返回脱敏状态位：

| 厂商配置标识 | 展示名称 | 协议适配器 (`AiProviderType`) | 默认端点与典型适用场景 |
| --- | --- | --- | --- |
| `openai` | OpenAI | `OPENAI_COMPATIBLE` | `https://api.openai.com/v1`，海外服务器直连 GPT 系列 |
| `deepseek` | DeepSeek | `OPENAI_COMPATIBLE` | `https://api.deepseek.com`，国内直连高性价比书目提取与批注整理 |
| `zhipu` | 智谱 AI | `OPENAI_COMPATIBLE` | `https://open.bigmodel.cn/api/paas/v4/`，GLM 系列中文简介与标签生成 |
| `qwen` | 通义千问 | `OPENAI_COMPATIBLE` | `https://dashscope.aliyuncs.com/compatible-mode/v1`，长文本章节知识点抽取 |
| `siliconflow` | SiliconFlow（硅基流动） | `OPENAI_COMPATIBLE` | `https://api.siliconflow.cn/v1`，聚合多款开源大模型高速推理 |
| `anthropic` | Anthropic | `ANTHROPIC` | `https://api.anthropic.com`，Claude 系列深度随笔润色与结构化抽取 |
| `gemini` | Google Gemini | `GEMINI` | `https://generativelanguage.googleapis.com/v1beta`，多语言书目识别与长上下文分析 |
| `ollama` | Ollama（本地） | `OPENAI_COMPATIBLE` | 本地默认 `http://127.0.0.1:11434/v1`（Docker 容器访问宿主机请改填 `http://host.docker.internal:11434/v1`） |

## 三、受控文件、剪藏、加密书库与运维探针内置阈值

- **网页文章剪藏**：流式批量导入单次最多 **20 条公网 `HTTPS` 链接**（内置私有网段 / 回环地址 / 链路本地地址 DNS 重绑定拦截防御 SSRF）；手动导入单篇最多 **40 张内联图片**，单图上限 **`5 MB`**。
- **个人加密书库**：单本加密书籍上限 **`100 MB`**，固定切分块大小 **`1 MiB`**，TOTP 绑定二维码有效期 **10 分钟**，5 分钟窗口内最多允许 **8 次**验证尝试（防暴力破解），解锁会话滑动窗口 **5 分钟**（前端每 **60 秒**自动续期）。
- **受控文件预览、租约与保留期**：`file-operation-preview-ttl` 快照令牌有效期 **5 分钟**；`file-lease-timeout` 文件锁租约 **30 秒**；`.humite-trash` 回收站与 `.humite-versions` 历史版本保留期均为 **30 天**；主书库增量巡检周期默认 **1 分钟**（每批 `500` 条）。
- **Actuator 监控与探针**：开放 `health`、`info`、`metrics`、`prometheus` 四个端点；`app` 容器健康检查轮询 `/actuator/health/readiness` 确认数据库连接池与 Flyway 迁移就绪后再放行流量。
