'use client';

import { useEffect, useRef, useState } from 'react';

const CODE_STEPS: ReadonlyArray<readonly [string, string, string]> = [
  ['0', '}', '/'],
  ['1', '{', '\\'],
  ['<', '0', ']'],
  ['/', '1', '>'],
  ['[', '0', ';'],
  ['1', '/', '}'],
  ['{', '0', ':'],
  ['>', '1', '['],
  ['\\', '0', ']'],
  ['0', '<', '/'],
  ['1', '{', '>'],
  [';', '0', '\\'],
  ['[', '1', '}'],
  ['/', '0', ':'],
  ['>', '1', ']'],
];

const NARROW_CHARS = new Set(['i', 'l', 't']);
const STEP_INTERVAL_MS = 70;
const RESTORE_DELAY_MS = 280;
const LEAVE_RESET_MS = 125;

export function SignalHeroTitle() {
  const [steps, setSteps] = useState<Record<number, number>>({});
  const timersRef = useRef<Map<number, number[]>>(new Map());
  const reducedMotionRef = useRef(false);

  const clearLetterTimers = (index: number) => {
    const timers = timersRef.current.get(index);
    if (!timers) return;
    for (const timer of timers) {
      window.clearTimeout(timer);
    }
    timersRef.current.delete(index);
  };

  const clearAllTimers = () => {
    for (const timers of timersRef.current.values()) {
      for (const timer of timers) {
        window.clearTimeout(timer);
      }
    }
    timersRef.current.clear();
  };

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionRef.current = media.matches;
    const onChange = () => {
      reducedMotionRef.current = media.matches;
      if (media.matches) {
        clearAllTimers();
        setSteps({});
      }
    };
    media.addEventListener('change', onChange);
    return () => {
      media.removeEventListener('change', onChange);
      clearAllTimers();
    };
  }, []);

  const handleEnter = (index: number, pointerType: string) => {
    if (pointerType !== 'mouse' || reducedMotionRef.current) return;
    clearLetterTimers(index);

    setSteps(prev => ({ ...prev, [index]: 0 }));

    const t1 = window.setTimeout(() => {
      setSteps(prev => (prev[index] !== undefined ? { ...prev, [index]: 1 } : prev));
    }, STEP_INTERVAL_MS);

    const t2 = window.setTimeout(() => {
      setSteps(prev => (prev[index] !== undefined ? { ...prev, [index]: 2 } : prev));
    }, STEP_INTERVAL_MS * 2);

    const tRestore = window.setTimeout(() => {
      timersRef.current.delete(index);
      setSteps(prev => {
        if (prev[index] === undefined) return prev;
        const next = { ...prev };
        delete next[index];
        return next;
      });
    }, RESTORE_DELAY_MS);

    timersRef.current.set(index, [t1, t2, tRestore]);
  };

  const handleLeave = (index: number) => {
    if (reducedMotionRef.current) return;
    clearLetterTimers(index);
    const tReset = window.setTimeout(() => {
      timersRef.current.delete(index);
      setSteps(prev => {
        if (prev[index] === undefined) return prev;
        const next = { ...prev };
        delete next[index];
        return next;
      });
    }, LEAVE_RESET_MS);
    timersRef.current.set(index, [tReset]);
  };

  const renderWord = (word: string, startIndex: number) =>
    word.split('').map((ch, offset) => {
      const index = startIndex + offset;
      const step = steps[index];
      const active = step !== undefined;
      const symbol = active ? CODE_STEPS[index % CODE_STEPS.length][step] : undefined;
      const narrow = NARROW_CHARS.has(ch);

      return (
        <span
          key={index}
          className={`signal-letter${narrow ? ' is-narrow' : ''}${active ? ' is-decoding' : ''}`}
          data-active={active ? 'true' : undefined}
          data-decoding={active ? 'true' : undefined}
          data-symbol={symbol}
          onPointerEnter={event => handleEnter(index, event.pointerType)}
          onPointerLeave={() => handleLeave(index)}
          onPointerCancel={() => handleLeave(index)}
        >
          <span className="signal-letter-glyph">{ch}</span>
        </span>
      );
    });

  return (
    <span className="signal-title" data-signal-title="" aria-hidden="true">
      <span className="signal-word">{renderWord('Build', 0)}</span>{' '}
      <span className="signal-word">{renderWord('with', 5)}</span>{' '}
      <span className="signal-word signal-word-brand">{renderWord('Elexvx', 9)}</span>
    </span>
  );
}
