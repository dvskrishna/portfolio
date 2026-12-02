'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { prefersReducedMotion, useMounted } from '@/lib/client-hooks';
import { clampSlide, nearestSlide, slideFromHash } from '@/lib/deck';
import { shortcutBlocked } from '@/lib/keys';

/** Quiet time after the last scroll event before the deck counts as at rest. */
const REST_MS = 80;

/**
 * The deck is a native horizontal scroller. This keeps the current slide, the scroll position and
 * the address bar in step.
 */
export function useDeck(ids: readonly string[]) {
  const deckRef = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  const [moving, setMoving] = useState(false);
  /** True once script runs. The effect below has then brought the addressed slide on screen. */
  const ready = useMounted();
  // The slide asked for, ahead of React's state, so that quick presses each count.
  const wanted = useRef(0);

  const mark = useCallback(
    (index: number) => {
      // The slide being left stops taking focus. Focus inside it moves to the deck, so that it is
      // not dropped and the arrow keys carry on.
      const deck = deckRef.current!;
      const held = document.activeElement?.closest('article');
      if (held && deck.contains(held) && held.id !== ids[index]) deck.focus({ preventScroll: true });
      wanted.current = index;
      setCurrent(index);
      const hash = `#${ids[index]}`;
      if (window.location.hash !== hash) window.history.replaceState(null, '', hash);
    },
    [ids],
  );

  const scrollToSlide = useCallback((index: number, instant: boolean) => {
    const deck = deckRef.current!;
    deck.scrollTo({
      left: index * deck.clientWidth,
      behavior: instant || prefersReducedMotion() ? 'instant' : 'smooth',
    });
  }, []);

  const goTo = useCallback(
    (index: number) => {
      const next = clampSlide(index, ids.length);
      // Asking for the slide already wanted, as a greyed arrow does, leaves the address alone.
      if (next !== wanted.current) mark(next);
      scrollToSlide(next, false);
    },
    [ids, mark, scrollToSlide],
  );
  const step = useCallback((by: number) => goTo(wanted.current + by), [goTo]);

  // Opening /principles#<id>, or editing the hash: that slide, without animation.
  useLayoutEffect(() => {
    const open = () => {
      const index = slideFromHash(window.location.hash, ids);
      if (index === null) return;
      wanted.current = index;
      setCurrent(index);
      scrollToSlide(index, true);
    };
    open();
    window.addEventListener('hashchange', open);
    return () => window.removeEventListener('hashchange', open);
  }, [ids, scrollToSlide]);

  useEffect(() => {
    const deck = deckRef.current!;
    let rest = 0;
    const onScroll = () => {
      setMoving(true);
      window.clearTimeout(rest);
      // The slide is read once the scroll pauses, so slides passed on the way are not marked.
      rest = window.setTimeout(() => {
        setMoving(false);
        const index = nearestSlide(deck.scrollLeft, deck.clientWidth, ids.length);
        if (index !== wanted.current) mark(index);
      }, REST_MS);
    };
    deck.addEventListener('scroll', onScroll, { passive: true });
    // A new width moves every slide. The window's own resize is watched too: the browser can move
    // the deck while laying the page out again, with its width the same before and after.
    const realign = () => scrollToSlide(wanted.current, true);
    let width = deck.clientWidth;
    const resize = new ResizeObserver(() => {
      if (deck.clientWidth === width) return;
      width = deck.clientWidth;
      realign();
    });
    resize.observe(deck);
    window.addEventListener('resize', realign);
    return () => {
      window.clearTimeout(rest);
      deck.removeEventListener('scroll', onScroll);
      resize.disconnect();
      window.removeEventListener('resize', realign);
    };
  }, [ids, mark, scrollToSlide]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const by = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
      if (!by || event.shiftKey || shortcutBlocked(event)) return;
      // In place of the browser's own small sideways scroll of a focused deck.
      event.preventDefault();
      step(by);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step]);

  return { deckRef, current, moving, ready, goTo, step };
}
