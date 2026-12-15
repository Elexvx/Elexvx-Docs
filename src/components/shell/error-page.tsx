'use client';

import Link from 'next/link';
import { useDocsLocale } from '@/components/providers';

/** Reuses the official site's error-page composition within the documentation shell. */
export function ErrorPage() {
  const { locale, href, defaultDocsRoute, t } = useDocsLocale();
  return (
    <main id="main-content" className="status-page">
      <div className="status-main">
        <div className="status-visual" aria-hidden="true">
          <span>404</span>
          <i />
        </div>
        <div className="status-copy">
          <h1>{locale === 'en' ? 'This page could not be found' : '这一页，暂时找不到了'}</h1>
          <div className="status-actions">
            <Link className="status-primary" href={href('/')}>
              {locale === 'en' ? 'Return home' : '返回首页'}
            </Link>
            <Link className="status-secondary" href={defaultDocsRoute}>
              {t('浏览文档')}
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
