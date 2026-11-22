---
title: 备份、恢复与日常运维
description: 掌握 Humite 四大持久化区域的停写一致性备份、异机灾难恢复步骤、恢复演练清单与日常巡检规范。
---

# 备份、恢复与日常运维

Humite 的业务状态横跨关系型数据库、应用私有数据卷与 NAS 物理书库。**仅导出 PostgreSQL 数据库并不足以恢复整套系统**——若缺少配套的实例加密密钥、文钞附件、秘阁密文分块或原书文件，恢复后会出现封面/字体缺失、文章配图损坏甚至秘阁永久无法解密。

## 一、四大持久化区域盘点

制定备份策略前，请确保覆盖以下全部持久化位置：

| 持久化区域 | 默认位置（Compose） | 包含的核心资产 | 丢失影响 |
| --- | --- | --- | --- |
| **1. PostgreSQL 18 数据库** | 命名卷 `humite-postgres`（通过 `pg_dump` 逻辑导出） | 69 张表的书目、分类/标签/丛书、用户与 60 项权限策略、阅读进度/时长、高亮批注/随笔、文章元数据、秘阁信封（`personal_vault`）与任务历史 | 全部编目、账户、笔记与关联关系丢失 |
| **2. 应用私有数据卷** | 命名卷 `humite-data`（容器内 `/var/lib/humite`） | `keys/`（自动生成的 AI 与 TOTP/秘阁主密钥）、`content/articles/`（离线净化文章正文与配图）、`content/vault/`（个人秘阁 1 MiB AES-256-GCM 密文分块）、`fonts/`（自定义阅读字体） | **秘阁密文永久不可解**、TOTP 失效、离线文章配图与自定义字体丢失 |
| **3. NAS 物理书库目录** | 宿主机 `HUMITE_LIBRARY_MAIN`（容器内 `/library/main`） | 原始 EPUB/PDF 文件，以及 `.humite-assets`（封面缓存）、`.humite-staging`、`.humite-trash`（回收站原书）、`.humite-versions`（写回前历史版本）与历史 `.silvae-*` 目录 | 在线阅读与原书下载失效、回收站与历史版本无法恢复 |
| **4. 环境配置与外部密钥** | 宿主机 `.env` 及反向代理配置 | 数据库连接凭据、挂载路径顺序、对外域名，以及显式配置的 `HUMITE_AI_SETTINGS_ENCRYPTION_KEY` / `HUMITE_TWO_FACTOR_ENCRYPTION_KEY` | 若密钥在 `.env` 中定义而未备份，同样导致加密配置与秘阁不可解 |

> **历史秘阁兼容提醒**：若实例中仍有成员尚未完成从旧版浏览器设备密钥（v2 IndexedDB）到当前 `v3 two-factor` 服务端信封的在线迁移，在全部成员迁移完毕前还需保留原阅读浏览器的本地站点数据。

## 二、标准停写一致性备份流程

为避免备份瞬间恰逢 Worker 移动物理文件或写入秘阁分块造成「库表记录与磁盘文件错位」，推荐在低峰维护窗口暂停 `app` 与 `worker` 写入后执行三件套备份：

```sh
# 0. 创建带时间戳的备份目录并加载 .env 变量
STAMP=$(date +%Y%m%d-%H%M%S)
BACKUP_DIR="$PWD/backups/$STAMP"
mkdir -p "$BACKUP_DIR"
set -a && source .env && set +a

# 1. 停止应用与异步 Worker，冻结业务与磁盘写入（保持 postgres 运行以执行逻辑导出）
docker compose stop app worker

# 2. 导出 PostgreSQL 自定义压缩格式归档（切勿直接 tar 拷贝运行中的 PG 数据目录）
docker compose exec -T postgres sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' \
  > "$BACKUP_DIR/humite-db.dump"

# 3. 归档应用私有数据卷（请先用 docker volume ls 核对真实卷名，默认项目名为 humite_humite-data）
docker run --rm \
  -v humite_humite-data:/source:ro \
  -v "$BACKUP_DIR:/backup" \
  alpine tar -C /source -czf /backup/humite-data.tar.gz .

# 4. 归档物理书库目录（替换为 .env 中 HUMITE_LIBRARY_MAIN 的真实绝对路径；含隐藏 .humite-* 目录）
tar -C "$HUMITE_LIBRARY_MAIN" -czf "$BACKUP_DIR/humite-library.tar.gz" .

# 5. 备份脱敏后的结构说明并加密保存 .env（请使用 gpg/age 或加密备份盘存放含密钥文件）
cp .env "$BACKUP_DIR/dotenv.backup"
chmod 600 "$BACKUP_DIR/dotenv.backup"

# 6. 恢复服务并检查健康状态
docker compose start worker app
curl -fsS http://127.0.0.1:${HUMITE_HTTP_PORT:-8080}/actuator/health/readiness
```

### 备份安全守则

- **先查卷名再执行**：Docker 命名卷前缀取决于 Compose 项目名（例如旧项目升级环境可能仍绑定自定义外部卷名），执行前务必通过 `docker volume ls` 核实。
- **异地与加密存储**：遵循 `3-2-1` 备份原则，将 `$BACKUP_DIR` 加密同步至独立 NAS 存储池或离线对象存储；由于 `humite-data.tar.gz` 与 `dotenv.backup` 内含主加密密钥，备份归档本身必须加密并严格限制读取权限。

## 三、灾难恢复标准步骤

恢复操作应面向**全新或隔离的空环境**执行，切勿直接把 `pg_restore` 强行灌入已有线上数据的非空数据库：

```sh
# 1. 准备匹配的 .env（确保两个 ENCRYPTION_KEY 与备份时刻完全一致）与空的书库挂载目录
mkdir -p /path/to/restored-library

# 2. 仅启动空 PostgreSQL 18 容器并等待就绪，同时预先创建 humite-data 空卷
docker compose up -d postgres
docker compose stop app worker

# 3. 将数据库 dump 导入新建的空库
cat "$BACKUP_DIR/humite-db.dump" | docker compose exec -T postgres \
  sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists --no-owner'

# 4. 恢复应用私有数据卷（核对目标环境实际卷名）与物理书库归档
docker run --rm \
  -v humite_humite-data:/restore \
  -v "$BACKUP_DIR:/backup:ro" \
  alpine sh -c 'rm -rf /restore/* /restore/.[!.]* 2>/dev/null || true; tar -C /restore -xzf /backup/humite-data.tar.gz'

tar -C /path/to/restored-library -xzf "$BACKUP_DIR/humite-library.tar.gz"
chown -R "${HUMITE_UID:-1000}:${HUMITE_GID:-1000}" /path/to/restored-library

# 5. 启动 app 与 worker 并观察日志
docker compose up -d worker app
docker compose logs -f app worker
```

## 四、恢复演练验收清单（每季度建议执行一次）

备份文件存在不等于可恢复。建议定期在独立端口与隔离 Compose 项目名（`docker compose -p humite-drill ...`）下执行完整恢复演练，逐项核验：

1. **基础健康与迁移历史**：`/actuator/health/readiness` 返回 `UP`，`flyway_schema_history` 状态正常且无失败记录。
2. **账户与权限策略**：Owner 账户可正常登录，`GET /api/v1/auth/permissions` 返回原角色自定义授权配置。
3. **馆藏阅读与进度批注**：随机抽检 EPUB 与 PDF 各一本，确认封面显示正常、在线打开翻页流畅、历史高亮批注与阅读进度完整呈现。
4. **文钞馆与自定义字体**：打开一篇含配图的离线剪藏文章确认图片正常加载；在阅读器切换已上传的自定义字体确认正常渲染。
5. **个人秘阁 TOTP 解封**：输入动态口令完成二次验证，确认能够通过 `POST /api/v1/vault/key/open` 正常解封并在浏览器端流式解密阅读秘阁藏书。

## 五、日常运维巡检习惯

- **暂存与回收站治理**：未提交的流式上传会话在超过 `HUMITE_UPLOAD_RETENTION`（默认 `24h`）后由 Worker 自动清理 `.humite-staging`；但回收站（`.humite-trash`）与元数据写回历史副本（`.humite-versions`）不会无故自动删除，Owner 可定期在 `/settings#catalog/recycle-bin` 审阅并彻底清理不再需要的废弃大文件。
- **关注异步文件队列**：批量执行元数据写回或重命名后，在 `/settings#catalog/operations` 确认队列全部收敛为 `SUCCEEDED`；若出现 `FAILED` 任务，优先排查 NAS 挂载掉线或目录权限变更。
- **审阅安全日志**：定期查看 `/settings#users/logins` 中的异常登录失败记录与管理员操作审计。
