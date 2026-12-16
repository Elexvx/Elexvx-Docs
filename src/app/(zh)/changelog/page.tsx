import {
  buildChangelogMetadata,
  renderLocalizedChangelogPage,
} from '@/components/pages/localized-routes';

export const dynamic = 'force-static';
export const metadata = buildChangelogMetadata('zh');

export default async function ZhChangelogPage() {
  return renderLocalizedChangelogPage('zh');
}
