import type * as PageTree from 'fumadocs-core/page-tree';
import {
  BookMarked,
  BookOpen,
  Layers,
  Rocket,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import { createElement, type ReactNode } from 'react';
import type { Locale } from './i18n';

export type SidebarTrack = 'user' | 'engineering';

interface PageLabelConfig {
  slug: string;
  zh: string;
  en: string;
}

interface SidebarGroupConfig {
  id: string;
  track: SidebarTrack;
  zh: string;
  en: string;
  icon: typeof BookOpen;
  pages: PageLabelConfig[];
}

const HUMITE_INTRO_CONFIG = {
  slug: 'index',
  zh: 'Humite 文档中心',
  en: 'Introduction',
  icon: BookMarked,
};

export const HUMITE_SIDEBAR_GROUPS: readonly SidebarGroupConfig[] = [
  {
    id: 'setup',
    track: 'user',
    zh: '安装与入门',
    en: 'Setup & Basics',
    icon: Rocket,
    pages: [
      { slug: 'overview', zh: '功能全景与家庭分工', en: 'Capabilities & Roles' },
      { slug: 'getting-started', zh: '从零安装与首次使用', en: 'Zero-to-One Install' },
      { slug: 'user-guide', zh: '登录、导航与全局搜索', en: 'Sign-In & Navigation' },
    ],
  },
  {
    id: 'features',
    track: 'user',
    zh: '日常功能指南',
    en: 'Daily Features',
    icon: BookOpen,
    pages: [
      { slug: 'catalog-and-upload', zh: '传书、元数据与书架', en: 'Upload & Shelf' },
      { slug: 'reader-and-notes', zh: '阅读器、划线与随笔', en: 'Reader & Highlights' },
      { slug: 'discovery-and-ming-library', zh: '书单、图谱与观文藏阁', en: 'Booklists & 3D Library' },
      { slug: 'articles-and-vault', zh: '网页剪藏与加密书库', en: 'Articles & Vault' },
    ],
  },
  {
    id: 'admin',
    track: 'user',
    zh: '管理与日常维护',
    en: 'Admin & Ops',
    icon: Settings,
    pages: [
      { slug: 'administration', zh: '后台管理设置全图解', en: 'Admin Settings' },
      { slug: 'deployment', zh: 'NAS 与云服务器部署', en: 'NAS & Cloud Deploy' },
      { slug: 'operations', zh: '备份、迁移与版本升级', en: 'Backups & Upgrades' },
      { slug: 'troubleshooting', zh: '常见问题手把手排查', en: 'Troubleshooting' },
    ],
  },
  {
    id: 'architecture',
    track: 'engineering',
    zh: '架构与工程规范',
    en: 'Architecture & Specs',
    icon: Layers,
    pages: [
      { slug: 'architecture', zh: '系统架构与 UML 图', en: 'Architecture & UML' },
      { slug: 'data-and-routes', zh: '数据库与前端路由', en: 'Database & Routes' },
      { slug: 'configuration', zh: '环境变量与运行参数', en: 'Configuration' },
      { slug: 'upgrading', zh: '升级引擎与历史兼容', en: 'Upgrade Engine' },
      { slug: 'development', zh: '源码开发与自动测试', en: 'Local Development' },
    ],
  },
  {
    id: 'api-qa',
    track: 'engineering',
    zh: '接口、权限与验证',
    en: 'API, RBAC & QA',
    icon: ShieldCheck,
    pages: [
      { slug: 'api', zh: 'HTTP API 协议规范', en: 'API Protocol' },
      { slug: 'api-endpoints', zh: 'HTTP 接口全量清单', en: 'Endpoints Inventory' },
      { slug: 'permissions', zh: 'RBAC 角色权限矩阵', en: 'RBAC Permissions' },
      { slug: 'qa-checklist', zh: 'QA 功能验收清单', en: 'QA Checklist' },
      { slug: 'release-verification', zh: '发布基线与验证记录', en: 'Release Verification' },
      { slug: 'clean-code-audit', zh: 'Clean Code 审计', en: 'Clean Code Audit' },
      { slug: 'screenshot-credits', zh: '截图与图表资产清单', en: 'Asset Credits' },
    ],
  },
];

function extractHumiteSlug(url: string): string {
  const clean = url.replace(/^\/en(?=\/|$)/, '').replace(/\/+$/, '');
  if (clean === '/humite' || clean === '') return 'index';
  return clean.replace(/^\/humite\//, '');
}

function detectTreeLocale(nodes: PageTree.Node[]): Locale {
  for (const node of nodes) {
    if (node.type === 'page' && node.url.startsWith('/en/')) return 'en';
    if (node.type === 'folder') {
      if (node.index?.url.startsWith('/en/')) return 'en';
      if (detectTreeLocale(node.children) === 'en') return 'en';
    }
  }
  return 'zh';
}

function collectPageItems(nodes: PageTree.Node[], out = new Map<string, PageTree.Item>()) {
  for (const node of nodes) {
    if (node.type === 'page') {
      out.set(extractHumiteSlug(node.url), node);
    } else if (node.type === 'folder') {
      if (node.index) {
        out.set(extractHumiteSlug(node.index.url), node.index);
      }
      collectPageItems(node.children, out);
    }
  }
  return out;
}

function renderIcon(IconComponent: typeof BookOpen): ReactNode {
  return createElement(IconComponent, { 'aria-hidden': true });
}

export function transformHumitePageTree(root: PageTree.Root): PageTree.Root {
  const locale = detectTreeLocale(root.children);
  const bySlug = collectPageItems(root.children);
  const usedSlugs = new Set<string>();
  const children: PageTree.Node[] = [];

  const introItem = bySlug.get(HUMITE_INTRO_CONFIG.slug);
  if (introItem) {
    usedSlugs.add(HUMITE_INTRO_CONFIG.slug);
    children.push({
      ...introItem,
      name: locale === 'en' ? HUMITE_INTRO_CONFIG.en : HUMITE_INTRO_CONFIG.zh,
      icon: renderIcon(HUMITE_INTRO_CONFIG.icon),
    });
  }

  for (const group of HUMITE_SIDEBAR_GROUPS) {
    const groupPages: PageTree.Node[] = [];
    for (const pageConfig of group.pages) {
      const item = bySlug.get(pageConfig.slug);
      if (!item) continue;
      usedSlugs.add(pageConfig.slug);
      groupPages.push({
        ...item,
        name: locale === 'en' ? pageConfig.en : pageConfig.zh,
      });
    }

    if (groupPages.length > 0) {
      children.push({
        type: 'folder',
        $id: `${locale}-${group.id}`,
        name: locale === 'en' ? group.en : group.zh,
        icon: renderIcon(group.icon),
        collapsible: true,
        children: groupPages,
      });
    }
  }

  // Preserve any unlisted pages if added in future without dropping them.
  for (const [slug, item] of bySlug) {
    if (!usedSlugs.has(slug)) {
      children.push(item);
    }
  }

  return {
    ...root,
    children,
  };
}
