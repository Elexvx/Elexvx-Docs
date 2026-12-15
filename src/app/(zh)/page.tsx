import {
  buildHomeMetadata,
  renderLocalizedHomePage,
} from '@/components/pages/localized-routes';

export const metadata = buildHomeMetadata('zh');

export default function ZhHomePage() {
  return renderLocalizedHomePage('zh');
}
