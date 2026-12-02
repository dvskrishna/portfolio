'use client';

import { useCallback, useEffect, useState } from 'react';

export const TOUR_STEP_MS = 10_000;

/**
 * The active principle and the tour that steps through them. Any manual choice stops the tour;
 * leaving the page unmounts it, which clears the timer.
 */
export function useTour(count: number) {
  const [{ active, touring, run }, setState] = useState({ active: 0, touring: false, run: 0 });

  useEffect(() => {
    if (!touring) return;
    const timer = window.setTimeout(() => {
      setState((state) =>
        state.active === count - 1
          ? { ...state, touring: false }
          : { ...state, active: state.active + 1 },
      );
    }, TOUR_STEP_MS);
    return () => window.clearTimeout(timer);
  }, [touring, active, run, count]);

  const choose = useCallback(
    (index: number) =>
      setState((state) => ({ ...state, active: (index + count) % count, touring: false })),
    [count],
  );
  const start = useCallback(
    () => setState((state) => ({ active: 0, touring: true, run: state.run + 1 })),
    [],
  );
  const stop = useCallback(() => setState((state) => ({ ...state, touring: false })), []);

  return { active, touring, run, choose, start, stop };
}
