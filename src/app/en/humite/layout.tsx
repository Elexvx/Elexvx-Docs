import type { ReactNode } from 'react';
import { renderLocalizedHumiteDocsLayout } from '@/components/pages/localized-routes';

export default function EnHumiteDocsLayout({ children }: { children: ReactNode }) {
  return renderLocalizedHumiteDocsLayout('en', children);
}
