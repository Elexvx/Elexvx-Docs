---
title: 截图与技术图表资产清单（研发文档）
description: Humite 文档中心全量 11 张真实产品运行界面截图、10 张 UML 研发技术架构图及真实浏览器自动截屏脚本说明。
---

本页登记文档站当前使用的全部 **11 张真实产品运行界面截图**（位于 `/humite-assets/screenshots/`，零合成/零绘制示意图）与 **10 张研发技术 SVG 矢量图表**（位于 `/humite-assets/diagrams/`）。

## 一、全站真实界面实拍截图（11 张）

所有截图均直接截取自真实运行的 Humite 前端界面：

| 静态资源文件名 | 展示场景说明 | 主要引用章节 |
| --- | --- | --- |
| `humite-library-desktop.png` | 桌面端藏书楼纸感主题书架、顶部导航栏与多维筛选 | 文档中心首页、认识书林、登录与导航、传书与整理书架 |
| `humite-library-mobile.png` | 移动端响应式藏书楼书架与底部导航视图 | 从零安装、登录与界面导航 |
| `humite-reader.png` | 双引擎 Web 阅读器沉浸排版实景 | 认识书林、在线看书与划线笔记 |
| `humite-knowledge-graph.png` | 跨书籍概念关联知识图谱全景网络 | 认识书林、书单与观文藏阁 |
| `humite-articles.png` | 网页文章离线剪藏卡片库 | 认识书林、收藏网页文章与加密书库 |
| `ming-library-gate.png` | 三维「观文藏阁」正门牌楼与界面控制实景 | 书单、知识图谱与 3D 观文藏阁 |
| `ming-library-courtyard.png` | 观文藏阁前庭五座汉白玉金水桥与山水园林 | 书单、知识图谱与 3D 观文藏阁 |
| `ming-library-hall.png` | 观文藏阁一层大殿与明式楠木书柜阵列 | 认识书林、书单与 3D 观文藏阁 |
| `ming-library-upper.png` | 观文藏阁二层藏书阁楼木构回廊 | 书单、知识图谱与 3D 观文藏阁 |
| `ming-library-shelf.png` | 走近明式书格抽出真实馆藏书籍交互卡 | 书单、知识图谱与 3D 观文藏阁 |
| `ming-library-reading-card.png` | 院中「观文拾签亭」抽取馆藏佳句竖版日签卡 | 书单、知识图谱与 3D 观文藏阁 |

## 二、真实浏览器批量补充截屏脚本（`scripts/capture-real-screenshots.mjs`）

文档仓库根目录内置了基于本机真实 Google Chrome 的自动化截屏脚本 `scripts/capture-real-screenshots.mjs`。在宿主机终端运行后，可自动启动最新编译的 Humite 前端（或通过 `--url` 连接本地运行中的真实后端）并依次截取初始化、登录、上传弹窗、元数据校对、AI 编辑、阅读器抽屉、笔记导出、随笔、书单、合集、剪藏弹窗、加密书库及后台 15 个设置面板等 26 个细分交互界面的真实 Retina 截图（保存为 `real-*.png`）。

## 三、研发文档 UML 架构、类图与时序图（10 张）

| 矢量图表文件名 | 图表类型（UML 2.5） | 引用章节 |
| --- | --- | --- |
| `deployment-topology.svg` | 系统组件与 Docker 三容器部署拓扑图 | 系统架构、UML 类图与核心时序图 |
| `use-cases.svg` | 四级角色继承与八大业务子系统总体用例图 | 系统架构、UML 类图与核心时序图 |
| `domain-model.svg` | 核心领域模型类图与 71 表物理实体关系全景图 | 系统架构、UML 类图与核心时序图 |
| `security-chain.svg` | Spring Security 六阶段安全过滤链、CSRF 与三级鉴权架构图 | 系统架构、UML 类图与核心时序图 |
| `upload-sequence.svg` | 书籍流式上传、SHA-256 预检、异步解析与入库时序图 | 系统架构、UML 类图与核心时序图 |
| `file-ops-sequence.svg` | 受控文件事务（5m 预览指纹锁、30s 租约与回收站）时序图 | 系统架构、UML 类图与核心时序图 |
| `vault-sequence.svg` | 加密书库 TOTP 验证、信封解封与 1 MiB 分块加解密时序图 | 系统架构、UML 类图与核心时序图 |
| `reader-swimlane.svg` | 双引擎阅读器分流与账号隔离批注泳道活动图 | 系统架构、UML 类图与核心时序图 |
| `state-machines.svg` | 上传草稿、受控文件/回收站与 2FA 会话三大状态机图 | 系统架构、UML 类图与核心时序图 |
| `api-panorama.svg` | 47 个控制器（204 条业务接口 + 43 条 SPA 路由）全景架构图 | HTTP API 协议规范、HTTP 接口全量清单 |

## 四、开源字体与三维场景素材署名

Humite 仓库内嵌的思源宋体 / 思源黑体子集及「观文藏阁」三维场景第三方组件均遵循各自开源许可协议，完整原始署名文件位于源码仓库：
- `apps/web/public/fonts/FONT_SOURCES.md`
- `apps/server/src/main/resources/fonts/README.md`
- `apps/web/public/assets/ming-library/licenses/html2canvas-MIT.txt`
