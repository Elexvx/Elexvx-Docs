---
title: 生产部署指南（Docker、群晖/威联通 NAS、飞牛 fnOS 与 HTTPS 反代）
description: 在 Linux 服务器、家庭 NAS（群晖 DSM / 威联通 QTS / 绿联）、飞牛 fnOS 原生 .fpk 应用中心以及 Nginx / Caddy HTTPS 反向代理下生产部署 Humite（书林）。
---

无论你是将书林部署在家里的全闪/机械 NAS、客厅静音迷你主机，还是带公网域名的云服务器上，本章提供经过验证的标准化生产部署方案。

## 一、标准 Docker Compose 生产部署（推荐）

书林官方镜像托管于 GitHub Container Registry（**`ghcr.io/elexvx/humite:latest`**），采用 **单镜像双角色进程（`app` + `worker`）+ `postgres:18-alpine`** 架构，默认以非特权 `UID:GID 1000:1000` 与 `no-new-privileges:true` 安全运行。

### 1. 使用 `deploy.sh` 选择合适的运行模式

克隆仓库后，根据你是否需要「网页内一键容器升级」选择对应命令：

```bash
git clone https://github.com/elexvx/Humite.git
cd Humite

# 模式 A（默认最小权限模式）：容器完全不接触 Docker Socket，安全性最高
bash docker/deploy.sh

# 模式 B（推荐生产升级模式）：通过只放行白名单 API 的 docker-socket-proxy 边车开启网页内一键升级
bash docker/deploy.sh --self-update-proxy

# 模式 C（本地源码构建模式）：不拉取远程镜像，直接从当前源码多阶段编译构建并启动
bash docker/deploy.sh --build
```

若后续想从升级模式切回最小权限隔离模式，只需执行 `bash docker/deploy.sh --disable-self-update`。

### 2. 存储卷与宿主机目录映射关系

标准 `compose.yaml` 默认挂载以下三类持久化数据，重装容器绝不丢书：

| 容器内路径 | 默认宿主机 / 卷位置 | 存放的核心数据 |
| --- | --- | --- |
| `/library/main` | `./data/library`（由 `HUMITE_LIBRARY_MAIN` 指定） | 主书库电子书原文件、上传暂存区 `.humite-staging`、历史版本 `.humite-versions` 与回收站 `.humite-trash` |
| `/var/lib/humite` | 命名卷 `humite-data` | 自定义阅读字体（`fonts/`）、剪藏文章离线插图（`content/articles/`）、加密书库密文分块（`content/vault/`）及自动生成的双 256-bit 实例密钥（`keys/`） |
| `/var/lib/postgresql` | 命名卷 `humite-postgres` | PostgreSQL 18 全部 74 张业务与会话表数据 |

> 另附 `tmpfs` 内存盘 `/tmp/humite`（`512 MB`），专供上传流式校验缓冲，减少机械硬盘与 SSD 碎片写入损耗。

## 二、家庭 NAS 部署与多书库分馆挂载

### 1. 群晖 DSM / 威联通 QTS / 绿联 UGOS Pro 部署要点

1. **对齐 NAS 共享文件夹权限（`HUMITE_UID` / `HUMITE_GID`）**：在 NAS 上通过 SSH 执行 `id 你的NAS用户名` 查看实际 UID/GID（例如群晖常见 `1026:100`），写入项目根目录 `.env`：
   ```dotenv
   POSTGRES_PASSWORD=请替换为高强度随机密码
   HUMITE_HTTP_PORT=8080
   HUMITE_LIBRARY_MAIN=/volume1/books/humite-main
   HUMITE_UID=1026
   HUMITE_GID=100
   TZ=Asia/Shanghai
   ```
2. **局域网 HTTP 访问保持 `HUMITE_COOKIE_SECURE=false`**：书林默认 `HUMITE_COOKIE_SECURE=false`，确保你在家里直接通过 `http://192.168.x.x:8080` 访问时浏览器能正常保存登录 Cookie。只有当你配置了全程 `HTTPS` 域名访问后，再将其改为 `true`。

### 2. 挂载多个物理硬盘分馆（多书库根目录）

如果你的小说放在 SSD 盘、几百 GB 的古籍扫描 PDF 放在大容量机械硬盘阵列上，可参考 `docker/compose.multi-root.example.yaml` 为 `app` 和 `worker` 同时挂载多个书库目录：

```yaml
services:
  app:
    environment:
      HUMITE_STORAGE_ROOTS_0_NAME: 主书库
      HUMITE_STORAGE_ROOTS_0_PATH: /library/main
      HUMITE_STORAGE_ROOTS_1_NAME: 古籍与画册分馆
      HUMITE_STORAGE_ROOTS_1_PATH: /library/archive
    volumes:
      - /volume1/ssd-books:/library/main
      - /volume2/hdd-archive:/library/archive
  worker:
    environment:
      HUMITE_STORAGE_ROOTS_0_NAME: 主书库
      HUMITE_STORAGE_ROOTS_0_PATH: /library/main
      HUMITE_STORAGE_ROOTS_1_NAME: 古籍与画册分馆
      HUMITE_STORAGE_ROOTS_1_PATH: /library/archive
    volumes:
      - /volume1/ssd-books:/library/main
      - /volume2/hdd-archive:/library/archive
```

## 三、飞牛 fnOS 原生应用包（`.fpk`）安装与构建

书林针对国内广受欢迎的 **飞牛私有云 fnOS（最低系统要求 `os_min_version=1.2.0`，应用包 ID `com.elexvx.humite`）** 提供了完整的原生应用目录 `fnos/` 与打包脚本：

1. **直接安装发行版 `.fpk`**：从 GitHub Releases 下载 `humite-v1.0.0.fpk`（或本地构建产物），打开飞牛 fnOS 桌面 **「应用中心 → 手动安装」** 上传 `.fpk`，按图形化安装向导选择书库存储文件夹与服务端口（默认 `8080`），即可在飞牛桌面生成 **「Humite · 书林」** 快捷图标一键启动。
2. **从源码自行打包 `.fpk`**：在仓库根目录运行官方打包脚本（脚本会自动按当前系统架构下载官方 `fnpack v1.3.4` 工具并在 `dist-fpk/` 输出安装包）：
   ```bash
   bash scripts/build-fpk.sh
   # 或使用 pnpm 脚本别名：
   pnpm fpk:build
   ```

## 四、配置 HTTPS 反向代理（为什么加密书库强烈建议开启 HTTPS？）

当你把书林映射到公网域名，或者希望在局域网非 `localhost` 地址下使用 **「加密书库」** 时，**必须配置 HTTPS**——因为现代浏览器安全规范规定，端到端加解密依赖的 `window.crypto.subtle`（Web Crypto API）仅在 **`HTTPS` 安全上下文** 或本机 `http://localhost` / `http://127.0.0.1` 下可用！

### 1. 修改 `.env` 开启安全 Cookie 与公网基准地址

```dotenv
HUMITE_COOKIE_SECURE=true
HUMITE_PUBLIC_BASE_URL=https://library.example.com
```

修改后执行 `bash docker/deploy.sh` 使环境变量生效。

### 2. Caddy 一键自动签发证书反代示例（极简推荐）

```text
library.example.com {
    request_body {
        max_size 10GB
    }
    reverse_proxy 127.0.0.1:8080
}
```

### 3. Nginx 反向代理大文件流式上传配置示例

若使用 Nginx / 宝塔 / 群晖反向代理，请务必放开 `client_max_body_size` 并关闭请求体缓冲，以保证大体积 PDF 流式上传顺畅无阻：

```nginx
server {
    listen 443 ssl http2;
    server_name library.example.com;

    ssl_certificate     /etc/nginx/certs/fullchain.pem;
    ssl_certificate_key /etc/nginx/certs/privkey.pem;

    client_max_body_size 10G;
    proxy_request_buffering off;
    proxy_buffering off;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 600s;
        proxy_send_timeout 600s;
    }
}
```

部署上线后，如何做好万无一失的数据备份、整馆迁移与健康巡检？请继续阅读：[备份恢复、批量迁移与日常运维](operations.md)。
