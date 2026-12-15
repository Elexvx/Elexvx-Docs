import type { ReactNode } from 'react';
import '@/styles/globals.css';
import {
  buildRootLayoutMetadata,
  renderLocalizedRootLayout,
  sharedViewport,
} from '@/components/pages/localized-routes';

export const metadata = buildRootLayoutMetadata('zh');
export const viewport = sharedViewport;

export default function ZhRootLayout({ children }: { children: ReactNode }) {
  return renderLocalizedRootLayout('zh', children);
}
