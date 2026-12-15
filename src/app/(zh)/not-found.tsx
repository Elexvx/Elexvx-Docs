import {
  buildNotFoundMetadata,
  renderLocalizedNotFoundPage,
} from '@/components/pages/localized-routes';

export const metadata = buildNotFoundMetadata('zh');

export default function ZhNotFound() {
  return renderLocalizedNotFoundPage();
}
