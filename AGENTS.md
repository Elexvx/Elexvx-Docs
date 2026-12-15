# 文档站设计约束

用户已明确否定 design/brand-directions/ 中的三张独立设计方向。后续以 replica/ 内复刻的 OpenAI Developers 文档界面为布局参照，让 Elexvx 品牌融入既有文档结构；不要重新设计宣传首页、搜索入口或产品工作台来替换这套文档体验。

保留文档顶栏、二级导航、左侧章节、正文、右侧目录的关系与紧凑尺度。品牌体现在现有官方标识、思源黑体、黑白主题和真实中文内容中。真实文档站在根目录，replica/ 保留为原站对照。以现有真实内容和路由为准，不把 OpenAI 的功能或 API 文案改名归为 Elexvx。

用户要求只保留一个预览。统一从根目录运行 `pnpm dev`，使用 `http://127.0.0.1:4173/`，不要同时启动 replica/ 的独立服务或另开 4175 端口。原版参考文件和桌面归档应保留。

用户最新澄清：首页指原版带标题描边动画、可交互角色的独立页面。根地址 `/` 保留这套首页布局与原生动画，融入 Elexvx 品牌和真实项目入口；现有文档总览放在 `/docs`。此前“不要重新设计宣传首页”指不要用自创设计替换参考，不应解释为删去原版动画首页。文档内容页继续保持现有完整文档布局。

用户随后选择以 Elexvx 字标的点和速度线为灵感的“信号穿行”标题动效，替换原站的字形描边效果。用户进一步澄清：主要效果必须由鼠标移入触发，不能主要依赖入场播放。标题默认静止；移入后信号经过字母时点亮、在最后的 x 交汇，移出复位，可以反复触发。整体版式继续保持，右侧角色和项目卡片背景保留。首页两张重点推荐卡与底部四列资源入口已按标注移除。

最新细化：标题的每个字母必须各自响应鼠标移入，光点、短线与扫光只作用于当前字母；连续扫过时各字母独立反馈，不把整句当成一个悬停区域。默认静止，移出柔和复位，减少动态效果和触屏保持可读静态文字。

用户否定了外部光点与短线的视觉效果。当前已撤掉这版装饰，标题收敛为每个字母内部的轻微黑白扫光：15个字母各自触发、互不影响，280ms扫光、125ms移出复位，字体不移动；视觉满意度尚未获得用户确认。

用户最新要求“需要有些代码感”。逐字母悬停现细化为短暂的等宽代码符号解码：0/1、括号、斜线等按三个70ms步骤变化，280ms内还原。保持原字宽、默认静止和独立触发，窄字母按宽度约束符号字号，不重新添加外部光点或拖尾。

用户要求 Elexvx 单独着重显示。标题中 Elexvx 常态使用原有绿色强调与600字重，Build with 使用浅灰与450字重形成层级；逐字母解码后恢复各自常态颜色。

用户最新要求右侧动画重新设计为 Elexvx 自有图形，标题效果更精致。当前实现为点和斜切横线组成的 E 图形，悬停展开、点击锁定展开状态；替换原生圆脸角色。标题改为两段淡入淡出的代码符号交叠，保留逐字母触发、绿色品牌强调及280ms还原。此版等待用户视觉反馈。

用户随后明确否定字母图形，要求类似厂商智能助手的“小东西”。已用原创薄荷色小团子替换 E 图形：不对称圆润轮廓、叶状触角、眼睛与小手，悬停注视/轻倾，点击笑眼与挥手，偶尔眨眼。没有字母、网格或图形注释。此版尚未获得用户满意确认。

用户认可小团子方向，要求更精致、更灵动的悬停和点击反馈。已细化身体光泽与轮廓边缘，加入身体弹性跟随、独立视线、小手与触角悬停反馈；点击650ms压缩/跳跃/落地与挥手，笑脸950ms后恢复。快速重复点击从当前姿态续接，减少动态设置下保留表情反馈。

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
