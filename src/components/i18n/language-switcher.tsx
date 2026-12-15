'use client';

import {
  LanguageSelect,
  LanguageSelectText,
} from 'fumadocs-ui/layouts/shared/slots/language-select';
import { useDocsLocale } from '@/components/providers';
import { Icon } from '@/components/ui/icon';

export function LanguageSwitcher({
  variant = 'full',
}: {
  variant?: 'full' | 'compact';
}) {
  const { t } = useDocsLocale();
  const isCompact = variant === 'compact';

  return (
    <div className="language-switcher">
      <LanguageSelect
        variant="ghost"
        className={'language-trigger' + (isCompact ? ' is-compact' : '')}
        aria-label={t('语言')}
      >
        <Icon name="language" size={isCompact ? 17 : 16} />
        {!isCompact && <LanguageSelectText className="language-current" />}
        {!isCompact && <Icon name="chevron" size={12} />}
      </LanguageSelect>
    </div>
  );
}
