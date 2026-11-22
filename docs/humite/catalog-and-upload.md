---
title: 藏书楼、流式上传与智能编目
description: 全面详解 Humite 藏书楼浏览筛选、书籍详情、楼中一览统计看板、流式批量上传预检、在线书源与 AI 智能编目及写回原文件机制。
---

# 藏书楼、流式上传与智能编目

藏书楼是 Humite 的公共核心资产中心，覆盖从电子书批量导入、重复预检、自动提取元数据、外部书源与 AI 智能校对，到多维分类检索、公开陈列控制与元数据写回原文件的全生命周期管理。

## 藏书楼浏览与高级筛选（`/library`）

进入 `/library` 后，页面根据当前访问者身份与筛选参数呈现馆藏书架网格：

- **馆藏范围切换**：
  - **全部藏书**：登录且具备 `library.view` 权限的成员默认查看全馆已入库电子书（含仅限内部登录阅读的馆藏），同时向有上传权限的管理员展示尚未确认入库的「待完善资料」上传草稿卡片（支持在卡片上直接继续校对或删除草稿）。
  - **公开藏书（`/library?scope=public`）**：预览匿名访客可见的公开陈列目录。未登录访客访问 `/library` 时固定处于此公开视图。
- **关键词与高级多维筛选（`CatalogAdvancedFilters`）**：
  - **即时关键词过滤**：支持按书名、副标题、作者、译者、出版社或 ISBN 快速检索。
  - **格式筛选**：按 `EPUB` 或 `PDF` 格式过滤。
  - **Thema 1.6 国际标准学科分类**：内置完整的 Thema 1.6 中英学科分类树（涵盖文学、历史与考古、科学技术、艺术、哲学与宗教、社会科学、生活等层级代码），支持按一级大类或细分学科码精准筛选。
  - **自建分类（Categories）**：按管理员创建的自定义馆藏分类筛选（有 `library.organize` 权限的管理员可在页面直接新建、重命名、排序或删除分类；历史 `/categories` 链接会自动携带参数重定向至 `/library?advanced=1`）。
  - **一键重置**：点击高级筛选栏的「重置」即可清空全部过滤条件恢复完整列表。

## 书籍详情页（`/library/books/:bookId`）

点击任一藏书封面进入书籍详情页，集中呈现该书的完整档案与操作入口：

1. **核心书目档案**：高分辨率书封、题名与副标题、作者与译者、出版社、出版年月、ISBN、语言、所属书系与卷次、Thema 学科标签、自建分类标签、内容简介与书目来源追溯（`bibliography-source`）。
2. **阅读与获取操作**：
   - **开始阅读**：进入 `/reader/:bookId` 双引擎阅读器（自动恢复上次阅读进度）。
   - **下载原书**：具备 `library.download` 权限的登录用户可直接下载原始 EPUB / PDF 文件（支持 HTTP Range 断点续传）。
   - **加入书目**：具有 `booklists.edit` 权限的用户可一键将该书收入自己的一个或多个主题书单。
3. **管理员馆藏治理操作**（按细粒度权限显隐）：
   - **公开展示开关**（`library.edit`）：一键将该书加入或移出公开陈列目录（`display_catalog_entries`），决定匿名访客与公开三维书楼是否展示该书。
   - **编辑书目与封面**（`library.edit`）：进入 `/library/books/:bookId/edit` 完整编目工作台。
   - **文件重命名 / 写回 / 历史版本**（`library.files`）：预览并执行规范化文件名重命名、将编目元数据写回原电子书物理文件，或从 `.humite-versions` 恢复旧版文件。
   - **移入回收站**（`library.trash`）：经受控文件预览确认后将书籍软删除至 `.humite-trash`（默认保留 30 天）。
4. **书评与读书随笔面板**：页面底部集成 `BookReviewsPanel`，登录用户可撰写针对本书的结构化书评或长篇读书随笔，按可见性策略在馆内交流或仅自己留存。

## 楼中一览看板（`/library/overview`）

从顶部导航 **「藏书楼 → 楼中一览」** 进入个人与馆藏综合概览看板（需登录且具备 `library.overview` 权限）：

- **最近正在阅读（`RecentReadingPanel`）**：展示当前账号最近打开过的书籍封面、阅读进度百分比与最后阅读时间，点击即可无缝续读。
- **每周阅读时长统计（`ReadingStatsPanel`）**：按日汇总展示最近 7 天的活跃阅读分钟数与累计阅读时长分布。
- **近期批注摘录（`RecentAnnotationsPanel`）**：流式展示自己最新添加的划线金句与段落思考，支持一键跳回原书对应章节或页码。

## 流式批量上传与重复预检队列

具备 `library.upload` 权限的管理员在 `/library` 点击 **「上传书籍」** 打开批量上传对话框（`BookUploadDialog`）。上传并非粗暴地直接覆盖书库，而是遵循严密的四阶段异步暂存流水线：

![Humite 书籍流式上传、重复预检、异步解析与校对入库时序图](/humite-assets/diagrams/upload-sequence.svg)

### 阶段 1：批次校验与 SHA-256 重复预检

- **容量与批次约束**：默认单次最多选择 **20 个文件**（`HUMITE_UPLOAD_MAX_BATCH_FILES=20`），单个 EPUB 或 PDF 上限 **2 GiB**（`HUMITE_UPLOAD_MAX_FILE_SIZE=2147483648`），均可通过 `.env` 按 NAS 容量调整。
- **前置去重预检（`POST /api/v1/book-uploads/precheck`）**：浏览器先计算待传文件的基础信息与 `SHA-256` 哈希提交预检；后端同时比对正式馆藏 `book_files` 与未过期的在途 `book_uploads`，若发现相同内容指纹的书籍已入库或正在待校对队列中，立即明确提示重复，避免重复占用磁盘与网络带宽。

### 阶段 2：流式二进制传输与客户端契约核验

- 通过 `POST /api/v1/book-uploads` 创建上传会话后，前端通过统一的 `binary-upload.ts` 传输层调用 `PUT /api/v1/book-uploads/{id}/content` 流式推送文件字节（实时展示上传进度百分比，支持中途取消）。
- 服务端以流式 I/O 写入暂存区（`/tmp/humite` 与 `.humite-staging`），全程不将整本百兆 PDF 一次性读入 JVM 堆内存；前端严格核验响应会话 ID 与合法状态枚举，损坏响应或网络中断均保留精确 `status`、`code` 与 `traceId` 诊断信息。

### 阶段 3：Worker 异步解析与自动封面生成

- 字节接收完成后，后台 `worker` 容器自动读取文件魔数校验格式合法性，提取以下原始信息并写入草稿：
  - **EPUB**：解析 `OPF` 包文档中的 `dc:title`、`dc:creator`、`dc:language`、`dc:publisher`、`dc:identifier (ISBN)`、`dc:description`、章节目录（TOC）及内嵌封面图。
  - **PDF**：通过 PDFBox 提取文档属性字典（Title / Author / Subject / Keywords）、大纲书签树、总页数及首页渲染缩略图。
  - **无封面自动排版**：若原文件未内嵌有效封面，系统自动使用内置开源字体 `Humite Cover Sans` 按书名与作者生成端庄的默认排版封面。
- 解析成功后上传单状态转为 `READY`（未确认入库的暂存草稿默认保留 **24 小时** `HUMITE_UPLOAD_RETENTION=24h`，超时由 `RetentionWorker` 自动清理释放空间）。

### 阶段 4：人工校对与连续确认入库

- 点击上传完成提示或藏书楼中的「待完善资料」卡片进入 `/library/uploads/:uploadId` 校对页。
- 批量上传多本书时，确认当前书籍入库（`POST /api/v1/book-uploads/{id}/commit`）后，界面会**自动无缝切换至队列中的下一本待校对书籍**，大幅提升整批藏书入库效率。

## 智能书目编目、外部书源与 AI 辅助

无论是上传入库前的校对页（`/library/uploads/:uploadId`），还是已入库书籍的编辑页（`/library/books/:bookId/edit`），均共用同一套完整的 `MetadataEditorForm` 编目工作台：

### 1. 结构化书目字段与全局词条库

| 字段分组 | 包含字段 | 校验与规范化规则 |
| --- | --- | --- |
| **核心题名与责任者** | 书名（必填）、副标题、作者（支持多人有序排列）、译者 | 作者与译者纳入全局词条库（`metadata_terms`），输入时支持自动联想复用已有规范译名，避免同名异写。 |
| **出版与标识信息** | 出版社、出版年月（`YYYY-MM` / `YYYY`）、ISBN-10 / ISBN-13、语言（BCP-47 / ISO 标准码） | 语言代码经过服务端 `MetadataLanguageValidation` 严格标准化校验；ISBN 自动去除连字符比对。 |
| **丛书与学科分类** | 系列名称（Series）与系列卷次、Thema 1.6 标准学科码（可多选）、自建分类、自定义标签 | 支持同时赋予标准国际学科码（用于三维书楼分区映射与专业检索）和家庭自定义分类。 |
| **导读与展示控制** | 内容简介、是否对外公开展示（Public Display） | 编辑保存均携带乐观锁版本号 `revision`，防止多管理员同时编辑互相静默覆盖。 |
| **书封管理** | 原书提取封面 / 在线书源封面 / 本地裁剪上传封面 | 支持上传最大 **20 MiB** 的自定义图片并通过交互式裁剪器（`CoverCropDialog`）锁定标准书封比例，亦可随时一键恢复原书内嵌封面。 |

### 2. 三大公开书源在线匹配补全

点击编目页的 **「在线书目匹配」**（`POST /match` 与 `/enrich`），系统按后台配置的提供方优先级检索以下公开书目数据库：

- **Open Library**（默认开启，无需密钥）：提供海量外文与公版图书元数据及高分辨率书封。
- **Google Books API**（配置 `HUMITE_METADATA_GOOGLE_API_KEY` 后启用）：覆盖广泛的现代出版物 ISBN、简介与出版信息。
- **Wikidata**：补充经典著作实体、多语种著者关联与出版背景信息。

检索返回的候选条目以对比卡片呈现，管理员可**按字段择优采用**或切换候选封面，绝不会未经确认直接覆盖已手工修整的字段。

### 3. AI 智能编目与学科分类建议

当管理员在 `/settings#services/ai` 启用了任一 AI 模型平台（支持 OpenAI、DeepSeek、智谱 GLM、通义千问、SiliconFlow、Anthropic Claude、Google Gemini 或本地 Ollama）后，编目工作台额外提供三项受控 AI 辅助能力：

1. **AI 书目推断匹配（`POST /api/v1/book-uploads/{id}/ai-match`）**：针对文件名混乱、内部 OPF 元数据缺失的扫描版或自制电子书，由 `BookTextSampler` 安全采样前序版权页/目录文本，交由模型推断结构化书名、作者与出版信息候选。
2. **AI Thema 1.6 学科分类推荐（`POST /api/v1/ai/book-classification`）**：结合书目摘要与正文采样分析书籍主题，返回推荐的 Thema 学科代码及**原文采样证据片段（`BookClassificationEvidence`）**，供编目员核对勾选。
3. **AI 词条规范建议（`POST /api/v1/ai/metadata-terms`）**：辅助生成规范化的标签、书系或术语建议。

::: info
所有 AI 调用均在服务端执行（API Key 经 `HUMITE_AI_SETTINGS_ENCRYPTION_KEY` 加密存储，永不下发前端），且需管理员显式确认授权同意（`consent: true`）。生成结果仅作为表单草稿建议，保存入库前均由人工最终把关。
:::

## 「保存书目」与「写回原文件」的本质区别

许多藏书维护者容易混淆“修改网站书目”与“修改底层电子书文件”，Humite 将二者严格拆分为两个独立动作：

| 对比维度 | 常规「保存书目修改」 | 受控「写回原文件 / 规范重命名」 |
| --- | --- | --- |
| **对应接口与权限** | `PATCH /api/v1/books/{id}/metadata`（需 `library.edit`） | `POST /api/v1/file-operations/preview` → `POST /file-operations`（需 `library.files`） |
| **是否改动 NAS 原书文件** | **完全不改动**底层 EPUB / PDF 字节与文件名，毫秒级完成。 | **修改物理文件**：通过 `EpubMetadataWriter`（更新 OPF 元数据）或 `PdfMetadataWriter`（更新 PDF Info 字典）重写文件，或按「作者/书名」规范重命名路径。 |
| **安全保护机制** | 数据库 `revision` 乐观并发锁校验。 | 强制先生成 5 分钟预览令牌与 `SHA-256` 指纹锁 → 申请 `file_leases` 30 秒互斥租约 → 将修改前原件自动备份至 `.humite-versions`（保留 30 天） → 临时文件校验无误后原子替换并重算新指纹。 |
| **适用场景** | 日常修正错别字、补充简介、调整分类标签与公开状态（95% 场景推荐仅保存数据库）。 | 需要下载导出的电子书文件本身也内嵌整理后的干净书名、作者与 ISBN 元数据时按需执行。 |
