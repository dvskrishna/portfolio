import { describe, expect, it } from 'vitest';
import { approach, TRANSITION_MS, easeBack, easeInOutCubic, targetFor, transitionFrame, type Layout } from '../../src/lib/transition';

const start: Layout = {
  portrait: { x: 988, y: 66, width: 330, height: 590 },
  headline: { x: 64, y: 120, width: 600, height: 300, fontSize: 80 },
  pitch: { x: 64, y: 440, width: 400, height: 60, fontSize: 20 },
};
const end: Layout = {
  portrait: { x: 30, y: 144, width: 132, height: 132 },
  headline: { x: 30, y: 292, width: 360, height: 200, fontSize: 44 },
  pitch: { x: 30, y: 484, width: 380, height: 50, fontSize: 18 },
};
const at = (p: number, reduced = false) => transitionFrame(start, end, p, reduced);

const expectBoxes = (frame: ReturnType<typeof at>, layout: Layout, offset: number) => {
  expect(frame.portrait).toEqual({ ...layout.portrait, offset });
  const { x, y, fontSize } = layout.headline;
  expect(frame.headline).toEqual({ x, y, fontSize });
  expect(frame.pitch).toEqual({
    x: layout.pitch.x,
    y: layout.pitch.y,
    width: layout.pitch.width,
    fontSize: layout.pitch.fontSize,
  });
};

describe('transitionFrame', () => {
  it('equals the State 1 boxes at 0', () => expectBoxes(at(0), start, 22));
  it('equals the State 2 boxes at 1', () => expectBoxes(at(1), end, 14));

  it('is the eased midpoint at 0.5', () => {
    const middle = at(0.5);
    expect(middle.portrait).toEqual({ x: 509, y: 105, width: 231, height: 361, offset: 18 });
    expect(middle.headline).toEqual({ x: 47, y: 206, fontSize: 62 });
    expect(middle.pitch).toEqual({ x: 47, y: 462, width: 390, fontSize: 19 });
  });

  it('eases positions with a cubic, not linearly', () => {
    expect(easeInOutCubic(0.25)).toBe(0.0625);
    expect(at(0.25).headline.fontSize).toBeCloseTo(80 - 36 * 0.0625);
    expect(at(0.75).headline.fontSize).toBeCloseTo(80 - 36 * 0.9375);
  });

  it.each([
    [0, 1, 0],
    [0.2, 0.5, 35],
    [0.4, 0, 70],
    [0.9, 0, 70],
  ])('fades State 1 extras out over 0 to 0.4 (p=%s)', (p, opacity, bandShift) => {
    expect(at(p).hero.opacity).toBeCloseTo(opacity);
    expect(at(p).hero.bandShift).toBeCloseTo(bandShift);
  });

  it.each([
    [0, 0, 30],
    [0.42, 0, 30],
    [0.71, 0.5, 15],
    [1, 1, 0],
  ])('fades State 2 extras in over 0.42 to 1, rising 30px (p=%s)', (p, opacity, shift) => {
    expect(at(p).stage.opacity).toBeCloseTo(opacity);
    expect(at(p).stage.shift).toBeCloseTo(shift);
  });

  it('moves pointer input at 0.3 and 0.7', () => {
    expect(at(0.29).hero.interactive).toBe(true);
    expect(at(0.3).hero.interactive).toBe(false);
    expect(at(0.7).stage.interactive).toBe(false);
    expect(at(0.71).stage.interactive).toBe(true);
  });

  it('clamps progress outside 0 to 1', () => {
    expectBoxes(at(-1), start, 22);
    expectBoxes(at(2), end, 14);
  });

  it('with reduced motion has only the two states, switching at 0.5', () => {
    for (const p of [0, 0.2, 0.49]) {
      expect(at(p, true)).toEqual(at(0, true));
      expect(at(p, true).hero).toEqual({ opacity: 1, bandShift: 0, interactive: true });
      expect(at(p, true).stage).toEqual({ opacity: 0, shift: 0, interactive: false });
    }
    for (const p of [0.5, 0.51, 1]) {
      expect(at(p, true)).toEqual(at(1, true));
      expect(at(p, true).stage).toEqual({ opacity: 1, shift: 0, interactive: true });
    }
    expectBoxes(at(0.49, true), start, 22);
    expectBoxes(at(0.51, true), end, 14);
  });
});

describe('timing', () => {
  it.each([
    [0, 0],
    [0.49, 0],
    [0.5, 1],
    [6, 1],
  ])('scrolled %s of the way picks state %s', (scrolled, target) => {
    expect(targetFor(scrolled)).toBe(target);
  });

  it('takes 1.2 seconds from one state to the other, in either direction', () => {
    expect(approach(0, 1, 600)).toBeCloseTo(0.5);
    expect(approach(1, 0, 300)).toBeCloseTo(0.75);
    expect(approach(0, 1, TRANSITION_MS)).toBe(1);
  });

  it('never passes the target, and rests there', () => {
    expect(approach(0.9, 1, 5000)).toBe(1);
    expect(approach(0.1, 0, 5000)).toBe(0);
    expect(approach(1, 1, 16)).toBe(1);
  });
});

describe('easeBack', () => {
  it.each([
    [-0.2, 1, 1],
    [0, 1, 1],
    [0.5, 0.625, 0.97],
    [1, 0.25, 0.94],
    [3, 0.25, 0.94],
  ])('at %s gives opacity %s and scale %s', (left, opacity, scale) => {
    expect(easeBack(left).opacity).toBeCloseTo(opacity);
    expect(easeBack(left).scale).toBeCloseTo(scale);
  });
});
