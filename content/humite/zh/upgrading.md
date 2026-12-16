---
title: 版本升级与数据库自动迁移
description: Humite（书林）平滑升级指南：详解基于 docker-socket-proxy 最小权限边车的网页内一键自更新、命令行标准滚动升级、飞牛 fnOS 应用升级与 Flyway 前向兼容迁移约定。
---

Humite 从架构设计上遵循 **「拉取新镜像即自动完成数据库无损演进」** 的零手工 SQL 升级准则。你可以选择**网页后台一键升级**或**终端命令行升级**两种方式。

## 一、推荐方式：基于 `docker-socket-proxy` 的网页内一键升级

直接将宿主机的 `/var/run/docker.sock` 裸挂载给业务容器在安全审计上等同于授予宿主机 root 权限。为此，Humite `v1.0.0` 提供了 **`docker/compose.socket-proxy.yaml`** 最小权限边车方案：

### 1. 开启安全自更新边车

在宿主机执行一次：

```bash
bash docker/deploy.sh --self-update-proxy
```

该模式会启动一个只读受限的 `socket-proxy` 边车容器，仅向内部网络白名单放行容器查询、镜像拉取与自身服务重建所需的最小 Docker Engine API，严格拦截宿主机特权容器挂载与跨栈操作。

### 2. 在网页后台检查并触发升级

1. 使用管理员或站点所有者账号进入 **「管理设置 → 系统更新 → 系统更新（`#system/updates`）」**。
2. 点击右上角 **「检查更新」**（或等待后台按 `1–168` 小时周期自动轮询 `elexvx/Humite` GitHub Releases）。
3. 当检测到新版本时，确认近期已完成 [三要素热备份](operations.md) 后点击一键更新：后台会记录 `system_update_jobs` 审计流水，先完整拉取新镜像（默认超时 `15m`），再协调重建 `app` 与 `worker` 容器。

## 二、命令行标准升级流程

若你采用默认零 Socket 隔离模式运行（`bash docker/deploy.sh`），在宿主机终端执行以下三步即可完成升级：

```bash
cd Humite

# 1. 升级前先导出一份数据库快照作为回滚保底
docker compose exec -T postgres sh -c 'pg_dump -U "${POSTGRES_USER:-humite}" -Fc "${POSTGRES_DB:-humite}"' > "./humite-pre-upgrade-$(date +%Y%m%d).dump"

# 2. 拉取最新仓库脚本与最新官方镜像（ghcr.io/elexvx/humite:latest）
git pull --ff-only
docker compose pull app worker

# 3. 平滑滚动重启并等待就绪探针恢复 UP
bash docker/deploy.sh
```

若需要锁定特定发行版本号（例如固定运行 `v1.0.0` 而不随 `latest` 浮动），只需在 `.env` 中指定：

```dotenv
HUMITE_IMAGE=ghcr.io/elexvx/humite:1.0.0
```

## 三、飞牛 fnOS（`.fpk`）版本升级

在飞牛私有云 fnOS 上，下载新版 `humite-v<版本号>.fpk`（或执行 `bash scripts/build-fpk.sh <版本号>` 本地构建），在 **「飞牛应用中心 → 手动安装」** 上传新版安装包覆盖升级即可——原有的 PostgreSQL 数据卷、主书库文件夹与 `/var/lib/humite/keys` 双加密密钥均会被完整保留。

## 四、Flyway 自动迁移机制与回滚注意事项

1. **自动排他锁迁移**：新容器启动时，Flyway `12.4.0` 会在 PostgreSQL advisory lock 保护下对比 `flyway_schema_history` 表，仅顺序执行尚未应用的新增量脚本（例如 `V12` → `V15`），`app` 与 `worker` 并发启动也不会冲突。
2. **严禁跨大版本直接降级镜像**：Flyway 采用严格前向迁移（Forward-only）模型。如果未来从更高版本退回旧版镜像，必须配合恢复第 1 步备份的 `humite-pre-upgrade.dump` 数据库快照，避免旧版代码读取新版表结构报错。

下一章面向参与代码贡献与本地调试的开发者：[本地源码构建、架构门禁与开发指南](development.md)。
