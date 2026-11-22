---
title: 文钞馆、文章选集与加密秘阁
description: 全面详解 Humite 文钞馆公网网页防 SSRF 剪藏、图片离线本地化、Markdown 渲染态直编、文章选集，以及秘阁 TOTP 二次验证与 1 MiB AES-256-GCM 分块加密机制。
---

# 文钞馆、文章选集与加密秘阁

除公共馆藏电子书外，Humite 为每位登录成员提供两块完全私密的内容空间：**文钞馆（Articles & Collections）** 用于永久离线典藏高价值深度长文与技术博客；**秘阁（Personal Vault）** 则通过会话级 TOTP 二次验证与浏览器 Web Crypto 分块加密守护高敏感私人藏书。

## 文钞馆 · 网页剪藏与长文精读（`/articles`）

许多优质深度报道、学术博客或专栏文章散落在外部网页上，随时面临链接失效、防盗链裂图或排版杂乱的问题。文钞馆将外部网页转化为**资产完全本地化、可离线精读批注**的干净文档：

![Humite 文钞馆文章列表初始界面](/humite-assets/screenshots/humite-articles.png)

### 1. 公网 URL 智能抓取与离线资产本地化

拥有 `articles.edit` 权限的用户在 `/articles` 点击采集或新建文章，输入公开网页 `http://` 或 `https://` 链接触发采集（`POST /api/v1/articles/fetch` 与 `/prepare`）：

1. **严格的公网 DNS 与防 SSRF 安全围栏**：服务端通过 `PublicArticleDnsResolver` 与 `PublicWebFetcher` 解析目标域名，**强制拦截本机环回地址（`127.0.0.0/8`、`::1`）、局域网私有网段（`10/8`、`172.16/12`、`192.168/16`）、链路本地与云元数据地址**，防止利用剪藏接口探测内网服务。
2. **正文净化提取与重复检测**：使用 Jsoup 提取文章标题、作者、来源站点、发布时间（`ArticlePublicationTime`）与核心正文结构，剥离广告脚本、追踪像素与不安全内联事件；若当前用户已收藏过规范化同源 URL（`ArticleIdentity`），系统会自动提示避免重复采集。
3. **外链配图离线化与 SVG 光栅化**：抓取器自动下载正文中引用的远程配图，通过 `ArticleSvgRasterizer` 安全处理矢量图并转存至应用持久化卷 `/var/lib/humite/content/articles`（经受认证保护的 `/api/v1/articles/assets/{assetId}` 同源分发）。即使原网站日后关停或开启防盗链，文钞内的所有插图依然完整清晰。

### 2. 手工创作、渲染态原位编辑与自定义封面

- **双模 Markdown 编辑（`MarkdownEditorImpl`）**：打开 `/articles/:articleId` 后，既可切换至标准 Markdown 源码模式编写，也支持在**排版渲染视图内所见即所得原位修改正文**，支持直接粘贴或上传插入图片并自动存为受管资产。
- **自定义封面（`PUT /api/v1/articles/{id}/cover`）**：支持为每篇文钞设置或更换独立封面图，在列表卡片中清晰辨识。
- **并发编辑保护**：每次保存正文或元信息均校验 `revision` 版本号，杜绝多标签页误覆盖。

### 3. 沉浸阅读、文内划线批注与阅文随笔

- **专属阅读状态（`GET / PUT /api/v1/articles/{id}/reading`）**：自动记录当前文章的阅读滚动位置与已读状态。
- **文内高亮与段落笔记**：具备 `articles.annotate` 权限时，在文章正文中选中任意句子即可添加多色高亮划线或撰写段落批注；所有阅文笔记自动同步至 **「读书录 → 阅文札记」**（`/annotations/articles`），点击笔记可直接跳回该文钞对应段落。
- **阅文随笔与学脉关联**：支持为文章撰写长篇读后随笔，或提取文章核心概念词条并入全馆「学脉图」。

## 文章选集（`/article-collections`）

当文钞积累增多后，可通过 **「文钞馆 → 选集」** 将零散文章编排成结构化专题合集（如“分布式存储论文精读”“明清藏书史料辑录”）：

- **灵活归集**：在 `/article-collections` 新建选集填写标题与导语；在 `/articles` 任意文章卡片或阅读页点击 **「加入选集」**（`AddToArticleCollectionDialog`），即可将一篇文章同时归入一个或多个专题选集。
- **拖拽编排顺序**：在选集详情页（`/article-collections/:collectionId`）打开编排抽屉（`ArticleCollectionOrganizerDrawer`），上下拖动即可固定文章阅读次序（`PUT /api/v1/article-collections/{id}/order`）。
- **个人隔离**：选集与文章归属关系严格按账户隔离，仅创建者本人可见与维护。

## 秘阁 · 个人加密禁书区（`/vault`）

**秘阁（Personal Vault）** 专为需要高隐私保护的个人藏书而设。与普通藏书楼不同，秘阁内的书籍**不进入公共书目、不参与全局搜索、不在服务端提取明文封面或采样正文**，且每次访问均须通过当前会话绑定的二次验证。

![Humite 秘阁 TOTP 二次验证、服务端信封解封与浏览器 1 MiB 分块加解密时序图](/humite-assets/diagrams/vault-sequence.svg)

### 1. 开启秘阁的三项前提

1. **站点策略已启用**：主人（Owner）已在 `/settings#users/security`（「禁书区策略」）开启秘阁总开关，并勾选允许使用秘阁的角色范围（同时用户角色具备 `vault.use` / `vault.read` / `vault.upload` 权限）。
2. **稳定的实例加密密钥**：服务端已配置或自动持久化生成 `HUMITE_TWO_FACTOR_ENCRYPTION_KEY`（保存在 `/var/lib/humite/keys` 卷中，用于加密 TOTP 种子与个人秘阁内容主密钥信封）。
3. **浏览器安全上下文（Secure Context）**：浏览器必须通过 **`https://`**（本地调试允许 `http://localhost`）访问站点，否则浏览器原生 `window.crypto.subtle`（Web Crypto API）将被安全策略禁用。

### 2. 首次进入绑定 TOTP 验证器与 10 组备用码

新用户首次打开 `/vault` 时，无需再额外记忆一套独立的“秘阁加密口令”，只需完成标准身份验证器绑定：

1. 输入**当前账户的登录密码**，前端调用 `POST /api/v1/auth/two-factor/enrollment` 获取 **10 分钟有效** 的 RFC 6238 TOTP 绑定二维码与密钥串。
2. 使用手机身份验证器 App（如 Google Authenticator、1Password、Apple 密码、Microsoft Authenticator 等离线验证器）扫描二维码，输入实时显示的 **6 位动态验证码** 提交确认（`POST /api/v1/auth/two-factor/confirm`）。
3. 绑定激活成功后，界面**一次性展示 10 组高熵恢复备用码**（每组备用码仅可使用一次，服务端 `two_factor_recovery_codes` 表仅保存不可逆哈希）。请务必将这 10 组备用码离线抄写或存入密码管理器，勾选“我已妥善保存”后进入秘阁。

### 3. 日常解锁与严苛的自动立锁机制

秘阁访问门禁组件（`VaultAccessGate`）执行极高安全等级的生命周期管控：

- **进入先锁原则**：每次新打开或切回 `/vault` 路由时，组件首先调用 `/lock` 确保从干净状态开始验证，绝不沿用残余状态。
- **5 分钟滑动授权窗口**：输入 6 位动态码（或 1 组未消耗的备用码）通过 `POST /api/v1/auth/two-factor/verify` 后，服务端为当前 `HUMITE_SESSION` 签发 **5 分钟有效** 的秘阁授权窗口；随后前端调用 `POST /api/v1/vault/key/open` 获取解封后的 32 字节（256-bit）主密钥（响应强制 `Cache-Control: no-store`，仅保存在当前页面 JavaScript 内存中）。
- **前台活跃自动续期**：只要当前浏览器标签页保持前台可见（`document.visibilityState === "visible"`），前端每 **60 秒** 自动调用 `POST /api/v1/auth/two-factor/renew` 顺延 5 分钟窗口，长篇阅读不会被中途打断。
- **瞬时自动锁定与内存清零**：一旦发生以下任一事件，前端**立即卸载秘阁阅读器 DOM、清空内存中的明文缓冲与解密密钥**，并调用 `POST /api/v1/auth/two-factor/lock` 吊销服务端窗口（不影响普通书库登录会话）：
  1. 用户主动点击秘阁右上角的 **「立即锁定」** 按钮；
  2. 用户**最小化浏览器或切换到其他浏览器标签页**（触发 `visibilitychange` 变为 `hidden`）；
  3. 用户点击导航栏离开 `/vault` 页面或关闭窗口（触发 `pagehide`）；
  4. 授权窗口超过 5 分钟未续期。

### 4. 客户端 1 MiB 分块加解密与存储规格

| 参数项 | 现行工程规格 | 技术说明 |
| --- | --- | --- |
| **支持格式与单文件上限** | `EPUB` / `PDF`，单书最大 **100 MiB** | 上传前在浏览器端完成类型与体积校验。 |
| **内容主密钥托管（v3 信封）** | 256-bit 随机主密钥，`VaultKeyCipher` 封装 | 服务端用 `SHA-256("humite:vault:content-key:v1\0" + key)` 派生 AES-256-GCM 密钥，绑定用户 UUID 与信封 JSON 作为 AAD 加密存入 `personal_vault.access_key_ciphertext`（自动兼容旧域 `silvae:vault:content-key:v1`）。 |
| **单书密钥派生** | 浏览器 Web Crypto `HKDF-SHA256` | 以对象 UUID 为 `salt`、固定协议常量为 `info` 派生独立的 256-bit 文件密钥。 |
| **分块大小与认证加密** | **`1 MiB`（`1,048,576` 字节）/ 块**，`AES-256-GCM` | 每块独立生成 12 字节随机 IV + 16 字节认证 Tag，并将 `objectId:chunkIndex:chunkCount:plainSize` 写入 GCM `additionalData`（AAD），彻底防止服务端分块被篡改、乱序拼接或截断替换。 |
| **密文元数据与阅读状态** | `manifest`（书名/格式/大小）与 `state`（阅读位置） | 同样在浏览器端经 `AES-256-GCM` 加密为 Base64 字符串后再提交服务端保存（带 `revision` 乐观锁）。 |

### 5. 信任边界、手机更换重绑与历史密文迁移

- **客观理解信任边界**：由于当前 v3 方案由服务器使用实例密钥加密保存内容主密钥并在二次验证通过后返回给浏览器，该方案能够有效防范**数据库单点泄露、NAS/磁盘静态文件被盗、家庭其他成员或借用电脑者未持验证器越权翻看**；但如果攻击者同时攻破运行中的服务器内存并窃取了 `HUMITE_TWO_FACTOR_ENCRYPTION_KEY`，则可在拦截会话时还原密钥。因此请务必开启全站 HTTPS 并妥善保护服务器实例密钥。
- **更换手机或遗失验证器设备**：只要你还记得**当前登录密码**并持有旧手机动态码或之前保存的 **10 组备用码中的任意一组**，即可在 `/vault` 点击重新绑定（调用 `POST /api/v1/auth/two-factor/reset`），解绑旧设备并扫描新二维码，**秘阁内已加密的所有书籍完好无损，无需重新上传**。
- **旧版 v1/v2 浏览器密钥平滑迁移（`VAULT_LEGACY_KEY_REQUIRED`）**：若实例从早期版本升级而来，且账户内存在尚未升级到 v3 服务端信封的旧版密文，解锁时会提示 `VAULT_LEGACY_KEY_REQUIRED`。此时**切勿清除原浏览器的站点数据（IndexedDB）**，只需在原先能正常打开秘阁的那台浏览器上按提示完成一次性密钥迁移（`POST /api/v1/vault/key/migrate`），即可无损升级至跨设备统一解锁的 v3 架构。
