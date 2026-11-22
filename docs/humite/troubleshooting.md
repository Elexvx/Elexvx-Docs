---
title: 故障排查与错误码诊断
description: 按场景快速定位并解决 Humite 容器启动、NAS 书库扫描、流式上传、中文 CID PDF、秘阁加解密与反向代理故障。
---

# 故障排查与错误码诊断

Humite 所有后端业务异常均遵循 **RFC 9457 (`application/problem+json`)** 规范返回结构化 `status`、`code`（`urn:humite:error:<code>`）、`detail` 与请求追踪号 `traceId`（或响应头 `X-Request-ID`）。遇到报错时，请优先结合浏览器开发者工具 Network 面板中的 `code` / `traceId` 与 `docker compose logs app worker` 定位根因。

## 一、容器启动与数据库故障

| 故障现象 | 常见根因 | 排查与修复步骤 |
| --- | --- | --- |
| `app` 启动后反复退出，日志报数据库连接拒绝或认证失败 | `postgres` 尚未就绪，或 `.env` 中 `POSTGRES_PASSWORD` 与既有 `humite-postgres` 卷内的初始密码不一致 | 运行 `docker compose ps` 与 `docker compose logs postgres`；注意修改 `.env` 不会改动已初始化数据卷内的数据库密码，须填回原密码或在数据库中显式 `ALTER USER`（**切勿删除旧卷重试**）。 |
| 启动时报 `FlywayValidateException`（迁移校验和或版本不匹配） | 连接了早期拆分迁移库或手工改动过的旧数据库，与当前单一合并基线 `V1__initial_schema.sql` 的 checksum 不一致 | **严禁直接执行 `flyway repair`**。请先停止容器并备份原库，参阅[版本升级与历史兼容](upgrading.md)在隔离副本上完成结构对齐与数据验证。 |
| 访问 `/setup` 提示已初始化或 `403` 被拒 | 数据库中已存在 `OWNER` 账户，或当前请求并非来自本机/受信内网环境 | 若已创建过主人账户，请直接访问 `/login`；首次 `/setup` 仅在无 Owner 时开放且校验来源地址，初始化建议在内网直连完成。 |

## 二、书库扫描、上传与受控文件操作故障

| 故障现象 | 常见根因 | 排查与修复步骤 |
| --- | --- | --- |
| 点击「扫描书库」后未发现放入 NAS 的新书 | 1. 宿主挂载路径 `HUMITE_LIBRARY_MAIN` 指错；2. 容器 UID/GID（默认 `1000`）对文件无读权限；3. 文件放在 `.humite-*` / `.silvae-*` 隐藏目录中或非 `.epub`/`.pdf` 后缀 | 进入 `/settings#catalog/library-roots` 核对根路径在线状态；在宿主机检查 `ls -ln` 权限并调整 `.env` 中的 `HUMITE_UID` / `HUMITE_GID`；确认书籍位于普通子目录而非内部受管目录。 |
| 流式上传大体积 PDF 卡住或报 `413 Payload Too Large` | 反向代理 `client_max_body_size` 小于文件体积（常见默认仅 `1m`），或文件超过 `HUMITE_UPLOAD_MAX_FILE_SIZE`（默认 `2 GiB`），或代理开启请求缓冲导致超时 | 对照[容器部署与反向代理](deployment.md)在 Nginx 设置 `client_max_body_size 2100m;` 与 `proxy_request_buffering off;`，并检查 `.env` 上传上限。 |
| 上传预检或提交提示书籍已存在 / 重复候选 | 系统计算全文件 SHA-256 指纹后命中 `book_content_claims` 唯一内容锁（馆内已有完全相同的字节内容），或题名+作者高度近似 | 若 SHA-256 完全一致，无需重复入库，直接前往已收录书籍详情页阅读；若仅为近似版本，可在上传工作台核对差异后确认处理。 |
| 重命名或元数据写回任务报 `409` 或执行 `FAILED` | 预览令牌（5 分钟有效期）已过期，或预览后源文件在 NAS 上被外部程序改动导致 SHA-256 指纹变化，或存在并发 30 秒文件租约（`file_leases`），或磁盘无写权限 | 前往 `/settings#catalog/operations` 查看具体 `errorCode`；重新发起一次预览（`POST /file-operations/preview`）获取最新指纹后再提交。 |

## 三、阅读器、字体与三维书楼故障

| 故障现象 | 常见根因 | 排查与修复步骤 |
| --- | --- | --- |
| 古籍或扫描排印中文 PDF 选中文字复制/批注引用乱码，或 AI 学脉采样为空 | 部分早期 PDF 内嵌不带有效 `ToUnicode CMap` 的损坏 CID 字体，文本流仅含字形编码而无标准 Unicode 映射 | 页面视觉渲染（PDF.js 光栅/矢量绘制）仍可正常阅读，但依赖纯文本抽取的划线引用与正文采样会受原文件编码限制；建议保留原扫描版阅读，或用具备 OCR 层的规范 PDF 替换。 |
| EPUB 自定义阅读字体上传失败（返回 `400`） | 文件并非合法的 `.woff2` / `.ttf` / `.otf` 字体二进制（魔数校验未过），或文件超过 `HUMITE_FONT_MAX_FILE_SIZE`（默认 `25 MiB`） | 检查返回提示中的 `code` 与 `traceId`；优先转换为标准压缩 `.woff2` 格式后再前往 `/settings#services/reader-fonts` 上传。 |
| 顶栏找不到或打不开「观文藏阁」（`/virtual-library`） | 1. Owner 在 `#services/personalization` 关闭了三维书楼展示；2. 当前角色被收回 `virtual.view` 权限；3. 浏览器禁用了 WebGL 硬件加速 | 检查系统设置中的站点开关与角色权限；在浏览器设置中开启硬件加速并查看控制台 WebGL 上下文信息。 |

## 四、个人秘阁（Vault）、AI 与邮件服务故障

| 故障现象 | 常见根因 | 排查与修复步骤 |
| --- | --- | --- |
| 打开秘阁返回 `403` 或阅读中途自动重新上锁 | 尚未绑定 TOTP、当前会话 5 分钟二次验证窗口已到期，或切换标签页/最小化窗口触发了 `visibilitychange` / `pagehide` 即时锁仓保护 | 这是预期高敏安全机制：切回秘阁页面输入当前 6 位 TOTP 动态码即可在会话内重新解封并每 60 秒自动续期。 |
| 秘阁提示 `409 VAULT_LEGACY_KEY_REQUIRED` | 该账户秘阁创建于早期 v1（口令派生）或 v2（浏览器设备密钥 IndexedDB）时代，尚未升级为当前 `v3 two-factor` 服务端信封 | 使用**原先正常解锁过该秘阁的原设备与原浏览器**登录（保留其 IndexedDB），按界面引导完成一键密钥迁移（`POST /api/v1/vault/key/migrate`）；**迁移前切勿清理浏览器缓存或重置秘阁**。 |
| 输入正确 TOTP 后秘阁仍报解封失败（`500` / 密文校验错误） | 容器重建或迁移时丢失/更换了 `HUMITE_TWO_FACTOR_ENCRYPTION_KEY`（或覆盖了 `/var/lib/humite/keys` 目录） | 立即停止写入，从备份中找回与当前数据库配套的原 `HUMITE_TWO_FACTOR_ENCRYPTION_KEY` 或原 `humite-data/keys` 目录恢复。 |
| 更换手机丢失 TOTP 验证器无法进入秘阁 | 原动态口令设备遗失 | 在二次验证弹窗选择使用绑定时保存的 **10 组一次性恢复码**之一完成验证，随后在 `/profile` 重新绑定新设备。 |
| 点击书籍 AI 问答收到 `410 BOOK_AI_DISABLED` | 当前产品策略显式禁用针对馆藏书籍正文的自由对话问答，仅开放编目匹配、Thema 分类建议与学脉知识提取 | 属于设计的预期行为边界，无需排障；请在上传工作台、书籍编辑页或学脉图页使用对应的结构化 AI 辅助按钮。 |
| 文钞馆输入内网 URL 抓取失败 | 防 SSRF 安全策略拦截了回环地址（`127.0.0.1`/`localhost`）、RFC 1918 私网网段、链路本地地址或非 HTTP(S) 协议 | 文钞馆 URL 采集仅允许访问公网 HTTP/HTTPS 页面；内网笔记请直接切换为「新建 Markdown 文章」粘贴创建。 |
| 密码找回邮件收不到 | SMTP 端口/TLS 模式不匹配（如 `465` 需 SSL、`587` 需 STARTTLS）、授权码错误，或 `HUMITE_PUBLIC_BASE_URL` 仍为 `localhost` 导致邮件内链接不可点 | Owner 进入 `/settings#services/mail` 点击「发送测试邮件」查看实时报错，并核对 `.env` 中的 `HUMITE_PUBLIC_BASE_URL` 及收件箱垃圾邮件夹。 |

## 五、高频业务错误码速查表

| HTTP 状态 | 典型 `code` 示例 | 含义与客户端处理建议 |
| --- | --- | --- |
| `400` | `VALIDATION_ERROR` / `INVALID_FILE_FORMAT` | 请求参数、路径规则或上传文件魔数不合法；按 `detail` 修正输入 |
| `401` | `UNAUTHENTICATED` | 未登录或 `HUMITE_SESSION` 已过期/被管理员吊销；跳转 `/login` 重新认证 |
| `403` | `ACCESS_DENIED` / `CSRF_INVALID` / `TWO_FACTOR_REQUIRED` | 角色缺少对应权限码、`X-XSRF-TOKEN` 未同步（重新请求 `/api/v1/auth/csrf`），或秘阁需要完成 TOTP 验证 |
| `404` | `RESOURCE_NOT_FOUND` | 书籍、文章、上传会话或选集不存在，或无权查看他人的私有资源 |
| `409` | `REVISION_CONFLICT` / `FINGERPRINT_MISMATCH` / `DUPLICATE_BOOK_CONTENT` / `VAULT_LEGACY_KEY_REQUIRED` | 乐观锁 `revision` 冲突（刷新合并后重试）、源文件指纹已变（重新 `preview`）、SHA-256 馆藏已存在，或秘阁需执行旧版密钥迁移 |
| `410` | `BOOK_AI_DISABLED` / `PREVIEW_EXPIRED` | 书籍自由 AI 问答已停用，或 5 分钟文件操作预览令牌已过期 |
| `413` | `PAYLOAD_TOO_LARGE` | 超过图书（`2 GiB`）、秘阁（`100 MiB`）、字体（`25 MiB`）或封面（`20 MiB`）体积上限 |

## 提交排障信息脱敏规范

向维护者反馈问题时，请提供发生时间、请求路径、HTTP 状态码、`code` 与 `traceId`。导出日志或请求抓包前，**务必剔除 `Cookie: HUMITE_SESSION=...`、密码、TOTP 恢复码、`.env` 密钥以及私有文章/秘阁正文数据**。
