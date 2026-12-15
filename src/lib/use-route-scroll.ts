'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

const MAX_SAVED_SCROLL_POSITIONS = 100;

function normalizeScrollKey(pathname: string): string {
  return pathname.replace(/\/+$/, '') || '/';
}

interface NavigateEventLike {
  navigationType?: string;
  destination?: { url?: string };
}

interface NavigationApiLike {
  addEventListener(type: string, listener: (event: NavigateEventLike) => void): void;
  removeEventListener(type: string, listener: (event: NavigateEventLike) => void): void;
}

function getNavigationApi(): NavigationApiLike | undefined {
  if (typeof window === 'undefined') return undefined;
  return (window as unknown as { navigation?: NavigationApiLike }).navigation;
}

/**
 * Keep reading positions for history navigation without scrolling the shared sidebar.
 * Mounted once at the top-level provider boundary so scroll state lives inside React refs
 * rather than mutable module-level globals.
 */
export function useRouteScroll() {
  const pathname = usePathname() || '/';
  const positionsRef = useRef<Map<string, number>>(new Map());
  const isPopNavigationRef = useRef(false);
  const lastCommittedKeyRef = useRef('');

  useEffect(() => {
    const nav = getNavigationApi();
    const savedScrollRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';

    const onPopState = () => {
      isPopNavigationRef.current =
        normalizeScrollKey(window.location.pathname) !== lastCommittedKeyRef.current;
    };

    const onNavigate = (event: NavigateEventLike) => {
      const destUrl = event.destination?.url;
      let destKey = '';
      if (destUrl) {
        try {
          destKey = normalizeScrollKey(new URL(destUrl).pathname);
        } catch {
          destKey = '';
        }
      }
      const curKey = normalizeScrollKey(window.location.pathname);

      if (event.navigationType === 'traverse') {
        isPopNavigationRef.current = destKey ? destKey !== lastCommittedKeyRef.current : true;
      } else if (event.navigationType === 'push' || event.navigationType === 'replace') {
        if (destKey && destKey !== curKey) {
          isPopNavigationRef.current = false;
        }
      }
    };

    if (nav) {
      nav.addEventListener('navigate', onNavigate);
    } else {
      window.addEventListener('popstate', onPopState, true);
    }

    return () => {
      if (nav) {
        nav.removeEventListener('navigate', onNavigate);
      } else {
        window.removeEventListener('popstate', onPopState, true);
      }
      window.history.scrollRestoration = savedScrollRestoration;
    };
  }, []);

  useEffect(() => {
    const key = normalizeScrollKey(pathname);
    const isInitialMount = lastCommittedKeyRef.current === '';
    lastCommittedKeyRef.current = key;
    const positions = positionsRef.current;
    let cancelled = false;
    let rafId = 0;
    let listening = false;
    let restoring = false;

    const remember = () => {
      if (restoring || cancelled) return;
      positions.set(key, window.scrollY);
      if (positions.size > MAX_SAVED_SCROLL_POSITIONS) {
        const firstKey = positions.keys().next().value;
        if (firstKey !== undefined) positions.delete(firstKey);
      }
    };

    const scheduleReclamp = (applyScroll: () => void) => {
      restoring = true;
      applyScroll();
      rafId = window.requestAnimationFrame(() => {
        if (cancelled) return;
        applyScroll();
        rafId = window.requestAnimationFrame(() => {
          if (cancelled) return;
          applyScroll();
          restoring = false;
          remember();
        });
      });
    };

    // Defer decision to a microtask so onPopState runs first even when Next.js flushes synchronously inside popstate.
    queueMicrotask(() => {
      if (cancelled) return;
      const wasPop = isPopNavigationRef.current;
      isPopNavigationRef.current = false;
      const saved = positions.get(key);
      const hash = window.location.hash;

      if (wasPop && saved !== undefined) {
        scheduleReclamp(() => {
          window.scrollTo({ top: saved, behavior: 'instant' });
        });
      } else if (hash) {
        let id = hash.slice(1);
        try {
          id = decodeURIComponent(id);
        } catch {
          /* Treat malformed fragments literally. */
        }
        const target = document.getElementById(id);
        if (target) {
          scheduleReclamp(() => {
            document.getElementById(id)?.scrollIntoView({ behavior: 'instant' });
          });
        } else if (!wasPop) {
          scheduleReclamp(() => {
            window.scrollTo({ top: 0, behavior: 'instant' });
          });
        } else {
          remember();
        }
      } else if (!wasPop && !isInitialMount) {
        scheduleReclamp(() => {
          window.scrollTo({ top: 0, behavior: 'instant' });
        });
      } else {
        remember();
      }

      window.addEventListener('scroll', remember, { passive: true });
      listening = true;
    });

    return () => {
      cancelled = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      if (listening) window.removeEventListener('scroll', remember);
    };
  }, [pathname]);
}
