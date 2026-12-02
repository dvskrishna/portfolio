import { describe, expect, it } from 'vitest';
import {
  cameraDistance,
  FACE_ANGLE,
  peekAt,
  PEEK_MS,
  turnAt,
  TURN_MS,
  faceAt,
  fitFontSize,
  rotationFor,
  tiltFor,
  wrapLines,
} from '../../src/lib/prism-math';

const front = (index: number) => -(index + 0.5) * FACE_ANGLE;

describe('rotationFor', () => {
  it('turns one face back for the next principle', () => {
    expect(rotationFor(1, front(0))).toBeCloseTo(front(0) - FACE_ANGLE);
  });

  it('takes the short way round from 01 to 06 and back', () => {
    expect(rotationFor(5, front(0)) - front(0)).toBeCloseTo(FACE_ANGLE);
    expect(rotationFor(0, front(5)) - front(5)).toBeCloseTo(-FACE_ANGLE);
  });

  it('never turns more than half a circle, from anywhere', () => {
    for (let current = -20; current <= 20; current += 0.37) {
      for (let index = 0; index < 6; index++) {
        const target = rotationFor(index, current);
        expect(Math.abs(target - current)).toBeLessThanOrEqual(Math.PI + 1e-9);
        expect(faceAt(target)).toBe(index);
      }
    }
  });
});

describe('faceAt', () => {
  it('snaps to the nearest face', () => {
    expect(faceAt(front(2) + FACE_ANGLE * 0.49)).toBe(2);
    expect(faceAt(front(2) + FACE_ANGLE * 0.51)).toBe(1);
    expect(faceAt(front(0) + FACE_ANGLE)).toBe(5);
  });
});

describe('text fitting', () => {
  it('shrinks until the text fits, and stops at the minimum', () => {
    expect(fitFontSize((size) => size * 5, 432, 104, 40)).toBe(84);
    expect(fitFontSize((size) => size, 432, 104, 40)).toBe(104);
    expect(fitFontSize(() => 9999, 432, 104, 40)).toBe(40);
  });

  it('wraps on words', () => {
    const widthOf = (line: string) => line.length;
    expect(wrapLines('Find the unwritten requirement', widthOf, 12)).toEqual([
      'Find the',
      'unwritten',
      'requirement',
    ]);
    expect(wrapLines('short', widthOf, 2)).toEqual(['short']);
  });
});

describe('tiltFor', () => {
  const portrait = { x: 100, y: 100, width: 132, height: 132 };
  const viewport = { width: 1000, height: 600 };

  it('is flat with the pointer at the centre', () => {
    const { rotateX, rotateY } = tiltFor({ x: 166, y: 166 }, portrait, viewport);
    expect(rotateY).toBeCloseTo(0);
    expect(rotateX).toBeCloseTo(0);
  });

  it('is 13 degrees with the pointer half a window away', () => {
    expect(tiltFor({ x: 666, y: 466 }, portrait, viewport)).toEqual({ rotateX: -13, rotateY: 13 });
  });
});

describe('turnAt', () => {
  it('starts and ends exactly, easing between', () => {
    expect(turnAt(1, 3, 0)).toBe(1);
    expect(turnAt(1, 3, TURN_MS / 2)).toBeCloseTo(2);
    expect(turnAt(1, 3, TURN_MS)).toBe(3);
    expect(turnAt(1, 3, TURN_MS * 4)).toBe(3);
    expect(turnAt(1, 3, TURN_MS / 4)).toBeLessThan(1.5);
  });
});

describe('cameraDistance', () => {
  it('stays close for wide scenes and backs off for narrow ones', () => {
    expect(cameraDistance(1.2)).toBe(4.58);
    expect(cameraDistance(1)).toBe(4.58);
    expect(cameraDistance(0.7)).toBeCloseTo(5.61, 2);
  });
});

describe('peekAt', () => {
  it('turns a little and comes back', () => {
    expect(peekAt(0)).toBe(0);
    expect(peekAt(PEEK_MS / 2)).toBeCloseTo(-0.3);
    expect(peekAt(PEEK_MS)).toBe(0);
  });
});
