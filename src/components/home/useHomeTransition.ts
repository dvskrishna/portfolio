'use client';

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { prefersReducedMotion, REDUCED_MOTION } from '@/lib/client-hooks';
import { shortcutBlocked } from '@/lib/keys';
import { tiltFor } from '@/lib/prism-math';
import { PIN_QUERY } from '@/lib/pin';
import { scrollThen } from '@/lib/scroll-then';
import { approach, targetFor, transitionFrame, type Layout, type TextBox } from '@/lib/transition';

const DOWN_KEYS = new Set(['ArrowDown', 'PageDown', ' ']);

/** Elements the transition reads or switches. All live inside `intro`. */
export type TransitionRefs = {
  intro: RefObject<HTMLDivElement | null>;
  pin: RefObject<HTMLDivElement | null>;
  /** State 1 placeholders: where the travellers start. */
  from: Record<keyof Layout, RefObject<HTMLDivElement | null>>;
  /** State 2 placeholders: where they land. */
  to: Record<keyof Layout, RefObject<HTMLDivElement | null>>;
};

/** Every CSS custom property the transition writes, so that leaving pinned mode removes them all. */
const properties = [
  '--img-x', '--img-y', '--img-w', '--img-h', '--img-off',
  '--h-x', '--h-y', '--h-size',
  '--pitch-x', '--pitch-y', '--pitch-w', '--pitch-size',
  '--hero-o', '--band-y', '--stage-o', '--stage-y',
  '--tilt-x', '--tilt-y',
] as const;
type FrameProperty = Exclude<(typeof properties)[number], '--tilt-x' | '--tilt-y'>;

/**
 * The scroll distance from State 1 to State 2. With six stops it is one screen, to the stop for
 * principle 01; without them it is the whole pinned distance.
 */
export function scrollRange(intro: HTMLElement, pin: HTMLElement): number {
  return Math.max(
    1,
    intro.hasAttribute('data-steps') ? pin.offsetHeight : intro.offsetHeight - pin.offsetHeight,
  );
}

/**
 * Drives the pinned transition. The native scroll position picks the state to show, and the change
 * plays on its own timer; nothing here intercepts the wheel or touch. Styles go to CSS custom
 * properties on one element, not through React.
 */
export function useHomeTransition(refs: TransitionRefs, pinned: boolean) {
  const progress = useRef(0);
  const [stageShown, setStageShown] = useState(false);
  /** Cancels a scroll that the page itself started, while one is under way. */
  const travelling = useRef<(() => void) | null>(null);

  /** Smooth-scrolls to State 1 or State 2. */
  const [goTo] = useState(
    () =>
      (target: 0 | 1, onArrive: () => void = () => {}, instant = prefersReducedMotion()) => {
        const intro = refs.intro.current;
        const pin = refs.pin.current;
        if (!intro || !pin) return;
        travelling.current?.();
        let ended = false;
        const cancel = scrollThen(
          target * scrollRange(intro, pin),
          instant,
          onArrive,
          () => {
            ended = true;
            travelling.current = null;
          },
        );
        if (!ended) travelling.current = cancel;
      },
  );
  useEffect(() => () => travelling.current?.(), []);

  useLayoutEffect(() => {
    const intro = refs.intro.current!;
    // Wait until React has rendered the placeholders.
    if (!pinned || !window.matchMedia(PIN_QUERY).matches) return;
    const pin = refs.pin.current!;
    let start: Layout | null = null;
    let end: Layout | null = null;
    let frameRequest = 0;
    let previousTime: number | null = null;
    let heroWasLive: boolean | null = null;
    let stageWasLive: boolean | null = null;
    const wanted = () => targetFor(window.scrollY / scrollRange(intro, pin));
    // What is on screen: 0 is State 1, 1 is State 2. A page that opens part-way down starts there.
    let shown: number = wanted();

    intro.setAttribute('data-pin', '');
    intro.setAttribute('data-ready', '');

    const measure = () => {
      const origin = pin.getBoundingClientRect();
      const read = (element: HTMLElement): TextBox => {
        const box = element.getBoundingClientRect();
        return {
          x: box.left - origin.left,
          y: box.top - origin.top,
          width: box.width,
          height: box.height,
          fontSize: parseFloat(getComputedStyle(element).fontSize),
        };
      };
      const layout = (set: TransitionRefs['from']): Layout => ({
        portrait: read(set.portrait.current!),
        headline: read(set.headline.current!),
        pitch: read(set.pitch.current!),
      });
      start = layout(refs.from);
      end = layout(refs.to);
    };

    // The portrait leans toward a mouse pointer, only once the transition is complete.
    const complete = () => progress.current >= 0.999;
    const flatten = () => {
      intro.removeAttribute('data-tilt');
      intro.style.removeProperty('--tilt-x');
      intro.style.removeProperty('--tilt-y');
    };
    const tilt = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || !complete() || prefersReducedMotion()) return;
      const portrait = intro.querySelector('[data-portrait]')!.getBoundingClientRect();
      const { rotateX, rotateY } = tiltFor(
        { x: event.clientX, y: event.clientY },
        portrait,
        { width: window.innerWidth, height: window.innerHeight },
      );
      intro.style.setProperty('--tilt-x', `${rotateX}deg`);
      intro.style.setProperty('--tilt-y', `${rotateY}deg`);
      intro.setAttribute('data-tilt', '');
    };

    // Focus must not stay on a control that has faded away: it moves into the state now shown.
    const followFocus = (leaving: 'hero' | 'stage') => {
      const focused = document.activeElement;
      if (!focused || !intro.contains(focused) || focused === document.body) return;
      if ((focused.closest('#stage') ? 'stage' : 'hero') !== leaving) return;
      intro
        .querySelector<HTMLElement>(leaving === 'hero' ? '[data-tour="stage"]' : '[data-tour="hero"]')
        ?.focus({ preventScroll: true });
    };

    const apply = () => {
      if (!start || !end) return;
      progress.current = shown;
      const frame = transitionFrame(start, end, progress.current, prefersReducedMotion());
      const px = (value: number) => `${value}px`;
      const values: Record<FrameProperty, string> = {
        '--img-x': px(frame.portrait.x),
        '--img-y': px(frame.portrait.y),
        '--img-w': px(frame.portrait.width),
        '--img-h': px(frame.portrait.height),
        '--img-off': px(frame.portrait.offset),
        '--h-x': px(frame.headline.x),
        '--h-y': px(frame.headline.y),
        '--h-size': px(frame.headline.fontSize),
        '--pitch-x': px(frame.pitch.x),
        '--pitch-y': px(frame.pitch.y),
        '--pitch-w': px(frame.pitch.width),
        '--pitch-size': px(frame.pitch.fontSize),
        '--hero-o': String(frame.hero.opacity),
        '--band-y': px(frame.hero.bandShift),
        '--stage-o': String(frame.stage.opacity),
        '--stage-y': px(frame.stage.shift),
      };
      for (const [name, value] of Object.entries(values)) intro.style.setProperty(name, value);
      if (!complete() || prefersReducedMotion()) flatten();
      intro.toggleAttribute('data-hero-live', frame.hero.interactive);
      intro.toggleAttribute('data-stage-live', frame.stage.interactive);
      setStageShown(frame.stage.interactive);
      // Only at the moment a state arrives: focus may already be on its way to the other one.
      if (frame.stage.interactive && stageWasLive === false) followFocus('hero');
      if (frame.hero.interactive && heroWasLive === false) followFocus('stage');
      heroWasLive = frame.hero.interactive;
      stageWasLive = frame.stage.interactive;
    };

    // Moves what is shown toward what the scroll position asks for, then stops.
    const tick = (time: number) => {
      const target = wanted();
      // The first frame counts as one ordinary frame, so that the move starts at once.
      const elapsed = previousTime === null ? 16 : time - previousTime;
      previousTime = time;
      shown = prefersReducedMotion() ? target : approach(shown, target, elapsed);
      apply();
      if (shown === target) {
        frameRequest = 0;
        previousTime = null;
      } else {
        frameRequest = requestAnimationFrame(tick);
      }
    };
    const onScroll = () => {
      frameRequest ||= requestAnimationFrame(tick);
    };

    // In State 1 the down keys play the whole transition.
    const onKey = (event: KeyboardEvent) => {
      if (!DOWN_KEYS.has(event.key) || event.shiftKey || shortcutBlocked(event)) return;
      if ((event.target as Element).closest?.('button, summary')) return;
      if (wanted() === 1) return;
      event.preventDefault();
      goTo(1);
    };

    // A control that takes keyboard focus while its state is away brings that state on screen.
    const onFocus = (event: FocusEvent) => {
      const target = event.target as HTMLElement;
      if (!target.matches(':focus-visible')) return;
      const state = target.closest('#stage') ? 1 : 0;
      if (state !== wanted()) goTo(state, undefined, true);
    };
    const remeasure = () => {
      measure();
      apply();
      onScroll();
    };

    remeasure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointermove', tilt, { passive: true });
    intro.addEventListener('focusin', onFocus);
    window.addEventListener('resize', remeasure);
    const motion = window.matchMedia(REDUCED_MOTION);
    motion.addEventListener('change', remeasure);
    // The columns change height with the active principle, which moves the landing places.
    const observer = new ResizeObserver(remeasure);
    observer.observe(pin);
    for (const set of [refs.from, refs.to]) {
      for (const ref of Object.values(set)) {
        observer.observe(ref.current!.parentElement!);
      }
    }
    let active = true;
    document.fonts.ready.then(() => active && remeasure());

    return () => {
      active = false;
      cancelAnimationFrame(frameRequest);
      travelling.current?.();
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointermove', tilt);
      intro.removeEventListener('focusin', onFocus);
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', remeasure);
      motion.removeEventListener('change', remeasure);
      for (const name of properties) intro.style.removeProperty(name);
      if (intro.getAttribute('style') === '') intro.removeAttribute('style');
      for (const name of ['data-ready', 'data-hero-live', 'data-stage-live', 'data-tilt']) {
        intro.removeAttribute(name);
      }
      progress.current = 0;
      setStageShown(false);
    };
  }, [goTo, pinned, refs]);

  return { progress, stageShown, goTo };
}
