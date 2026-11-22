---
title: 管理员与系统设置指南
description: 全面详解 Humite 系统设置五大分区 13 个管理面板、角色权限矩阵、书库巡检、文件任务、回收站、阅读字体、AI 与邮件配置。
---

# 管理员与系统设置指南

Humite 将全站运维、馆藏治理、成员权限与外部服务统一收敛在 `/settings`（**系统设置**）工作台中，并通过服务端 RBAC 策略与领域归属校验双重把关。前端侧边栏按职责划分为 **5 大分区、13 个功能面板**（定义于 `apps/web/src/pages/settings-navigation.ts`），仅向具备对应权限的账户渲染可见面板，且所有底层 `/api/v1/*` 接口均独立执行权限核验。

![Humite 全景角色与子系统用例图](/humite-assets/diagrams/use-cases.svg)

## 角色层级与不可变边界

系统内置四类访问身份，细粒度权限定义在 `apps/server/src/main/resources/role-permissions.json`（共 **60 项权限码**，完整列表见[权限目录](permissions.md)）：

| 身份 / 角色 | 定位与职责 | 硬性安全边界 |
| --- | --- | --- |
| **系统主人（`OWNER`）** | 实例最高管理者，由首次访问 `/setup` 唯一创建 | 拥有全部 60 项权限且**不可被降级、停用或删除**；独占角色权限分配（`roles.manage`）、永久清理回收站（`settings.recycle.purge`）、安全策略修改（`settings.security.edit`）、站点个性化（`settings.site.*`）与 SMTP 邮件配置（`settings.mail.*`） |
| **馆藏管理员（`ADMIN`）** | 协助维护书目、上传新书、管理普通成员与外部编目源 | 默认拥有除上述 Owner 专属能力外的日常管理权限；不能修改 Owner 账户、不能调整角色权限矩阵、不能彻底物理销毁回收站文件 |
| **普通成员（`MEMBER`）** | 家庭成员或团队读者 | 默认可浏览全量馆藏、下载原书（可由 Owner 按角色开关）、使用双引擎阅读器、管理个人批注/随笔/书单/文章选集及个人加密秘阁；无法修改公共书目或进入后台设置 |
| **匿名访客（Anonymous）** | 未登录访问公开页面的外部读者 | 仅可浏览管理员显式设为公开陈列的书目（`/library` 公开视图）、公开主题书单（`/booklists`）与公开三维书楼展示；无法访问私有馆藏、文钞馆、秘阁或任何写接口 |

## 系统设置 13 大面板全解

通过顶部或个人菜单进入 `/settings` 后，可通过 URL Hash 直接定位各管理面板（历史旧锚点 `#recovery-email` 会自动跳转至 `/profile`，`#display-books` 自动跳转至 `/library`）：

### 一、馆藏与文件（`catalog`）

1. **书库目录（`#catalog/library-roots`）**
   - **所需权限**：`settings.roots.view`（查看）、`settings.roots.edit`（触发扫描与维护）。
   - **核心能力**：查看部署环境挂载的默认书库根路径（如 `/library/main`）、在线可达状态、磁盘可用容量、已收录册数及最近一次巡检结果；支持手动点击 **「扫描书库」** 触发后台增量或全量巡检（`POST /api/v1/library-roots/{rootId}/scan`）。
   - **巡检机制**：Worker 遍历挂载目录时自动跳过 `.humite-assets`、`.humite-staging`、`.humite-trash`、`.humite-versions`（及兼容旧目录 `.silvae-*`），通过文件大小与 SHA-256 指纹识别新增书籍、路径移动或缺失文件，并将扫描明细写入 `content_storage_scans`。
   - **当前界面边界**：Web 界面聚焦管理部署配置的默认主书库，不提供在线新增挂载目录或跨根移动入口。

2. **文件任务（`#catalog/operations`）**
   - **所需权限**：`settings.operations.view`。
   - **核心能力**：实时监控所有受控异步文件操作（重命名物理文件、元数据写回 EPUB/PDF、移入回收站、从回收站恢复、历史版本回滚）的队列状态、执行阶段（`stage`）、操作人、源文件指纹与耗时。
   - **故障诊断**：当任务因并发写入、磁盘满或权限不足进入 `FAILED` 状态时，面板直接展示结构化 `errorCode` 与失败原因；修复底层权限或空间后可重新发起预览（`POST /api/v1/file-operations/preview`）并提交新任务。

3. **回收站（`#catalog/recycle-bin`）**
   - **所需权限**：`settings.recycle.view`（查看）、`settings.recycle.restore`（恢复）、`settings.recycle.purge`（永久清除，仅 `OWNER`）。
   - **核心能力**：删除书籍时并不会直接抹除 NAS 原文件，而是由 Worker 将物理文件移入书库根目录下的 `.humite-trash` 并记录在 `recycle_bin_entries` 中。
   - **恢复与彻底销毁**：管理员可预览原路径冲突后一键恢复书籍及其关联元数据；确认无保留价值后，仅 **Owner** 可执行单本或清空式永久物理销毁。

### 二、用户与权限（`users`）

4. **用户管理（`#users`）**
   - **所需权限**：`settings.users.view`、`settings.users.create`、`settings.users.manage`（兼容独立路由 `/admin/users`）。
   - **核心能力**：创建新成员账户（指定初始用户名、显示名、角色与临时密码并要求首次登录改密）、停用/重新启用成员账号、重置遗忘密码成员的临时凭据、一键强制吊销指定成员的全部活动登录会话。

5. **角色权限（`#users/roles`，Owner 专属）**
   - **所需权限**：`roles.manage`。
   - **核心能力**：以可视化分组开关调整 `ADMIN` 与 `MEMBER` 两个角色在 60 项细粒度权限上的授权范围（例如关闭 `MEMBER` 的 `library.download` 原书下载权限，或收回 `ADMIN` 的 `library.trash` 删除权限）。
   - **联动校验**：权限矩阵内置依赖树（如开启 `reader.annotate` 必须先保留 `reader.read` 与 `library.view`），保存时带乐观锁版本号提交至 `/api/v1/role-permissions` 并即时生效。

### 三、登录与安全（`security`）

6. **安全设置（`#users/security`）**
   - **所需权限**：`settings.security.view`（查看）、`settings.security.edit`（修改，仅 `OWNER`）。
   - **核心能力**：
     - **开放注册开关**：控制登录页是否允许访客自助注册 `MEMBER` 账号（家庭/私有部署建议默认关闭，由管理员后台创建账号）。
     - **密码复杂度策略**（`password_policy`）：设置最小密码长度（默认至少 8 位，推荐 12 位以上）、大小写字母/数字/符号组合要求。
     - **会话与二次验证策略**（`security_settings`）：查看会话有效时长与秘阁 TOTP 安全约束。

7. **在线会话（`#users/sessions`）**
   - **所需权限**：`settings.sessions.view`、`settings.sessions.revoke`。
   - **核心能力**：按用户列出当前有效的 `spring_session` 会话（展示客户端浏览器标识、登录时间、最后活跃时间与当前会话标记），支持单条踢下线或按账户批量吊销（写入 `session_revocation` 即刻阻断后续请求）。

8. **登录与审计日志（`#users/logins`）**
   - **所需权限**：`settings.logs.view`。
   - **核心能力**：检索 `audit_events` 中的登录成功/失败记录、密码重置、TOTP 绑定/重置、角色变更与高危文件管理事件，用于安全巡检与异常爆破排查。系统严格脱敏，绝不将明文密码、恢复码、密钥或私有正文写入审计日志。

### 四、网站与阅读（`website`）

9. **网站个性化（`#services/personalization`，Owner 专属）**
   - **所需权限**：`settings.site.view`、`settings.site.edit`。
   - **核心能力**：配置站点显示名称（默认 `Humite`）、副标题与欢迎语、未登录访客公开陈列开关，以及三维书楼 **「观文藏阁」** 入口启用状态。所有修改通过 `site_settings` 持久化并实时同步至顶栏与登录页。

10. **阅读字体（`#services/reader-fonts`）**
    - **所需权限**：`settings.fonts.view`、`settings.fonts.edit`（原 `/admin/reader-fonts` 自动重定向至此）。
    - **核心能力**：管理 EPUB 阅读器可选字体库。除内置衬线/无衬线字体外，管理员可流式上传自定义 `.woff2`、`.ttf` 或 `.otf` 字体文件（单文件上限默认 **25 MiB**，由 `HUMITE_FONT_MAX_FILE_SIZE` 控制）。
    - **校验与分发**：前后端共享二进制上传契约校验文件头魔数与字体元数据，落盘至 `/var/lib/humite/fonts`，支持启用/停用切换与清理。

### 五、外部服务（`services`）

11. **AI 服务配置（`#services/ai`）**
    - **所需权限**：`settings.ai.view`、`settings.ai.edit`。
    - **内置 8 家提供方**：开箱支持 `OpenAI`、`DeepSeek`、`智谱 GLM (zhipu)`、`通义千问 (qwen)`、`SiliconFlow`、`Anthropic`、`Google Gemini` 以及本地私有部署的 `Ollama`。
    - **核心能力**：设置全局 AI 总开关、上传自动匹配开关、最大候选条数与请求超时；按提供方配置自定义 `Base URL`、模型名称与 `API Key`，支持在线连通性测试。
    - **密钥加密与业务边界**：数据库中保存的提供方 API Key 均使用 `HUMITE_AI_SETTINGS_ENCRYPTION_KEY` 进行服务端加密存储。AI 能力用于上传元数据识别（`/book-uploads/{id}/ai-match`）、Thema 1.6 学科分类建议（`/ai/book-classification`）、书籍学脉提取（`/ai/book-knowledge`）及标准词表归一；书籍正文自由问答已按产品策略关闭（请求 `SourceType.BOOK` 的 `/ai/assistance` 固定返回 `410 BOOK_AI_DISABLED`）。

12. **元数据来源（`#services/metadata`）**
    - **所需权限**：`settings.metadata.view`、`settings.metadata.edit`。
    - **核心能力**：管理外部公开书目数据源（**Open Library**、**Google Books**、**Wikidata**）的启用状态、优先级顺序与可选 Google Books API Key，并查看或清理 `metadata_lookup_cache` 检索缓存。所有外部命中结果仅作为待审候选，绝不未经确认覆盖原书编目。

13. **邮件服务（`#services/mail`，Owner 专属）**
    - **所需权限**：`settings.mail.view`、`settings.mail.edit`。
    - **核心能力**：配置用于账号找回与安全通知的 SMTP 服务器主机、端口、STARTTLS / SSL 加密模式、认证账号密码及发件人名称/邮箱（保存于 `mail_settings`），并提供 **「发送测试邮件」** 按钮即时验证连通性。

## 首次上线管理员核对单

1. **完成初始化建主**：在内网或本机访问 `/setup` 创建唯一 `OWNER` 账户；初始化成功后 `/api/v1/auth/setup` 自动永久锁死。
2. **核验书库挂载与首次巡检**：进入 `#catalog/library-roots` 确认主书库路径读写就绪，手动运行首次扫描。
3. **收紧注册与密码基线**：在 `#users/security` 关闭公网自由注册（按需），启用强密码规则，并为 Owner 账户在 `/profile` 绑定 TOTP 二次验证。
4. **固定并备份双实例密钥**：确认 `.env` 或应用卷 `keys/` 目录下的 `HUMITE_AI_SETTINGS_ENCRYPTION_KEY` 与 `HUMITE_TWO_FACTOR_ENCRYPTION_KEY` 已纳入异地加密备份。
5. **配置外部编目与找回邮件**：按需在 `#services/metadata`、`#services/ai` 与 `#services/mail` 启用书目源、AI 模型与 SMTP 发信，并发送一封测试邮件确认送达。
6. **配置 HTTPS 安全 Cookie**：通过反向代理启用 TLS 后，将 `.env` 中的 `HUMITE_SESSION_COOKIE_SECURE=true` 与准确的 `HUMITE_PUBLIC_BASE_URL` 写入生产配置。
