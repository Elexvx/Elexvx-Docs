---
title: 版本升级与历史兼容
description: 了解 Humite 容器实例升级规范、合并基线 V1 数据库结构说明，以及旧版 Silvae 命名卷、内部目录与秘阁密文的无损兼容机制。
---

# 版本升级与历史兼容

本指南面向两类运维场景：**Humite 常规版本滚动升级**，以及**从早期 `Silvae` 品牌实例无损迁移至当前 `Humite` 基线（`f23284c`）**。

> **核心安全铁律**：切勿使用文本全局替换修改 PostgreSQL 数据库转储文件、NAS 物理书籍或密文目录，也切勿在升级时运行 `docker compose down -v`。所有历史目录、扩展元数据字段与密文协议均由代码层内置双轨回读兼容。

## 一、常规 Humite 实例升级流程

对于已在当前 `Humite` 架构上运行并采用单一合并基线 `V1__initial_schema.sql` 初始化的实例，升级步骤如下：

1. **执行停写一致性备份**：严格按照[备份、恢复与日常运维](operations.md)备份 PostgreSQL（`pg_dump -Fc`）、`humite-data` 命名卷、物理书库目录与 `.env`。
2. **核对配置变更**：对照新版 `.env.example` 与[环境变量与配置参考](configuration.md)，检查是否有新增必填或推荐变量。
3. **拉取更新并重建服务**：
   ```sh
   docker compose up -d --build
   docker compose logs -f app worker
   ```
4. **验证就绪与业务功能**：确认 `GET /actuator/health/readiness` 返回 `UP`，抽检书库浏览、阅读器翻页与后台任务队列正常。

## 二、数据库基线说明（`V1__initial_schema.sql` 合并基线）

在当前代码基线（`f23284c`）中，Flyway 迁移脚本已收敛为单一不可变基线文件 `apps/server/src/main/resources/db/migration/V1__initial_schema.sql`（共 1,554 行，包含 **69 张数据表** 与 `humite_bump_catalog_revision`、`humite_claim_book_content` **2 个核心函数**，不再包含独立的 `V2__humite_brand.sql`）：

- **全新部署实例**：首次启动 `app` 时，Flyway 自动在空库上一次性创建全套 69 张表、触发器与默认 `Humite` 站点配置。
- **早期 `Silvae` 或合并前开发库迁移注意**：
  - 若旧数据库的 `flyway_schema_history` 记录的是早期拆分版本或不同的 `V1` 校验和（checksum），直接连接新镜像启动会触发 Flyway 校验保护并拒绝启动——**这是预期安全保护，严禁盲目执行 `flyway repair` 掩盖结构差异**。
  - 正确做法是在隔离副本数据库上比对旧库对象（如确认旧函数 `silvae_bump_catalog_revision` / `silvae_claim_book_content` 及表结构差异），在测试环境完成数据导出导入或结构对齐并验证通过后，再切换正式流量。

## 三、从旧版 `Silvae` 实例复用命名卷与路径

Docker Compose 默认项目名已由 `silvae` 改为 `humite`，因此默认命名卷前缀也会变化。若直接在新项目名下启动而不指定外部卷，Docker 会新建空白卷，看似“数据消失”（原数据其实仍完好保存在旧卷中）。

### 1. 查询既有真实卷名

```sh
docker volume ls
```

记录旧实例实际使用的应用数据卷名（例如 `silvae_silvae-data`）与 PostgreSQL 卷名（例如 `silvae_silvae-postgres`）。

### 2. 配置 `.env` 与外部卷覆盖文件

复制 `.env.example` 为 `.env`，将 `POSTGRES_DB`、`POSTGRES_USER`、`POSTGRES_PASSWORD`、`HUMITE_LIBRARY_MAIN` 以及两个加密密钥（`HUMITE_AI_SETTINGS_ENCRYPTION_KEY`、`HUMITE_TWO_FACTOR_ENCRYPTION_KEY`，若此前在环境变量中配置）填入旧实例真实值（注意：修改 `.env` 不会改动既有 PostgreSQL 卷内的数据库账户名与密码）。

新建 `docker/compose.existing-volumes.yaml` 显式绑定旧命名卷：

```yaml
volumes:
  humite-data:
    external: true
    name: REPLACE_WITH_EXISTING_APP_DATA_VOLUME
  humite-postgres:
    external: true
    name: REPLACE_WITH_EXISTING_POSTGRES_VOLUME
```

先用 `config` 审阅渲染后的挂载结果，确认无误后在隔离演练通过的前提下启动：

```sh
docker compose -f compose.yaml -f docker/compose.existing-volumes.yaml config
docker compose -f compose.yaml -f docker/compose.existing-volumes.yaml up -d --build
```

### 3. 本地裸机部署路径映射

若此前采用非容器本地运行且私有内容位于 `$HOME/.silvae/content`，升级后请在环境变量中显式设置 `HUMITE_CONTENT_STORAGE_PATH` 指向原路径，并将所有旧 `SILVAE_*` 环境变量逐项迁移为对应的 `HUMITE_*` 名称（服务端不再读取 `SILVAE_*` 环境变量）。

## 四、代码层内置的历史兼容矩阵

为保证既有藏书、批注、历史备份与加密秘阁零损可读，Humite 在存储与加解密边界保留了完整的向后兼容层：

| 兼容维度 | 新写入标准（Humite） | 历史存量兼容行为（Silvae） | 运维禁忌 |
| --- | --- | --- | --- |
| **书库内部受管目录** | `.humite-assets`、`.humite-staging`、`.humite-trash`、`.humite-versions` | 扫描器同时忽略 `.humite-*` 与 `.silvae-*`；封面读取、暂存恢复、回收站还原与历史版本回滚均可无缝读取原 `.silvae-*` 相对路径 | **禁止手动重命名旧 `.silvae-*` 文件夹**，因为数据库表保存了当时的相对路径 |
| **EPUB / PDF 写回扩展元数据** | 写回自定义扩展标识采用 `humite` 命名空间 | 解析器回读原书内嵌元数据时同时识别 `humite` 与历史 `silvae` 扩展字段 | 无需批量重写全部馆藏文件 |
| **秘阁服务端主密钥信封** | `VaultKeyCipher` 使用 `humite:vault:content-key:v1` 域封装新信封 | 解封已有信封时自动兼容回退识别 `silvae:vault:content-key:v1` 域 | 严禁更换 `HUMITE_TWO_FACTOR_ENCRYPTION_KEY` |
| **秘阁浏览器分块密文格式** | 分块 AAD 协议前缀保持 `silvae:vault:chunk:v1:<id>:<index>:<count>:<size>` | 持久密文关联数据（AAD）、HKDF 派生上下文与旧版迁移读取的浏览器 IndexedDB 名称属于**不可变二进制存储协议**，永久保留以保证存量密文 100% 可解密 | 严禁篡改密文文件或清空未迁移浏览器的 IndexedDB |
| **旧版秘阁密钥升级（v1/v2 → v3）** | 新开通秘阁直接采用 `v3 two-factor`（TOTP 会话验证 + 服务端信封） | 旧版口令派生（v1 Argon2id）或浏览器设备密钥（v2 IndexedDB）访问时返回 `409 VAULT_LEGACY_KEY_REQUIRED`，前端引导在原浏览器一键调用 `POST /api/v1/vault/key/migrate` 无损升级至 v3 | 升级完成前切勿清除原浏览器的本地存储 |
| **登录 Cookie 与前端本地偏好** | 会话 Cookie 改为 `HUMITE_SESSION`；`localStorage` 键采用 `humite.*` 前缀 | 升级后所有成员需重新登录一次，浏览器端主题偏好或字号可能恢复默认值，服务端阅读进度与批注完全不受影响 | 反向代理若配置了按 Cookie 名转发白名单，需同步更新为 `HUMITE_SESSION` |

## 五、回退预案

若升级过程在验证阶段发现异常需要回退：

1. 立即执行 `docker compose stop app worker` 冻结现场，保留容器日志供诊断。
2. 切勿将已发生新版写入的数据库或应用卷直接挂载回旧版本代码运行。
3. 使用升级前留存的一致性备份（PostgreSQL dump + `humite-data` 归档 + 书库快照 + 原 `.env`）在空库与空卷上完整恢复至升级前状态，再启动原版本镜像。
