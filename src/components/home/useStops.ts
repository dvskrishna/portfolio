'use client';

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { REDUCED_MOTION, useMediaQuery, useMounted } from '@/lib/client-hooks';
import { PHONE_STEPS_QUERY } from '@/lib/pin';

/** Where "finished or skipped" is remembered, for this visit only. */
const SEEN_KEY = 'home-stops-done';
/** How long the page must rest past the last principle before the stops are lifted. */
const RELEASE_REST_MS = 250;
/** How long without a scroll event before the page counts as at rest. */
const SETTLED_MS = 180;

function alreadyDone(): boolean {
  try {
    return window.sessionStorage.getItem(SEEN_KEY) === 'yes';
  } catch {
    return false;
  }
}

type Options = {
  intro: RefObject<HTMLDivElement | null>;
  hero: RefObject<HTMLDivElement | null>;
  stage: RefObject<HTMLDivElement | null>;
  /** The invisible markers: the opening, principles 01 to 06, and the content after them. */
  markers: RefObject<HTMLDivElement | null>;
  pinned: boolean;
  count: number;
  active: number;
  /** The visitor scrolled to another principle's stop. */
  onScrolledTo: (index: number) => void;
};

/**
 * Six stops on Home (decision A17). The browser's own scroll snapping does the stopping; this only
 * switches it on, reads where the page is, and moves the page to match a choice made by hand.
 * Nothing intercepts the wheel or touch.
 */
export function useStops(options: Options) {
  const { intro, hero, stage, markers, pinned, count, active } = options;
  const mounted = useMounted();
  const reducedMotion = useMediaQuery(REDUCED_MOTION);
  const phone = useMediaQuery(PHONE_STEPS_QUERY);
  // Read once: finishing must not change the page's shape under the visitor.
  const [doneBefore] = useState(() => typeof window !== 'undefined' && alreadyDone());
  const [released, setReleased] = useState(false);
  const [moving, setMoving] = useState(false);

  const steps = mounted && !reducedMotion && !doneBefore && (pinned || phone);
  const holding = steps && !released;

  const latest = useRef({ active, onScrolledTo: options.onScrolledTo });
  useEffect(() => {
    latest.current = { active, onScrolledTo: options.onScrolledTo };
  });
  const chosenByScroll = useRef<number | null>(null);

  /** The scroll position of a marker: 0 the opening, 1 to 6 a principle, 7 what follows. */
  const stopAt = useRef((index: number) => {
    const marker = markers.current!.children[index] as HTMLElement;
    const topBar = parseFloat(getComputedStyle(intro.current!).getPropertyValue('--bar'));
    return Math.round(marker.getBoundingClientRect().top + window.scrollY - topBar);
  });

  useLayoutEffect(() => {
    const element = intro.current!;
    element.toggleAttribute('data-steps', steps);
    if (!steps || pinned) return;
    // Stacked, the first principle's stop is wherever the opening ends.
    const place = () => element.style.setProperty('--s1', `${hero.current!.offsetHeight}px`);
    place();
    const observer = new ResizeObserver(place);
    observer.observe(hero.current!);
    return () => {
      observer.disconnect();
      element.style.removeProperty('--s1');
      if (element.getAttribute('style') === '') element.removeAttribute('style');
    };
  }, [intro, hero, stage, steps, pinned]);

  // Snapping belongs to the root scroller, which every page shares, so it is removed on leaving.
  useLayoutEffect(() => {
    if (!holding) return;
    document.documentElement.setAttribute('data-snap', '');
    return () => document.documentElement.removeAttribute('data-snap');
  }, [holding]);

  const [release] = useState(() => () => {
    try {
      window.sessionStorage.setItem(SEEN_KEY, 'yes');
    } catch {
      // Without storage the stops return on the next visit to Home.
    }
    document.documentElement.removeAttribute('data-snap');
    setReleased(true);
  });

  /** Between the stops: where the stage is pinned and scrolling chooses the principle. */
  const among = useRef((y: number) => {
    const first = stopAt.current(1);
    const spacing = stopAt.current(2) - first;
    return { index: Math.round((y - first) / spacing), first, spacing };
  });

  useEffect(() => {
    if (!steps) return;
    let rest = 0;
    let settle = 0;
    const onScroll = () => {
      setMoving(true);
      window.clearTimeout(settle);
      settle = window.setTimeout(() => setMoving(false), SETTLED_MS);
      const { index } = among.current(window.scrollY);
      if (index >= 0 && index < count && index !== latest.current.active) {
        chosenByScroll.current = index;
        latest.current.active = index;
        latest.current.onScrolledTo(index);
      }
      window.clearTimeout(rest);
      if (window.scrollY >= stopAt.current(count + 1) - 2) {
        rest = window.setTimeout(release, RELEASE_REST_MS);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.clearTimeout(rest);
      window.clearTimeout(settle);
      window.removeEventListener('scroll', onScroll);
    };
  }, [steps, count, release]);

  // A principle chosen by button, key, drag or tour moves the page to its stop. The stage is
  // pinned there, so only the prism is seen to move.
  useEffect(() => {
    if (!steps) return;
    if (chosenByScroll.current === active) {
      chosenByScroll.current = null;
      return;
    }
    chosenByScroll.current = null;
    const { index, first, spacing } = among.current(window.scrollY);
    const onStage = window.scrollY >= first - spacing / 2 && index < count;
    if (onStage && Math.abs(window.scrollY - stopAt.current(active + 1)) > 2) {
      window.scrollTo({ top: stopAt.current(active + 1), behavior: 'instant' });
    }
  }, [active, steps, count]);

  return { steps, holding, moving, release };
}
