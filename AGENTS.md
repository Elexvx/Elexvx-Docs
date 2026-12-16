# 文档站设计约束

- **布局与品牌**：沿用现有的紧凑文档布局（顶栏、二级导航、左侧章节、正文、右侧目录），不重新设计宣传首页、搜索入口或产品工作台来替换这套文档体验。品牌体现在官方标识、思源黑体、黑白主题和真实中文内容中；以现有真实项目内容和路由为准，不将外部功能或 API 文案改名归为 Elexvx。
- **单一预览服务**：统一从根目录运行 `pnpm dev` / `pnpm preview`，使用唯一预览地址 `http://127.0.0.1:4173/`，不要另开 `4175` 端口或额外预览服务。
- **页面结构**：根地址 `/`（及 `/en/`）为首页，保留当前版式、右侧可交互角色与项目卡片背景（不含重点推荐卡与底部四列资源入口）；文档入口位于 `/docs`（及 `/en/docs`），文档内容页保持现有完整文档布局。
- **首页标题动效**：采用逐字母独立触发的等宽代码符号解码效果（两段淡入淡出交叠、`280ms` 内还原），保持原字宽、默认静止、无外部光点或拖尾，并在减少动态效果与触屏设备上保持可读静态文字。其中 `Elexvx` 常态使用绿色强调与 `600` 字重，`Build with` 使用浅灰与 `450` 字重，解码后恢复各自常态颜色。
- **首页右侧角色**：使用原创薄荷色小团子（不对称圆润轮廓、叶状触角、眼睛与小手，无字母、网格或图形注释），包含身体光泽与轮廓边缘、身体弹性跟随、独立视线、小手与触角悬停反馈，以及偶尔眨眼；点击触发 `650ms` 压缩/跳跃/落地与挥手，笑脸 `950ms` 后恢复；快速重复点击从当前姿态续接，减少动态设置下保留表情反馈。

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
