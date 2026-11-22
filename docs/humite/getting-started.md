---
title: 快速开始与首次初始化
description: 使用一键脚本或 Docker Compose 在 5 分钟内部署 Humite，创建首个主人账户并跑通核心阅读闭环。
---

# 快速开始与首次初始化

生产与家庭 NAS 环境推荐使用仓库内置的 Docker Compose 方案一键启动完整的 **Web 前端 + Spring Boot API（`app`） + 异步批处理（`worker`） + PostgreSQL 18（`postgres`）** 容器栈，宿主机无需安装 Java、Node.js 或本地数据库。

## 方式一：一键脚本部署（推荐）

克隆仓库或进入项目检出目录后，直接运行部署脚本：

```bash
bash docker/deploy.sh
```

若修改过本地源码需要重新构建镜像后启动，执行：

```bash
bash docker/deploy.sh --build
# 或使用根 package.json 快捷命令：
# pnpm docker:build
```

`docker/deploy.sh` 会自动检查 `.env`（缺失时从 `.env.example` 初始化）、创建本地默认书库挂载目录并拉起三容器服务栈。

## 方式二：标准 Docker Compose 部署

1. 复制环境变量模板并修改关键参数：

```bash
cp .env.example .env
```

打开 `.env`，至少核对并修改以下三项配置：

| 变量名 | 示例值 / 默认值 | 首次部署要求 |
| --- | --- | --- |
| `POSTGRES_PASSWORD` | `change-me-before-production` | **必须替换**为高强度唯一随机密码。 |
| `HUMITE_LIBRARY_MAIN` | `./data/library` | 指向宿主机或 NAS 上存放 EPUB / PDF 的真实可读写目录路径。 |
| `HUMITE_PUBLIC_BASE_URL` | `http://localhost:8080` | 若通过域名或反向代理访问，改为真实外部地址（如 `https://books.example.com`），用于生成找回邮件链接。 |

::: info
`HUMITE_AI_SETTINGS_ENCRYPTION_KEY` 与 `HUMITE_TWO_FACTOR_ENCRYPTION_KEY` 留空时，容器入口脚本 `docker/entrypoint.sh` 会在持久化卷 `humite-data` 的 `/var/lib/humite/keys` 目录下自动生成并持久复用两把独立的 256-bit 随机密钥；你也可以预先使用 `openssl rand -hex 32` 手动生成填入 `.env`。
:::

2. 启动容器栈并确认健康检查通过：

```bash
docker compose up -d --build
docker compose ps
docker compose logs -f app worker
```

当 `http://localhost:8080/actuator/health/readiness` 返回 `{"status":"UP"}`（`docker compose ps` 中 `app` 显示 `healthy`）时，说明 Flyway 初始数据库迁移（`V1__initial_schema.sql`）已自动执行完毕，服务正式就绪。

::: danger
日常停止或重启服务请使用 `docker compose down` 或 `docker compose restart`。**严禁在存有数据的实例上执行 `docker compose down -v`**——`-v` 参数会销毁 `humite-postgres` 数据库卷与 `humite-data` 应用卷（包含自动生成的加密主密钥、文钞离线图片和秘阁密文分块），导致加密数据永久不可恢复。
:::

## 首次创建主人账户（`/setup`）

1. 在浏览器打开 `http://localhost:8080`（或局域网 IP `:8080`）。当数据库中尚无任何用户时，后端 `InitializationRequiredFilter` 会将所有未初始化业务接口拦截为 `503 SYSTEM_NOT_INITIALIZED`，前端 `SetupGate` 自动引导进入 `/setup` 初始化向导页。
2. 填写以下四项信息并点击 **「创建主人账户」**：
   - **昵称（显示名称）**：在书评、书单等界面展示的名称（如 `藏书阁主`）。
   - **用户名**：登录唯一账号标识（区分于显示名称）。
   - **密码** 与 **确认密码**：须满足页面实时提示的密码复杂度规则。
3. 提交成功后，系统创建唯一的 **`OWNER`（主人）** 账号、自动建立 `HUMITE_SESSION` 登录会话并跳转至 `/library` 藏书楼主页，同时**永久关闭 `/api/v1/auth/setup` 初始化端点**（后续重复请求一律拒绝）。

::: warning
出于安全防护设计，`POST /api/v1/auth/setup` 仅接受本机环回（`127.0.0.1` / `::1`）或局域网私有网段来源请求。若首次部署即挂在公网反向代理之后，请先在局域网或 SSH 端口转发环境下完成首次主人初始化，再对外开放访问。
:::

## 推荐首次上手 6 步闭环

创建主人账号后，建议用 5 分钟跑通以下验证闭环，确认挂载权限与核心链路工作正常：

1. **核验书库挂载可写状态**：进入右上角头像菜单 → **「管理设置」**（`/settings#catalog/library-roots`），确认默认「主书库」显示 **在线** 且 **可读写**，剩余磁盘空间准确。
2. **上传并校对一本测试电子书**：回到 **「藏书楼」**（`/library`），点击 **「上传书籍」** 选择一份测试 EPUB 或 PDF；上传解析完成后进入校对页，核对提取的题名、作者与封面，点击 **「确认入库」**。
3. **体验双引擎阅读与划线批注**：在藏书楼点击刚入库的书籍进入详情页，点击 **「开始阅读」**（`/reader/:bookId`）；尝试翻页、切换纸感/夜间主题、划选一段文字添加彩色高亮与笔记，退出后前往 **「读书录」**（`/annotations`）确认笔记已归集并可一键回跳原文。
4. **漫游三维明式书楼「观文藏阁」**：从顶部导航 **「藏书楼 → 书楼漫游」**（`/virtual-library`）进入三维场景，验证书籍已自动摆上对应学科书架，测试日光/暮色切换、南侧「观文拾签亭」抽签与点击书册近观阅读。
5. **按需开启家庭成员与可选服务**：在 **「管理设置」** 中按需创建家庭成员账户（`#users`）、开启禁书区秘阁策略（`#users/security`）、上传偏好的正文字体（`#services/reader-fonts`）或配置 AI / SMTP 服务。
6. **执行首次备份演练**：导入大批量正式藏书前，参照 [备份与恢复](operations.md) 跑通一次数据库与 `humite-data` 密钥卷备份。

## 本地源码开发快速启动

若需在宿主机直接调试前后端源码，请准备 **Node.js `>=22`**、**pnpm `10.33+`**、**Java `21`** 与本地运行的 **PostgreSQL `18`**：

```bash
# 1. 安装前端依赖
pnpm install --frozen-lockfile

# 2. 启动本地后端 API + Worker（需先准备本地 PostgreSQL 数据库连接）
pnpm start:local

# 3. 启动前端 Vite 开发服务器（直接加载内嵌三维书楼资源）
pnpm dev
```

完整的本地测试、OpenAPI 客户端生成与环境变量说明请查阅 [开发指南](development.md) 与 [配置参考](configuration.md)。
