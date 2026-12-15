import type { Metadata, Viewport } from 'next';
import '@/styles/globals.css';
import { THEME_INIT_SCRIPT } from '@/lib/theme-script';
import { Providers } from '@/components/providers';
import { SiteShell } from '@/components/shell/site-shell';
import { ErrorPage } from '@/components/shell/error-page';
import { siteOrigin } from '../../site.config.mjs';

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  title: '页面未找到 · Elexvx 文档',
  description: '链接可能已更新。回到项目索引，或搜索你需要的内容。',
  robots: {
    index: false,
    follow: false,
  },
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon.png', type: 'image/png' },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: '#000000',
};

export default function GlobalNotFound() {
  return (
    <html lang="zh-CN" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        <Providers locale="zh" pathnameMode="defer-until-hydrated">
          <SiteShell variant="missing">
            <ErrorPage />
          </SiteShell>
        </Providers>
      </body>
    </html>
  );
}
