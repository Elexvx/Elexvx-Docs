import {
  buildDocsRedirectMetadata,
  renderLocalizedDocsRedirectPage,
} from '@/components/pages/localized-routes';

export const metadata = buildDocsRedirectMetadata('zh');

export default function ZhDocsRedirectPage() {
  return renderLocalizedDocsRedirectPage('zh');
}
