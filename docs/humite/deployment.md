---
title: 容器部署与反向代理
description: 部署 Humite 的 API、Worker 与 PostgreSQL 18 三容器拓扑，配置 NAS 挂载权限、健康探针与 Nginx/Caddy 反向代理。
---

# 容器部署与反向代理

Humite 采用 **单镜像多角色 + PostgreSQL 18** 的标准 Docker Compose 生产拓扑，开箱即支持 Linux 服务器、群晖/威联通/飞牛等主流 NAS 以及家庭实验室主机。前端静态资源与三维书楼场景已编译内嵌于后端 JAR 中同源分发，无需额外部署独立静态文件服务器。

![Humite 容器部署与存储持久化拓扑](/humite-assets/diagrams/deployment-topology.svg)

## 三容器拓扑职责

仓库根目录的 `compose.yaml`（默认项目名 `humite`）编排以下三个协同服务：

| 服务名 | 运行配置 / 镜像 | 端口策略 | 核心职责与资源挂载 |
| --- | --- | --- | --- |
| `app` | `SPRING_PROFILES_ACTIVE=api`（UID/GID `1000`） | 默认映射 `8080:8080` | 承载同源 React SPA 静态资源、REST API（`/api/v1/*`）、会话鉴权、流式上传接收、EPUB/PDF 在线流传输；挂载 `humite-data`、书库目录与 `512 MiB` 内存盘 `/tmp/humite` |
| `worker` | `SPRING_PROFILES_ACTIVE=worker`（UID/GID `1000`） | 无对外端口 | 异步消费数据库任务队列：执行书库巡检、封面提取与缩放、物理文件重命名、元数据写回原书、回收站移入/恢复/销毁及超时暂存清理；与 `app` 共享同一镜像与卷挂载 |
| `postgres` | `postgres:18` | 仅容器内网可达（不映射宿主 `5432`） | 存储全部 69 张业务、权限、会话、批处理与秘阁信封表，数据持久化于命名卷 `humite-postgres`（挂载至 `/var/lib/postgresql`） |

## 标准生产部署步骤

### 1. 准备环境变量与挂载目录

在宿主机拉取仓库后复制 `.env.example` 并编辑生产参数（完整变量表见[配置参考](configuration.md)）：

```sh
cp .env.example .env
```

重点检查并修改以下字段：

- `POSTGRES_PASSWORD`：替换为高强度随机密码（切勿保留示例值）。
- `HUMITE_LIBRARY_MAIN`：指向宿主机或 NAS 上的真实藏书目录（如 `/volume1/books/library`）。
- `HUMITE_UID` / `HUMITE_GID`：默认均为 `1000`；请核对宿主机拥有该藏书目录读写权的账户 UID/GID，确保容器进程有权限读取书籍并创建 `.humite-*` 内部受管目录。
- `HUMITE_PUBLIC_BASE_URL`：对外访问的完整根地址（内网测试默认 `http://localhost:8080`，接入 HTTPS 反代后改为实际外部 HTTPS 根地址）。
- `HUMITE_SESSION_COOKIE_SECURE`：启用 HTTPS 反向代理时设为 `true`（仅局域网纯 HTTP 测试时设为 `false`）。
- `HUMITE_AI_SETTINGS_ENCRYPTION_KEY` 与 `HUMITE_TWO_FACTOR_ENCRYPTION_KEY`：可预填两组独立的 32 字节 Base64 随机密钥；若留空，容器 `entrypoint` 首次启动时会在 `/var/lib/humite/keys` 自动生成并持久化复用。

### 2. 启动容器并检查就绪探针

```sh
docker compose up -d --build
docker compose ps
docker compose logs -f app worker
```

`app` 启动时会自动通过 Flyway 校验并初始化 `V1__initial_schema.sql`。访问健康就绪路径 `http://localhost:8080/actuator/health/readiness` 返回 `UP` 后，即可打开 `/setup` 创建首个系统主人账户（详见[快速开始](getting-started.md)）。若只在宿主机本机配置反向代理，建议将端口绑定收紧为本机回环地址 `127.0.0.1:8080:8080`，防止绕过代理直接访问明文端口。

## 存储分区与目录权限准则

1. **书库挂载（`HUMITE_LIBRARY_MAIN` → `/library/main`）**
   - 专门存放 EPUB 与 PDF 藏书文件；切勿把系统配置卷、PostgreSQL 数据目录或无关杂项混放在书库目录内。
   - Humite 会在书库根目录下维护 4 个隐藏工作区：`.humite-assets`（提取封面缓存）、`.humite-staging`（流式上传暂存）、`.humite-trash`（回收站隔离文件）与 `.humite-versions`（写回前历史副本）。请勿用外部同步软件随意清除这些目录。
   - 当前界面采用单一默认主书库模式；`docker/compose.multi-root.example.yaml` 仅作为历史多根目录实例的高级兼容挂载参考保留。

2. **应用私有数据卷（`humite-data` → `/var/lib/humite`）**
   - 存放实例自动生成密钥（`keys/`）、文钞馆离线文章与净化图片（`articles/`）、自定义阅读字体（`fonts/`）及个人秘阁 AES-256-GCM 密文分块（`vault/`）。
   - **严禁在日常更新时使用 `docker compose down -v`**，否则会连同数据库卷与加密密钥一并销毁。

3. **临时内存盘（`tmpfs` → `/tmp/humite`）**
   - 默认分配 `size=512m,mode=1777`，供 PDF 渲染采样、封面图像处理与 EPUB 解包校验使用，避免频繁磨损 NAS 机械硬盘或 SSD。

## 反向代理配置规范

公网或家庭域名接入时，应在 `app:8080` 前部署 TLS 反向代理。编写代理规则时须遵守以下四项契约：

1. **`forward-headers-strategy: none` 安全约束**：Humite 后端当前显式禁用对任意客户端 `X-Forwarded-*` 头的无条件信任，站内恢复邮件链接等对外 URL 统一以配置的 `HUMITE_PUBLIC_BASE_URL` 为准；请确保 `HUMITE_PUBLIC_BASE_URL` 与 `HUMITE_SESSION_COOKIE_SECURE=true` 准确配置。
2. **关闭大文件上传请求缓冲**：书籍流式上传单文件最高支持 `2 GiB`（默认 `HUMITE_UPLOAD_MAX_FILE_SIZE=2147483648`），代理必须放宽请求体上限并开启流式透传，避免在代理侧落盘缓冲导致超时。
3. **透传鉴权、CSRF 与字节范围头**：保留 `Host`、`Cookie`、`X-XSRF-TOKEN`、`Idempotency-Key` 以及 PDF 分片加载所需的 `Range` / `If-Range` 请求头。
4. **禁止代理层强行缓存私有响应**：后端对会话、批注、秘阁密钥与密文分块均下发严格的 `Cache-Control: no-store` / `private` 响应头，切勿在代理或 CDN 层覆盖缓存策略。

### Nginx 关键指令参考

在 HTTPS 虚拟主机块中配置反代转发至本机 `8080` 端口时，请确保包含以下流式透传与体积上限参数：

```nginx
# 匹配默认 2 GiB 单文件流式上传上限（含少量协议开销余量）
client_max_body_size 2100m;

location / {
    proxy_pass http://localhost:8080;
    proxy_http_version 1.1;
    proxy_set_header Host $host;

    # 流式上传直通后端，避免代理缓冲大体积 EPUB/PDF
    proxy_request_buffering off;
    proxy_buffering off;

    proxy_read_timeout 600s;
    proxy_send_timeout 600s;
}
```

### Caddy 关键指令参考

Caddy 默认支持流式请求体转发与自动 HTTPS，只需放宽请求体大小上限并反代至本机 `8080` 端口：

```text
<your-books-domain> {
    request_body {
        max_size 2100MB
    }
    reverse_proxy localhost:8080
}
```

## 滚动更新流程

日常升级前，请先阅读[备份、恢复与日常运维](operations.md)完成一致性备份；若从旧版 `Silvae` 实例升级，请先查阅[版本升级与历史兼容](upgrading.md)挂载既有命名卷：

```sh
docker compose up -d --build
docker compose logs -f app worker
```
