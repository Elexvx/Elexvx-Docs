'use client';

import { useMemo, type ComponentProps } from 'react';
import { usePathname } from 'fumadocs-core/framework';
import Link from 'fumadocs-core/link';
import type * as PageTree from 'fumadocs-core/page-tree';
import { useFooterItems } from 'fumadocs-ui/utils/use-footer-items';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useDocsLocale } from '@/components/providers';
import { cn } from '@/lib/utils';

type FooterNavItem = Pick<PageTree.Item, 'name' | 'description' | 'url'>;

export interface DocPageFooterProps extends ComponentProps<'nav'> {
  items?: {
    previous?: FooterNavItem;
    next?: FooterNavItem;
  };
}

function normalizeRoutePath(value: string): string {
  return value.length > 1 && value.endsWith('/') ? value.slice(0, -1) : value;
}

function FooterItem({ item, next }: { item: FooterNavItem; next: boolean }) {
  const { t } = useDocsLocale();
  const Icon = next ? ArrowRight : ArrowLeft;

  return (
    <Link
      href={item.url}
      className={cn(
        'group flex flex-col gap-1 rounded-lg border p-4 text-sm transition-colors hover:bg-fd-accent/40 col-span-full @md:col-span-1',
        next && '@md:col-start-2 items-end text-end',
      )}
    >
      <span className="inline-flex items-center gap-1.5 text-fd-muted-foreground">
        {!next && (
          <Icon className="size-3.5 transition-transform group-hover:-translate-x-0.5 rtl:rotate-180" />
        )}
        {next ? t('下一篇') : t('上一篇')}
        {next && (
          <Icon className="size-3.5 transition-transform group-hover:translate-x-0.5 rtl:rotate-180" />
        )}
      </span>
      <span className="font-medium text-fd-foreground">{item.name}</span>
    </Link>
  );
}

/**
 * Previous/next pagination matching Fumadocs's official spacious footer layout.
 */
export function DocPageFooter({ items, className, ...props }: DocPageFooterProps) {
  const { t } = useDocsLocale();
  const footerList = useFooterItems();
  const pathname = usePathname();

  const { previous, next } = useMemo(() => {
    if (items) return items;
    const currentPath = normalizeRoutePath(pathname);
    const idx = footerList.findIndex(item => normalizeRoutePath(item.url) === currentPath);
    if (idx === -1) return {};
    return {
      previous: footerList[idx - 1],
      next: footerList[idx + 1],
    };
  }, [footerList, items, pathname]);

  if (!previous && !next) return null;

  return (
    <nav
      aria-label={t('前后文档')}
      className={cn('@container grid grid-cols-2 gap-3 mt-8', className)}
      {...props}
    >
      {previous && <FooterItem item={previous} next={false} />}
      {next && <FooterItem item={next} next />}
    </nav>
  );
}
