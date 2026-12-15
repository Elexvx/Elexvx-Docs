---
title: Clean Code 代码整洁度审计与持续演进（研发文档）
description: 基于《代码整洁之道》(Clean Code) 准则对 Humite v1.0.0 前后端工程开展的结构整洁度、全栈双语解耦、消除 N+1 查询、死代码清理与边界隔离审计记录。
---

本页属于**研发文档**，记录基于 Robert C. Martin《代码整洁之道》（*Clean Code*）核心准则对 Humite `v1.0.0`（涵盖 `9baa438` 及全栈双语/安全加固演进）执行的整洁度审查、坏味道消除与架构边界加固成果。

## 一、命名表达力、领域语言统一与全栈国际化解耦

1. **彻底消除历史双名混用坏味道**：全仓包路径、数据库触发器前缀（`humite_bump_catalog_revision`、`humite_claim_book_content`）、环境变量前缀（`HUMITE_*`）、内部受管目录（`.humite-*`，兼容只读识别历史 `.silvae-*`）与前端设计令牌全面统一至 `Humite` 命名体系。
2. **控制器职责单一且意图直白**：按垂直业务能力拆分为 **46 个聚焦的 REST 控制器**（例如将 AI 能力明确拆分为 `AiController` 配置管理、`AiAvailabilityController` 状态探知、`AiBookClassificationController` 分类推荐、`AiMetadataTermsController` 词条生成、`AiBookKnowledgeController` 知识点抽取与 `AiAssistanceController` 阅读写作辅助），杜绝上千行的上帝控制器（God Controller）。
3. **业务异常码与用户可见消息彻底解耦（Full-Stack i18n）**：消除散落在控制器与服务中的硬编码中文/英文提示字符串，统一通过 `LocalizedMessageException`、`HumiteMessages`、`SecurityProblemWriter` 与 `BookUploadErrorLocalizer` 将稳定的机器错误码（`code`）与按请求语种动态渲染的消息模板（`messages.properties` / `messages_en.properties`）分离，并由 `MessagesBundleParityTest` 自动化测试守护双语键值 1:1 零遗漏。

## 二、函数短小、消除重复与数据库查询整洁化

1. **批量聚合替代循环 N+1 查询**：针对书架列表、发现页书单卡片、全局八分区并行搜索与阅读概览看板，采用 jOOQ 单次批量关联与集合映射组装作者、分类、封面状态与阅读进度，彻底消除按单本书循环查库的延迟毛刺。
2. **阅读器热路径零冗余拷贝**：EPUB 与 PDF 正文读取链路直接基于底层文件通道与 HTTP `Range` 分片流式输出，避免将数百兆至 `2 GiB` 的大体积电子书完整读入 JVM 堆内存。
3. **清理僵尸代码与自动化格式门禁**：移除不再维护的 Google Books 适配器、死路由分支与临时生成脚本；后端集成 `maven-checkstyle-plugin`（Checkstyle `10.26`）在 `validate` 阶段强制阻断违规代码，前端通过 ESLint 零警告与 TypeScript 严格模式守住静态质量底线。

## 三、错误处理、并发安全与外部边界隔离（Boundaries & Concurrency）

1. **统一异常翻译边界（`ApiExceptionHandler`）**：业务服务层抛出语义明确的领域异常，由最外层统一翻译为符合 RFC 9457 的本地化 `ProblemDetail` 结构与稳定业务错误码，禁止向客户端泄漏原始 SQL 堆栈或服务器内部物理绝对路径。
2. **显式并发防线而非隐式假设**：
   - **数据库层**：关键单行策略表与元数据编辑全部强制校验 `revision` 乐观锁；内容去重通过 `humite_claim_book_content` 数据库原子声明防止并发上传竞态。
   - **文件系统层**：物理重命名、元数据写回与回收站移动全部收敛至 `FileOperation` 两阶段预览指纹锁 + `file_leases` 租约续期执行器，私有存储写入采用临时文件 `fsync` + 硬链接原子发布，失败时具备确定性的回滚路径。
   - **外部网络边界**：网页剪藏客户端内置严格的地址解析校验与超时熔断，AI 调用与 GitHub Release 检查均隔离在可配置超时与错误枚举封装之内，外部第三方抖动绝不拖垮核心阅读链路。

## 四、后续代码演进自检准入守则

每次提交新特性 Pull Request 前，研发人员应逐条对照以下 Clean Code 门禁自检：
- **单一职责（SRP）**：新增 Service 或 React 组件是否只因一种业务变化原因而修改？若单文件超过 400 行，优先拆分子组件或独立领域协作者。
- **不信任隐式上下文**：所有涉及用户数据的 jOOQ 查询是否显式携带了 `user_id` 隔离条件？所有配置更新是否校验了 `revision`？
- **双语与测试伴随交付**：新增鉴权分支、状态迁移、双语文案或传输协议变更，是否同步补齐了 `messages*.properties` / `apps/web/src/i18n/` 词条并在 `apps/server/src/test` 或 `apps/web/src/**/*.test.ts(x)` 中补充了可独立重复运行的自动化断言？
