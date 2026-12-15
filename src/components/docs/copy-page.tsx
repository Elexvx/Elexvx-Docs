'use client';

import { useEffect, useRef, useState } from 'react';
import { buttonVariants } from 'fumadocs-ui/components/ui/button';
import { useDocsLocale } from '@/components/providers';
import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils';

type CopyStatus = 'idle' | 'copied' | 'error';

export function CopyPage({ markdownUrl }: { markdownUrl: string }) {
  const { t } = useDocsLocale();
  const [status, setStatus] = useState<CopyStatus>('idle');
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  async function copy() {
    if (!markdownUrl) return;
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    try {
      const response = await fetch(markdownUrl);
      if (!response.ok) throw new Error('Page unavailable');
      await navigator.clipboard.writeText(await response.text());
      setStatus('copied');
    } catch {
      setStatus('error');
    }
    timerRef.current = window.setTimeout(() => {
      setStatus('idle');
      timerRef.current = null;
    }, 2200);
  }

  const copied = status === 'copied';
  const label =
    status === 'copied'
      ? t('已复制')
      : status === 'error'
        ? t('复制失败，请重试')
        : t('复制全文');

  return (
    <button
      type="button"
      className={cn(
        buttonVariants({ variant: 'secondary', size: 'sm' }),
        'copy-page',
        copied && 'is-copied',
      )}
      onClick={copy}
      aria-label={label}
      title={label}
    >
      <Icon name={copied ? 'check' : 'copy'} size={14} />
      <span className="copy-page-label">{label}</span>
      <span className="sr-only" role="status">
        {status === 'idle' ? '' : label}
      </span>
    </button>
  );
}
