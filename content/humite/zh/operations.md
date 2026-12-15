---
title: 日常备份、搬家恢复与版本升级（用户文档）
description: 用大白话教你给书林做万无一失的日常备份、换新电脑或新 NAS 时整站无损搬家恢复、检查硬盘空间，以及在后台一键检查升级新版本。
---

自己建私人藏书阁最大的好处，就是所有心血都攥在自己手里。只要学会这一篇里的**简单备份四件套**和**平滑升级步骤**，哪怕有一天硬盘老化坏了，或者你买了一台全新的 NAS 想整站搬家，都能在十几分钟里分毫不差地恢复回来，连每本书读到第几页、画的每一道彩色荧光笔都不会丢！

## 一、平时备份到底要存哪四样东西？

给书林做完整备份，其实就是把下面这 **4 样东西** 打包拷到移动硬盘或另一块盘里：

1. **你的 `.env` 配置文件**（里面有数据库口令和环境配置——**重中之重，一定要拷一份！**）。
2. **数据库导出的备份文件**（装着所有账号、书目简介、分类标签、阅读进度、划线笔记、随笔和书单）。
3. **`humite-data` 百宝箱数据卷**（装着上传的自定义阅读字体、剪藏文章离线下载的图片、加密书库的密文分块以及 `/var/lib/humite/keys` 下的安全主密钥文件）。
4. **你的电子书库文件夹**（对应 `HUMITE_LIBRARY_MAIN`，装着所有 `.epub`、`.pdf` 原文件以及隐藏的 `.humite-assets` 裁剪书封缓存）。

建议采用最经典的 **「3-2-1 安心备份法」**：重要藏书与备份包保留 **3 份**，存在 **2 种不同设备**上（比如 NAS 里一份＋移动硬盘里一份），其中 **1 份放在异地或加密云盘**里。

## 二、三步完成一次干净完整的备份

为了防止你在拷贝到一半时刚好有家人在传新书导致文件对不上，建议挑晚上没人上传新书的几分钟，在 `compose.yaml` 所在的文件夹打开终端，按顺序执行下面三步：

### 第 1 步：先把所有书目与读书笔记从数据库导出成一个文件
保持数据库运行，执行下面一行命令，就会在当前目录生成一个叫 `humite-db-backup.dump` 的完整数据库快照文件：
```bash
docker compose exec -T postgres pg_dump -U humite -d humite -Fc > humite-db-backup.dump
```

### 第 2 步：暂停网页与后台管家 1 分钟，打包「百宝箱数据卷」
先让 `app` 和 `worker` 短暂歇一下（停写防冲突），把 `humite-data` 卷打包成 `humite-data-backup.tar.gz`，打完包立刻恢复运行：
```bash
docker compose stop app worker

docker run --rm \
  -v humite_humite-data:/source:ro \
  -v "$PWD":/backup \
  alpine tar czf /backup/humite-data-backup.tar.gz -C /source .

docker compose start app worker
```

:::info[小提示]
由于官方 `compose.yaml` 固定声明了项目名 `name: humite`，数据卷默认名字就是 `humite_humite-data`；如果你改过项目名，可以先用 `docker volume ls` 看一眼确切名字（以 `_humite-data` 结尾），替换上面 `-v` 冒号左边的名字即可。
:::

### 第 3 步：把电子书文件夹和配置文件一起拷走
把刚才生成的 **`humite-db-backup.dump`**、**`humite-data-backup.tar.gz`**、同目录下的 **`compose.yaml` 与 `.env`**，连同你的 **电子书文件夹**（注意连同里面的隐藏文件夹一起完整拷贝或打包）复制到移动硬盘或备份盘里，一次万无一失的全量备份就完成了！

## 三、换新电脑或新 NAS 时，怎么原封不动搬家恢复？

假设你买了一台全新的主机，想把旧机器上的书林 100% 搬过来：

1. 在新机器上建好文件夹，把备份好的 `compose.yaml`、**原来的 `.env` 文件** 和 **电子书文件夹** 放到对应位置。
2. 先只启动空的数据库并创建好存储卷，然后把 `humite-data-backup.tar.gz` 解压倒回新卷，再把 `humite-db-backup.dump` 倒回数据库：
   ```bash
   # 1. 先只启动数据库
   docker compose up -d postgres

   # 2. 先创建并停止主服务以生成好空的 humite_humite-data 卷，然后把百宝箱文件与密钥倒回去
   docker compose create app worker
   docker run --rm \
     -v humite_humite-data:/target \
     -v "$PWD":/backup:ro \
     alpine sh -c "rm -rf /target/* /target/.[!.]* 2>/dev/null || true; tar xzf /backup/humite-data-backup.tar.gz -C /target"

   # 3. 把数据库备份倒回去
   docker compose exec -T postgres pg_restore -U humite -d humite --clean --if-exists < humite-db-backup.dump

   # 4. 正式启动全部服务！
   docker compose up -d
   ```
3. 打开浏览器登录新机器网址，去 **「管理设置 → 书库目录」** 点一下 **「重新检查」**，你会发现所有封面、剪藏文章配图、阅读进度百分比、彩色划线甚至加密书库都跟搬家前一模一样！

## 四、平时怎么升级到书林新版本？

当书林发布了新功能或优化修复时，升级过程会自动帮你保留全部原有数据并自动升级数据库结构，你只需要花两分钟做下面两步：

1. **在网页后台看一眼更新内容**：
   当顶栏或右上角头像旁出现更新提示时，进入 **「管理设置 → 系统更新」**，点击 **「查看完整发行说明」** 了解新版变化。
2. **执行升级生效**：
   - 如果当前环境支持应用内直接升级，点击页面上的 **「应用内升级」** 并确认即可自动拉取重启，重启好后点击 **「立即刷新」** 就能用上新版本。
   - 如果是标准 Docker Compose 部署，页面会直接给出专属升级命令，点击 **「复制命令」**（或在升级前先顺手跑一遍上面第 1 步导出个数据库备份），在 `compose.yaml` 所在目录执行两行命令即可平滑换新（切记**不要**执行带 `-v` 的 `docker compose down -v`）：
     ```bash
     docker compose pull app worker
     docker compose up -d app worker
     ```

日常维护就是这么简单！万一使用过程中碰到了“登不进去”“提示只读”“换了新手机没法输两步验证码”之类的小插曲，直接翻开下一篇对号入座就能解决：[常见问题手把手排查](troubleshooting.md)。
