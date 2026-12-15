'use client';

import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTrigger,
} from 'fumadocs-ui/components/ui/popover';
import { useDocsLocale, useDocsTheme } from '@/components/providers';
import { Icon, type IconName } from '@/components/ui/icon';
import type { ThemeMode } from '@/lib/solar-theme';
import { cn } from '@/lib/utils';

export function ThemeSwitcher() {
  const { t } = useDocsLocale();
  const { light, mode, setThemeMode } = useDocsTheme();

  const isAuto = mode === 'auto';
  const themeIcon: IconName = isAuto ? 'sunMoon' : light ? 'sun' : 'moon';
  const themeAriaLabel = isAuto
    ? t(light ? '自动浅色模式' : '自动深色模式')
    : t(light ? '手动浅色模式' : '手动深色模式');

  const options: Array<{ value: ThemeMode; label: string; icon: IconName }> = [
    {
      value: 'auto',
      label: t(light ? '自动（浅色）' : '自动（深色）'),
      icon: 'sunMoon',
    },
    {
      value: 'light',
      label: t('浅色模式'),
      icon: 'sun',
    },
    {
      value: 'dark',
      label: t('深色模式'),
      icon: 'moon',
    },
  ];

  return (
    <div className="theme-switcher">
      <Popover>
        <PopoverTrigger
          type="button"
          className="theme-trigger is-compact header-theme-toggle"
          data-theme-mode={mode}
          data-active-theme={light ? 'light' : 'dark'}
          aria-label={themeAriaLabel}
        >
          <Icon name={themeIcon} size={17} />
          <span className="sr-only">{t('选择主题')}</span>
        </PopoverTrigger>
        <PopoverContent
          align="end"
          sideOffset={6}
          className="theme-menu flex flex-col gap-0.5 p-1"
        >
          <p className="p-2 text-xs font-medium text-fd-muted-foreground">{t('选择主题')}</p>
          {options.map(option => {
            const active = mode === option.value;
            return (
              <PopoverClose
                key={option.value}
                type="button"
                aria-pressed={active}
                data-current={active ? 'true' : undefined}
                className={cn(
                  'flex items-center gap-2 px-2 py-1.5 text-start text-sm rounded-lg transition-colors cursor-pointer',
                  active
                    ? 'bg-fd-primary/10 text-fd-primary'
                    : 'text-fd-muted-foreground hover:bg-fd-accent hover:text-fd-accent-foreground',
                )}
                onClick={() => setThemeMode(option.value)}
              >
                <Icon name={option.icon} size={15} />
                <span>{option.label}</span>
              </PopoverClose>
            );
          })}
        </PopoverContent>
      </Popover>
    </div>
  );
}
