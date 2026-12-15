'use client';

import { useEffect, useState, useTransition, type SyntheticEvent } from 'react';
import { cva } from 'class-variance-authority';
import { usePathname } from 'fumadocs-core/framework';
import { buttonVariants } from 'fumadocs-ui/components/ui/button';
import {
  Collapsible,
  CollapsibleContent,
} from 'fumadocs-ui/components/ui/collapsible';
import { ThumbsDown, ThumbsUp } from 'lucide-react';
import { useDocsLocale } from '@/components/providers';
import { cn } from '@/lib/utils';

type Opinion = 'good' | 'bad';

interface StoredFeedback {
  url: string;
  opinion: Opinion;
  message: string;
}

const rateButtonVariants = cva(
  'inline-flex items-center gap-2 px-3 py-2 rounded-full font-medium border text-sm transition-colors [&_svg]:size-4 disabled:cursor-not-allowed',
  {
    variants: {
      active: {
        true: 'bg-fd-accent text-fd-accent-foreground [&_svg]:fill-current',
        false: 'text-fd-muted-foreground hover:text-fd-foreground hover:bg-fd-accent/40',
      },
    },
  },
);

function parseStoredFeedback(raw: string | null): StoredFeedback | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'url' in parsed &&
      'opinion' in parsed &&
      'message' in parsed &&
      typeof parsed.url === 'string' &&
      (parsed.opinion === 'good' || parsed.opinion === 'bad') &&
      typeof parsed.message === 'string'
    ) {
      return {
        url: parsed.url,
        opinion: parsed.opinion,
        message: parsed.message,
      };
    }
  } catch {
    return null;
  }
  return null;
}

function readFeedbackStorage(storageKey: string): StoredFeedback | null {
  try {
    return parseStoredFeedback(window.localStorage.getItem(storageKey));
  } catch {
    return null;
  }
}

function writeFeedbackStorage(storageKey: string, value: StoredFeedback | null) {
  try {
    if (value) {
      window.localStorage.setItem(storageKey, JSON.stringify(value));
    } else {
      window.localStorage.removeItem(storageKey);
    }
  } catch {
    // Ignore restricted storage environments (e.g. sandboxed iframes).
  }
}

/**
 * Page-level feedback bar aligned with Fumadocs's official feedback component.
 */
export function PageFeedback() {
  const { t } = useDocsLocale();
  const pathname = usePathname();
  const storageKey = `docs-feedback-${pathname}`;
  const [previous, setPrevious] = useState<StoredFeedback | null>(null);
  const [opinion, setOpinion] = useState<Opinion | null>(null);
  const [message, setMessage] = useState('');
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setPrevious(readFeedbackStorage(storageKey));
    setOpinion(null);
    setMessage('');
  }, [storageKey]);

  function updatePrevious(next: StoredFeedback | null) {
    writeFeedbackStorage(storageKey, next);
    setPrevious(next);
  }

  function submit(event?: SyntheticEvent) {
    event?.preventDefault();
    if (opinion === null) return;

    startTransition(() => {
      const feedback: StoredFeedback = {
        url: window.location.href,
        opinion,
        message: message.trim(),
      };
      updatePrevious(feedback);
      setMessage('');
      setOpinion(null);
    });
  }

  const activeOpinion = previous?.opinion ?? opinion;

  return (
    <Collapsible
      open={opinion !== null || previous !== null}
      onOpenChange={open => {
        if (!open) setOpinion(null);
      }}
      className="border-y py-3"
    >
      <div className="flex flex-row flex-wrap items-center gap-2">
        <p className="m-0 text-sm font-medium pe-2 text-fd-foreground">
          {t('这篇指南如何？')}
        </p>
        <button
          type="button"
          disabled={previous !== null}
          className={cn(
            rateButtonVariants({
              active: activeOpinion === 'good',
            }),
          )}
          onClick={() => setOpinion(prev => (prev === 'good' ? null : 'good'))}
        >
          <ThumbsUp />
          {t('有帮助')}
        </button>
        <button
          type="button"
          disabled={previous !== null}
          className={cn(
            rateButtonVariants({
              active: activeOpinion === 'bad',
            }),
          )}
          onClick={() => setOpinion(prev => (prev === 'bad' ? null : 'bad'))}
        >
          <ThumbsDown />
          {t('待改进')}
        </button>
      </div>
      <CollapsibleContent className="mt-3">
        {previous ? (
          <div className="px-3 py-6 flex flex-col items-center gap-3 bg-fd-card text-fd-muted-foreground text-sm text-center rounded-lg border">
            <p className="m-0">{t('感谢你的反馈！')}</p>
            <button
              type="button"
              className={cn(buttonVariants({ variant: 'secondary' }), 'text-xs')}
              onClick={() => {
                setOpinion(previous.opinion);
                updatePrevious(null);
              }}
            >
              {t('重新提交')}
            </button>
          </div>
        ) : (
          <form className="flex flex-col gap-3" onSubmit={submit}>
            <textarea
              autoFocus
              required
              value={message}
              onChange={event => setMessage(event.target.value)}
              className="border rounded-md bg-fd-secondary text-fd-secondary-foreground p-3 text-sm resize-none focus-visible:outline-hidden placeholder:text-fd-muted-foreground"
              placeholder={t('留下你的反馈…')}
              onKeyDown={event => {
                if (event.nativeEvent.isComposing || event.keyCode === 229) return;
                if (!event.shiftKey && event.key === 'Enter') {
                  submit(event);
                }
              }}
            />
            <button
              type="submit"
              className={cn(buttonVariants({ variant: 'outline' }), 'w-fit px-3')}
              disabled={isPending}
            >
              {t('提交')}
            </button>
          </form>
        )}
      </CollapsibleContent>
    </Collapsible>
  );
}
