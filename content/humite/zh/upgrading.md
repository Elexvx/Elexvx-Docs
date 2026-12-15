---
title: 升级引擎原理与历史版本兼容（研发文档）
description: Humite v1.0.0 研发升级规范：详解 SystemUpdateService 在线版本检测、应用内升级作业状态机、Flyway 自动迁移回滚边界以及旧版 Silvae 资产的无损兼容机制。
---

本页属于**研发文档**，深入说明 Humite `v1.0.0` 新增的**在线更新检测与升级编排子系统（`updates` 包）**、数据库平滑演进策略及历史遗留 `Silvae` 部署环境的兼容契约。日常操作步骤可参阅用户文档中的[日常备份、搬家恢复与版本升级](operations.md)。

## 一、在线版本检测与升级编排架构（`V10`）

自 `V10__system_updates.sql` 起，后端引入 `SystemUpdateController`、`system_update_state` 与 `system_upgrade_jobs`，实现运行环境自感知的版本生命周期管理：

### 1. 运行环境探知与更新渠道策略
- **运行态自动识别**：服务端启动时自动判定当前处于 `DOCKER` 容器运行态还是 `LOCAL` 宿主机进程运行态，并在 `/api/v1/system-updates/status` 中返回 `runtime` 标识及是否具备宿主机自动升级执行条件。
- **双渠道版本解析**：
  - `STABLE`（仅正式版）：过滤掉带有 `prerelease = true` 标记的 GitHub Releases，仅比对语义化正式发行标签。
  - `PRERELEASE`（包含预发布版）：纳入 RC / Beta 等预发布标签。
- **后台周期轮询与限流容错**：支持 `1–168` 小时可配置自动巡检间隔；对上游接口的异常状态细分为 `UP_TO_DATE`、`UPDATE_AVAILABLE`、`RATE_LIMITED`（附带限流重置时间预测）、`TIMEOUT`、`UNAVAILABLE` 与 `INVALID_RESPONSE`，绝不因外网不可达阻塞主业务线程。
- **顶栏横幅与红点联动**：当检测到高于当前运行版本且未被管理员调用 `POST /api/v1/system-updates/dismiss` 忽略的目标版本时，前端向 `OWNER` / `ADMIN` 展示 `AdminUpdateBanner` 并在头像菜单「管理设置」旁渲染 `.bk-update-dot` 提示点。

### 2. 升级作业状态机（`system_upgrade_jobs`）
当环境满足受控应用内升级条件且管理员触发 `POST /api/v1/system-updates/upgrade` 时，后台创建唯一活跃升级作业并按以下状态流转：

1. `PENDING`：作业入库排队，写入起始版本 `from_version` 与目标版本 `to_version`。
2. `CHECKING`：校验磁盘空间、升级执行器权限及无活跃高危写文件锁。
3. `PULLING`：拉取目标发行版制品或镜像层。
4. `APPLYING`：替换或预备新版运行制品。
5. `RESTARTING`：触发服务优雅停机与新进程拉起；此时前端进入自动重连轮询态，待 `/actuator/health/readiness` 重新返回 `200` 且版本号跃迁后提示刷新页面。
6. `SUCCEEDED` / `FAILED` / `BLOCKED`：终态落库审计；在标准隔离 Docker 容器（未挂载宿主机 Docker Socket 或外部受管升级器）中，系统安全判定为受限模式，直接在前端渲染无损手动升级命令供一键复制执行。

## 二、Docker Compose 生产滚动升级与回滚规程

### 1. 标准升级执行顺序
1. **升级前一致性快照**：执行 `pg_dump -Fc` 备份 `postgres` 数据库，并归档 `humite-data` 卷与 `.env`。
2. **拉取新版镜像并重建计算容器**：
   ```bash
   docker compose pull app worker
   docker compose up -d app worker
   ```
3. **启动期 Flyway 自动演进**：`app` 容器启动时自动获取 PostgreSQL 咨询锁（Advisory Lock），按版本号顺序执行尚未应用的 `V*__*.sql` 迁移脚本，校验历史脚本 Checksum 无误后释放锁并开放 `readiness` 探针。

### 2. 升级异常回滚红线
- **代码层回滚（无新增破坏性 Schema 变更时）**：可将镜像标签固定回上一稳定版本（例如 `ghcr.io/johntao2004/humite:v1.0.0`）重启 `app` 与 `worker`。
- **包含新增 Flyway 版本时的回滚**：由于 Flyway 社区版采用前向演进（Forward-only）模型，若新版已写入新的 `flyway_schema_history` 记录，严禁直接用旧版二进制强行连回已升版数据库——必须同步使用升级前生成的 `pg_dump` 备份与 `humite-data` 归档执行配对恢复。

## 三、旧版 `Silvae` 历史部署兼容说明

Humite 在品牌重命名与 `v1.0.0` 架构收敛过程中，保留了对早期 `Silvae` 历史数据的向后兼容能力：

- **内部受管隐藏目录**：新写入统一使用书库根目录下的 `.humite-trash`、`.humite-staging`、`.humite-versions`、`.humite-cache` 与 `.humite-assets`；`InternalPaths` 同时保留对历史 `.silvae-*` 同名隐藏目录的只读引用与扫描避让，不会把历史隔离区文件误当新书重复入库。
- **加密书库旧版密钥信封在线迁移（`POST /api/v1/vault/key/migrate`）**：若老用户曾使用旧版 KDF 参数封装个人保险箱密钥，首次在 `v1.0.0` 验证解锁时可无缝调用信封迁移端点升级至当前加密套件，无需重传底层密文分块。
- **移除 Google Books 后的平滑降级（`V6`）**：旧库升级经过 `V6__remove_google_books_metadata_provider.sql` 时会自动清理废弃的 `GOOGLE_BOOKS` 配置行与历史缓存，外部书源自动收敛为无需商业配额密钥即可稳定使用的 `OPEN_LIBRARY` 与 `WIKIDATA`。
