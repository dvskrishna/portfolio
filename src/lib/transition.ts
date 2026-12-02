// The State 1 to State 2 transition as a pure function of its progress.
// Rules: docs/site-spec.md, "The transition".

export type Box = { x: number; y: number; width: number; height: number };
export type TextBox = Box & { fontSize: number };

/** Where the three travelling elements sit, measured relative to the pinned panel. */
export type Layout = { portrait: Box; headline: TextBox; pitch: TextBox };

export type Frame = {
  portrait: Box & { offset: number };
  headline: { x: number; y: number; fontSize: number };
  pitch: { x: number; y: number; width: number; fontSize: number };
  /** Eyebrow, buttons and results band. */
  hero: { opacity: number; bandShift: number; interactive: boolean };
  /** Path, facts, prism column and principle panel. */
  stage: { opacity: number; shift: number; interactive: boolean };
};

const ACCENT_OFFSET = { start: 22, end: 14 };
const HERO_FADE_END = 0.4;
const BAND_SLIDE = 70;
const STAGE_FADE_START = 0.42;
const STAGE_RISE = 30;
const HERO_INPUT_END = 0.3;
const STAGE_INPUT_START = 0.7;

export function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/** How long the change from one state to the other takes, however fast the page is scrolled. */
export const TRANSITION_MS = 1200;

/** The scroll position only picks the state to show: State 2 from halfway on. */
export function targetFor(scrolled: number): 0 | 1 {
  return scrolled >= 0.5 ? 1 : 0;
}

/** Moves `shown` toward `target` at the transition's pace, over `elapsed` milliseconds. */
export function approach(shown: number, target: number, elapsed: number): number {
  const step = elapsed / TRANSITION_MS;
  return shown < target ? Math.min(target, shown + step) : Math.max(target, shown - step);
}

const mix = (from: number, to: number, k: number) => from + (to - from) * k;

export function transitionFrame(
  start: Layout,
  end: Layout,
  p: number,
  reducedMotion: boolean,
): Frame {
  // With reduced motion there are no in-between frames: one state or the other.
  const progress = reducedMotion ? (p < 0.5 ? 0 : 1) : clamp01(p);
  const k = easeInOutCubic(progress);
  const heroOpacity = reducedMotion ? 1 - progress : clamp01(1 - progress / HERO_FADE_END);
  const stageOpacity = reducedMotion
    ? progress
    : clamp01((progress - STAGE_FADE_START) / (1 - STAGE_FADE_START));

  return {
    portrait: {
      x: mix(start.portrait.x, end.portrait.x, k),
      y: mix(start.portrait.y, end.portrait.y, k),
      width: mix(start.portrait.width, end.portrait.width, k),
      height: mix(start.portrait.height, end.portrait.height, k),
      offset: mix(ACCENT_OFFSET.start, ACCENT_OFFSET.end, k),
    },
    headline: {
      x: mix(start.headline.x, end.headline.x, k),
      y: mix(start.headline.y, end.headline.y, k),
      fontSize: mix(start.headline.fontSize, end.headline.fontSize, k),
    },
    pitch: {
      x: mix(start.pitch.x, end.pitch.x, k),
      y: mix(start.pitch.y, end.pitch.y, k),
      width: mix(start.pitch.width, end.pitch.width, k),
      fontSize: mix(start.pitch.fontSize, end.pitch.fontSize, k),
    },
    hero: {
      opacity: heroOpacity,
      bandShift: reducedMotion ? 0 : (1 - heroOpacity) * BAND_SLIDE,
      interactive: reducedMotion ? progress === 0 : p < HERO_INPUT_END,
    },
    stage: {
      opacity: stageOpacity,
      shift: reducedMotion ? 0 : (1 - stageOpacity) * STAGE_RISE,
      interactive: reducedMotion ? progress === 1 : p > STAGE_INPUT_START,
    },
  };
}

/** Stacked layout: how State 1 eases back, given how far (0 to 1) it has left the screen. */
export function easeBack(left: number): { opacity: number; scale: number } {
  const t = clamp01(left);
  return { opacity: 1 - t * 0.75, scale: 1 - t * 0.06 };
}
