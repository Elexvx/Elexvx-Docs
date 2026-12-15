import type { ReactNode } from 'react';
import { renderLocalizedHumiteDocsLayout } from '@/components/pages/localized-routes';

export default function ZhHumiteDocsLayout({ children }: { children: ReactNode }) {
  return renderLocalizedHumiteDocsLayout('zh', children);
}
