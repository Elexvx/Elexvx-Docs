import type { Metadata } from 'next';
import {
  buildLocalizedHumiteMetadata,
  getLocalizedHumiteStaticParams,
  renderLocalizedHumitePage,
} from '@/components/pages/localized-routes';

export const dynamicParams = false;

export function generateStaticParams() {
  return getLocalizedHumiteStaticParams('en');
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}): Promise<Metadata> {
  return buildLocalizedHumiteMetadata('en', params);
}

export default async function EnHumiteDocPage({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  return renderLocalizedHumitePage('en', params);
}
