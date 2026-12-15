import type { ReactNode } from 'react';
import '@/styles/globals.css';
import {
  buildRootLayoutMetadata,
  renderLocalizedRootLayout,
  sharedViewport,
} from '@/components/pages/localized-routes';

export const metadata = buildRootLayoutMetadata('en');
export const viewport = sharedViewport;

export default function EnRootLayout({ children }: { children: ReactNode }) {
  return renderLocalizedRootLayout('en', children);
}
