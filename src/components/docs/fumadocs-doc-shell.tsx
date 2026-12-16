'use client';

import { useEffect, useMemo, useRef, type CSSProperties, type ReactNode } from 'react';
import Link from 'next/link';
import { flattenTree } from 'fumadocs-core/page-tree';
import type * as PageTree from 'fumadocs-core/page-tree';
import { useSearchContext } from 'fumadocs-ui/contexts/search';
import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import { useSidebar } from 'fumadocs-ui/layouts/docs/slots/sidebar';
import type { LayoutTab } from 'fumadocs-ui/layouts/shared';
import { Header } from '@/components/header/header';
import { useDocsLocale, useDocsTheme } from '@/components/providers';

function normalizeTabUrl(url: string): string {
  return url.length > 1 && url.endsWith('/') ? url.slice(0, -1) : url;
}

function TabIcon({ children }: { children: ReactNode }) {
  return (
    <div className="size-full [&_svg]:size-full [&_img]:size-full [&_img]:rounded-sm [&_img]:object-cover max-md:p-1.5 max-md:rounded-md max-md:border max-md:bg-fd-secondary">
      {children}
    </div>
  );
}

function DocHeaderBridge() {
  const { open, setOpen } = useSidebar();
  const { light, cycleThemeMode } = useDocsTheme();
  const { setOpenSearch } = useSearchContext();
  const wasOpenRef = useRef(open);

  useEffect(() => {
    const prev = wasOpenRef.current;
    wasOpenRef.current = open;
    if (prev && !open) {
      const active = document.activeElement;
      if (!active || active === document.body || active.closest('#nd-sidebar-mobile')) {
        document.querySelector<HTMLButtonElement>('.mobile-menu')?.focus();
      }
    }
  }, [open]);

  return (
    <Header
      home={false}
      missing={false}
      light={light}
      onTheme={cycleThemeMode}
      onSearch={() => {
        setOpen(false);
        setOpenSearch(true);
      }}
      onMenu={() => setOpen(prev => !prev)}
      menuOpen={open}
    />
  );
}

function MobileSidebarTopLinks() {
  const { t, href, defaultDocsRoute } = useDocsLocale();
  const { setOpen } = useSidebar();
  const closeDrawer = () => setOpen(false);

  return (
    <nav className="mobile-drawer-nav" aria-label={t('移动主导航')}>
      <Link href={href('/')} onClick={closeDrawer}>
        {t('首页')}
      </Link>
      <Link href={defaultDocsRoute} onClick={closeDrawer}>
        {t('文档')}
      </Link>
      <Link href={href('/changelog/')} onClick={closeDrawer}>
        {t('更新日志')}
      </Link>
      <a href="https://www.elexvx.com/" target="_blank" rel="noreferrer" onClick={closeDrawer}>
        {t('Elexvx 官网')}
      </a>
    </nav>
  );
}

export function FumadocsDocsLayout({
  tree,
  sectionId = 'humite',
  children,
}: {
  tree: PageTree.Root;
  sectionId?: string;
  children: ReactNode;
}) {
  const { t, href, modules } = useDocsLocale();

  const tabs = useMemo<LayoutTab[]>(() => {
    const treeUrls = new Set(flattenTree(tree.children).map(item => normalizeTabUrl(item.url)));

    return modules.map(mod => {
      const modRootUrl = normalizeTabUrl(href(`/${mod.id}/`));
      const urls = mod.id === sectionId && treeUrls.size > 0 ? treeUrls : new Set([modRootUrl]);
      return {
        title: mod.name,
        description: mod.label,
        url: href(`/${mod.id}/`),
        icon: (
          <TabIcon>
            <img src={mod.icon} alt="" width={20} height={20} />
          </TabIcon>
        ),
        urls,
      };
    });
  }, [href, modules, sectionId, tree]);

  return (
    <div id="top" className="atlas-site reference-layout is-doc" data-doc-section={sectionId}>
      <a className="skip-link" href="#main-content">
        {t('跳到正文')}
      </a>
      <DocsLayout
        tree={tree}
        nav={{ enabled: true }}
        slots={{
          header: DocHeaderBridge,
          languageSelect: false,
        }}
        tabs={tabs}
        containerProps={{
          style: { '--fd-banner-height': '64px' } as CSSProperties,
        }}
        sidebar={{
          collapsible: true,
          prefetch: false,
          defaultOpenLevel: 0,
          banner: <MobileSidebarTopLinks />,
        }}
        themeSwitch={{ enabled: false }}
        searchToggle={{ enabled: false }}
      >
        {children}
      </DocsLayout>
    </div>
  );
}
