import type { Metadata } from 'next';
import {
  buildLocalizedHumiteMetadata,
  getLocalizedHumiteStaticParams,
  renderLocalizedHumitePage,
} from '@/components/pages/localized-routes';

export const dynamicParams = false;

export function generateStaticParams() {
  return getLocalizedHumiteStaticParams('zh');
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}): Promise<Metadata> {
  return buildLocalizedHumiteMetadata('zh', params);
}

export default async function ZhHumiteDocPage({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  return renderLocalizedHumitePage('zh', params);
}
