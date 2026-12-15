import type { Locale } from './i18n';

/** Shared interface copy. Document prose lives in content/. */
export const messages = {
  '语言': 'Language',
  '首页': 'Home',
  '文档': 'Docs',
  '文档导航': 'Docs navigation',
  '自托管数字藏书阁': 'Self-hosted digital library',
  'API 参考': 'API reference',
  'Elexvx 项目文档首页': 'Elexvx documentation home',
  '主导航': 'Main navigation',
  '站点地图': 'Sitemap',
  'Elexvx 官网': 'Elexvx website',
  '官网': 'Website',
  '搜索文档': 'Search docs',
  '关闭目录': 'Close navigation',
  '打开目录': 'Open navigation',
  'Elexvx 开发者文档': 'Elexvx Developer Docs',
  '浏览文档': 'Browse docs',
  '项目文档': 'Project docs',
  '安装与首次使用（零基础指南）': 'Install & First-Time Setup',
  '文档目录': 'Documentation navigation',
  '选择项目并浏览当前项目的文档。': 'Browse the documentation sections.',
  '移动主导航': 'Mobile navigation',
  '复制全文': 'Copy page',
  '复制代码': 'Copy code',
  '已复制': 'Copied',
  '复制失败，请重试': 'Copy failed. Try again.',
  '前后文档': 'Previous and next pages',
  '上一篇': 'Previous Page',
  '下一篇': 'Next Page',
  '这篇指南如何？': 'How is this guide?',
  '有帮助': 'Good',
  '待改进': 'Bad',
  '留下你的反馈…': 'Leave your feedback...',
  '提交': 'Submit',
  '感谢你的反馈！': 'Thank you for your feedback!',
  '重新提交': 'Submit Again',
  '本页目录': 'On this page',
  '关闭搜索': 'Close search',
  '关闭': 'Close',
  '正在打开文档 · Elexvx 文档': 'Opening docs · Elexvx Docs',
  '页面未找到 · Elexvx 文档': 'Page not found · Elexvx Docs',
  ' · Elexvx 文档': ' · Elexvx Docs',
  'Elexvx 文档': 'Elexvx Docs',
  'Humite 自托管数字藏书阁的参考文档。':
    'Reference documentation for Humite self-hosted digital library.',
  '正在打开文档': 'Opening documentation',
  '跳到正文': 'Skip to content',
  '页面未找到': 'Page not found',
  '链接可能已更新。回到项目索引，或搜索你需要的内容。':
    'This link may have changed. Return to documentation or search for what you need.',
  '文档概览': 'Overview',
  'Elexvx 文档首页': 'Elexvx documentation home',
  '页脚导航': 'Footer navigation',
  '网站备案信息': 'Website registrations',
  '深色模式': 'Dark mode',
  '浅色模式': 'Light mode',
  '选择主题': 'Choose a theme',
  '自动（深色）': 'Auto (Dark)',
  '自动（浅色）': 'Auto (Light)',
  '自动深色模式': 'Automatic dark mode',
  '自动浅色模式': 'Automatic light mode',
  '手动深色模式': 'Manual dark mode',
  '手动浅色模式': 'Manual light mode',
  '主题随本地日出日落自动切换，点击可切换为手动模式。':
    'Theme follows local sunrise and sunset. Click to switch manually.',
  '当前为手动深色模式，点击可切换或恢复日夜自动切换。':
    'Manual dark mode. Click to switch or return to automatic day/night mode.',
  '当前为手动浅色模式，点击可切换或恢复日夜自动切换。':
    'Manual light mode. Click to switch or return to automatic day/night mode.',
  '逗一逗小伙伴': 'Say hello to your companion',
  '嗨，今天想造点什么？': 'Hi! What shall we build today?',
  '代码可以等，先打个招呼～': 'The code can wait. Say hello first!',
  '我负责卖萌，你负责创造。': 'I bring the charm. You bring the ideas.',
  '好耶！快乐编译通过！': 'Yay! Happiness compiled successfully!',
  '收到投喂：快乐 +1！': 'Happiness received: +1!',
  '悄悄说：你刚刚超酷的。': 'Between us: that was pretty cool.',
  '给你一个眼神，自己体会～': 'A little wink, just for you.',
  '哇！灵感突然蹦出来了！': 'Whoa! A fresh idea just popped up!',
  '是谁按下了我的惊喜开关？': 'Who pressed my surprise button?',
  '今天也要喜欢自己的作品。': 'Give your creations some love today.',
  '这颗小心心，送给认真创造的你。': 'A little heart for all your hard work.',
  '再戳一下，我可要卖萌了。': 'One more poke and I may get adorable.',
  '我没偷懒，我在后台可爱。': 'Not idle. Running cute.exe in the background.',
  '正在缓存一个小小的梦…': 'Caching a tiny dream…',
  '休息一下，灵感马上上线。': 'Take a breather. Inspiration is loading.',
} as const;

type MessageKey = keyof typeof messages;

const messageLookup: Readonly<Record<string, string>> = messages;

export function translate(text: MessageKey | string, locale: Locale): string {
  if (locale !== 'en') return text;
  if (messageLookup[text]) return messageLookup[text];
  const trimmed = text.trim();
  return messageLookup[trimmed] ? text.replace(trimmed, messageLookup[trimmed]) : text;
}
