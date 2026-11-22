import { useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from '@rspress/core/runtime';

/** Keep reading positions for history navigation without scrolling the shared sidebar. */
export function useRouteScroll() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const positions = useRef(new Map<string, number>());

  useLayoutEffect(() => {
    const previous = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    return () => { window.history.scrollRestoration = previous; };
  }, []);

  useLayoutEffect(() => {
    const saved = positions.current.get(location.key);
    if (navigationType === 'POP' && saved !== undefined) {
      window.scrollTo({ top: saved, behavior: 'instant' });
    } else if (location.hash) {
      let id = location.hash.slice(1);
      try { id = decodeURIComponent(id); } catch { /* Treat malformed fragments literally. */ }
      document.getElementById(id)?.scrollIntoView({ behavior: 'instant' });
    } else if (navigationType !== 'POP') {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }

    const remember = () => {
      positions.current.set(location.key, window.scrollY);
      if (positions.current.size > 100) {
        positions.current.delete(positions.current.keys().next().value!);
      }
    };
    remember();
    window.addEventListener('scroll', remember, { passive: true });
    return () => window.removeEventListener('scroll', remember);
  }, [location.key, location.pathname, location.hash, navigationType]);
}
