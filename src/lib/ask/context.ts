'use client';

import { useSyncExternalStore } from 'react';

// The principle a page is showing, which the Ask button follows. Home and Principles set it.
let principle: number | null = null;
const listeners = new Set<() => void>();

export function setAskPrinciple(next: number | null) {
  if (next === principle) return;
  principle = next;
  for (const listener of listeners) listener();
}

export function useAskPrinciple(): number | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => principle,
    () => null,
  );
}
