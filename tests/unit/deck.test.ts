import { describe, expect, it } from 'vitest';
import { clampSlide, nearestSlide, slideFromHash } from '../../src/lib/deck';

describe('deck', () => {
  it('finds the nearest slide', () => {
    expect(nearestSlide(0, 400, 6)).toBe(0);
    expect(nearestSlide(599, 400, 6)).toBe(1);
    expect(nearestSlide(601, 400, 6)).toBe(2);
    expect(nearestSlide(9000, 400, 6)).toBe(5);
    expect(nearestSlide(-20, 400, 6)).toBe(0);
    expect(nearestSlide(200, 0, 6)).toBe(0);
  });

  it('stays within the deck', () => {
    expect(clampSlide(-1, 6)).toBe(0);
    expect(clampSlide(6, 6)).toBe(5);
  });

  it('reads a principle id from the hash', () => {
    const ids = ['a', 'b'];
    expect(slideFromHash('#b', ids)).toBe(1);
    expect(slideFromHash('', ids)).toBeNull();
    expect(slideFromHash('#main', ids)).toBeNull();
  });
});
