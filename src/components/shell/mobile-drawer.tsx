'use client';

import Link from 'next/link';
import { useDocsLocale } from '@/components/providers';
import { Icon } from '@/components/ui/icon';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@/components/ui/sheet';

export function MobileDrawer({
  open,
  onClose,
  home,
}: {
  open: boolean;
  onClose: () => void;
  home: boolean;
}) {
  const { t, href, modules, defaultDocsRoute } = useDocsLocale();

  return (
    <Sheet
      open={open}
      onOpenChange={value => {
        if (!value) onClose();
      }}
    >
      <SheetContent
        className="mobile-drawer"
        showCloseButton={false}
        closeLabel={t('关闭')}
        onCloseAutoFocus={event => {
          event.preventDefault();
          document.querySelector<HTMLButtonElement>('.mobile-menu')?.focus();
        }}
      >
        <div className="mobile-drawer-title">
          <SheetTitle>{t('文档目录')}</SheetTitle>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label={t('关闭目录')}>
            <Icon name="close" />
          </Button>
        </div>
        <SheetDescription className="sr-only">
          {t('选择项目并浏览当前项目的文档。')}
        </SheetDescription>
        <nav aria-label={t('移动主导航')}>
          <Link href={href('/')} onClick={onClose}>
            {t('首页')}
          </Link>
          <Link href={defaultDocsRoute} onClick={onClose}>
            {t('文档')}
          </Link>
          <Link href={href('/changelog/')} onClick={onClose}>
            {t('更新日志')}
          </Link>
          <a href="https://www.elexvx.com/" target="_blank" rel="noreferrer" onClick={onClose}>
            {t('Elexvx 官网')}
          </a>
        </nav>
        {home && (
          <div className="mobile-project-links">
            {modules.map(m => (
              <Link key={m.id} href={href('/' + m.id + '/')} onClick={onClose}>
                <span>{m.number}</span>
                {m.name}
                <Icon name="arrow" size={18} />
              </Link>
            ))}
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
