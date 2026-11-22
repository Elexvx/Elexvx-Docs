import { defineConfig } from '@rspress/core';
import { transformerCompatibleMetaHighlight } from '@rspress/core/shiki-transformers';
import { siteOrigin } from './site.config.mjs';

export default defineConfig({
  root: 'docs',
  outDir: 'dist',
  title: 'Elexvx 文档',
  description: 'Humite（书林）自托管数字藏书阁的使用、核心功能、系统治理、架构规范、API 与部署文档。',
  lang: 'zh',
  locales: [
    { lang: 'zh', label: '简体中文', title: 'Elexvx 文档', description: 'Humite（书林）自托管数字藏书阁完整参考文档。' },
    { lang: 'en', label: 'English', title: 'Elexvx Docs', description: 'Complete documentation for Humite — self-hosted digital library.' },
  ],
  siteOrigin,
  icon: '/favicon.png',
  ssg: true,
  mediumZoom: false,
  markdown: {
    shiki: { transformers: [transformerCompatibleMetaHighlight()] },
    link: { checkDeadLinks: true },
  },
  themeConfig: {
    // The custom theme builds navigation from its locale catalog.
    nav: [],
    sidebar: {},
    darkMode: false,
    enableScrollToTop: false,
  },
  route: {
    cleanUrls: true,
    localeRedirect: 'never',
  },
  builderConfig: {
    server: { strictPort: true },
    tools: {
      rspack: {
        watchOptions: {
          ignored: /[\\/](?:\.git|node_modules|dist|replica|design)[\\/]/,
        },
      },
    },
  },
  head: [
    "<script>try{const light=localStorage.getItem('elexvx-docs-theme')==='light';document.documentElement.dataset.theme=light?'light':'dark';document.documentElement.classList.toggle('rp-dark',!light)}catch{document.documentElement.classList.add('rp-dark')}</script>",
    ['meta', { name: 'theme-color', content: '#000000' }],
    ['meta', { name: 'color-scheme', content: 'dark light' }],
  ],
});
