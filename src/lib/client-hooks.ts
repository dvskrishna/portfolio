'use client';

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';

const never = () => () => {};

/** False in server HTML and during hydration, true from then on. */
export function useMounted(): boolean {
  return useSyncExternalStore(never, () => true, () => false);
}

/** Follows a media query. False in server HTML. */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
}

/**
 * Turns true the first time the element is at least `threshold` visible while `enabled`,
 * and stays true. The returned setter is the element's ref.
 */
export function useSeenOnce<T extends Element>(enabled = true, threshold = 0.6) {
  const [element, setElement] = useState<T | null>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    if (seen || !enabled || !element) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.intersectionRatio >= threshold)) setSeen(true);
      },
      { threshold },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [element, enabled, seen, threshold]);

  return [setElement, seen] as const;
}

export const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

export function prefersReducedMotion(): boolean {
  return window.matchMedia(REDUCED_MOTION).matches;
}
