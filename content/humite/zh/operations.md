---
title: 备份恢复、整馆迁移与日常运维
description: Humite（书林）日常运维操作手册：涵盖网页端一键 ZIP 整馆导入导出、三要素全量冷/热备份（数据库 + 书库文件 + 实例密钥卷）、灾难恢复演练与健康探针监控。
---

一座能够陪伴你和家人十年、二十年的私人数字藏书阁，核心底气来自于**可随时完整迁出、坏盘也能百分之百复原**的备份机制。本章总结两种互补的备份与运维方案。

## 一、方案 A：网页端「批量导入导出」轻量级馆藏迁移

如果你只是想把馆内整理好的全部电子书及其书名、作者、ISBN、学科分类和封面迁往另一台新电脑，甚至无需登录 SSH 敲命令：
1. 进入 **「管理设置 → 馆藏文件 → 批量导入导出（`#catalog/transfer`）」**。
2. 点击 **「导出书库」**，后台 `worker` 会将正式藏书原件与结构化书目清单打包为单个 `.zip` 归档文件，完成后直接点击下载到本地移动硬盘。
3. 在新部署的书林后台打开同一面板，点击 **「上传 ZIP 导入」** 选定该归档包，即可一键还原整套藏书与编目信息！

> 注意：网页端 ZIP 导出聚焦于**公共馆藏书籍与书目元数据**；如果你需要连同**全站成员账号、每个人的私人阅读进度、五色划线批注、剪藏文章、自定义字体以及加密书库**百分之百无损克隆，请采用下方的「方案 B：全量三要素备份」。

## 二、方案 B：全量三要素无损备份（重要必读）

书林的全部状态由且仅由以下**三块数据**组成，日常定时备份时**缺一不可**：

1. **PostgreSQL 数据库转储（`humite.dump`）**：保存所有账号、权限、书目索引、阅读进度、划线批注、随笔与配置。
2. **主书库及分馆文件夹（`./data/library`）**：保存所有电子书物理原件与封面。
3. **`humite-data` 持久化卷（特别是 `/var/lib/humite/keys`！）**：保存文章离线插图、自定义字体、加密书库密文分块，以及**解封 AI 密钥和加密书库主密钥所必需的两个 256-bit 实例密钥文件**（`ai-settings-encryption-key` 与 `two-factor-encryption-key`）。

> 关键提醒：如果弄丢了 `/var/lib/humite/keys/two-factor-encryption-key`（且未在 `.env` 备份该密钥），即使恢复了数据库和密文文件，所有成员原有的「加密书库」主密钥信封也将永远无法解封！

### 三条命令完成在线热备份

在书林项目根目录下执行以下命令（无需停机，PostgreSQL `pg_dump -Fc` 保证事务一致性快照）：

```bash
BACKUP_DIR="./backups/$(date +%Y%m%d-%H%M%S)"
mkdir -p "$BACKUP_DIR"

# 1. 导出一致性 PostgreSQL 数据库快照
docker compose exec -T postgres sh -c 'pg_dump -U "${POSTGRES_USER:-humite}" -Fc "${POSTGRES_DB:-humite}"' > "$BACKUP_DIR/humite.dump"

# 2. 打包主书库物理目录（如有额外分馆请一并打包）
tar -czf "$BACKUP_DIR/library-main.tar.gz" -C ./data library

# 3. 打包 humite-data 卷（含 keys/ 双实例加密密钥、文章插图、字体与加密书库分块）
docker compose exec -T app tar -czf - -C /var/lib/humite . > "$BACKUP_DIR/humite-var.tar.gz"

# 4. 同时备份根目录 .env（建议异地加密存放）
cp .env "$BACKUP_DIR/env.backup"
chmod 600 "$BACKUP_DIR"/*
```

## 三、在新机器上 100% 无损恢复整座书林

换了新 NAS 或新服务器后，按以下顺序即可完整复刻旧机状态：

```bash
# 1. 拷入备份的 .env 并还原主书库文件夹
cp env.backup .env && chmod 600 .env
mkdir -p ./data && tar -xzf library-main.tar.gz -C ./data

# 2. 先仅启动 postgres 并导入数据库转储
docker compose up -d postgres
cat humite.dump | docker compose exec -T postgres sh -c 'pg_restore -U "${POSTGRES_USER:-humite}" -d "${POSTGRES_DB:-humite}" --clean --if-exists'

# 3. 还原 humite-data 命名卷内容（含 keys/、content/、fonts/）
docker compose run --rm --entrypoint sh app -c 'tar -xzf - -C /var/lib/humite' < humite-var.tar.gz

# 4. 拉起全套服务并验证健康状态
bash docker/deploy.sh
```

## 四、日常监控探针与日志巡检

- **存活与就绪探针**：
  - 综合健康检查：`curl -fsS http://127.0.0.1:8080/actuator/health`（正常返回 `{"groups":["liveness","readiness"],"status":"UP"}`）。
  - 就绪探针（适合接入 Uptime Kuma / Prometheus Blackbox）：`http://127.0.0.1:8080/actuator/health/readiness`。
- **查看实时日志**：
  - 全栈日志跟踪：`pnpm docker:logs`（即 `docker compose logs -f`）。
  - 单独排查后台异步解析或文件操作任务：`docker compose logs -f worker`。
- **自动到期清理机制**：`worker` 进程会按「管理设置 → 高级设置」中设定的保留周期，在后台自动清理过期的未确认上传草稿（默认 24 小时）、到期回收站文件（默认 30 天）与旧文件历史版本（默认 30 天），长期运行无需人工清垃圾。

遇到登录不上、加密书库打不开或上传大文件报错怎么办？请查阅下一章：[常见问题与排障速查](troubleshooting.md)。
