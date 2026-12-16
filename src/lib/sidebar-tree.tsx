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

type SidebarTrack = 'user' | 'engineering';

interface SidebarGroupConfig {
  id: string;
  track: SidebarTrack;
  zh: string;
  en: string;
  icon: typeof BookOpen;
  slugs: readonly string[];
}

const HUMITE_INTRO_SLUG = 'index';

const HUMITE_SIDEBAR_GROUPS: readonly SidebarGroupConfig[] = [
  {
    id: 'setup',
    track: 'user',
    zh: '安装与入门',
    en: 'Setup & Basics',
    icon: Rocket,
    slugs: ['overview', 'getting-started', 'user-guide'],
  },
  {
    id: 'features',
    track: 'user',
    zh: '日常功能指南',
    en: 'Daily Features',
    icon: BookOpen,
    slugs: ['catalog-and-upload', 'reader-and-notes', 'discovery-and-ming-library', 'articles-and-vault'],
  },
  {
    id: 'admin',
    track: 'user',
    zh: '管理与日常维护',
    en: 'Admin & Ops',
    icon: Settings,
    slugs: ['administration', 'deployment', 'operations', 'troubleshooting'],
  },
  {
    id: 'architecture',
    track: 'engineering',
    zh: '架构与工程规范',
    en: 'Architecture & Specs',
    icon: Layers,
    slugs: ['architecture', 'data-and-routes', 'configuration', 'upgrading', 'development'],
  },
  {
    id: 'api-qa',
    track: 'engineering',
    zh: '接口、权限与验证',
    en: 'API, RBAC & QA',
    icon: ShieldCheck,
    slugs: ['api', 'api-endpoints', 'permissions', 'qa-checklist'],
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

  const introItem = bySlug.get(HUMITE_INTRO_SLUG);
  if (introItem) {
    usedSlugs.add(HUMITE_INTRO_SLUG);
    children.push({
      ...introItem,
      icon: renderIcon(BookMarked),
    });
  }

  for (const group of HUMITE_SIDEBAR_GROUPS) {
    const groupPages: PageTree.Node[] = [];
    for (const slug of group.slugs) {
      const item = bySlug.get(slug);
      if (!item) continue;
      usedSlugs.add(slug);
      groupPages.push(item);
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
