import { describe, expect, it } from 'vitest';
import { content } from '../../src/content';
import { parseMarkers, stripMarkers } from '../../src/content/markers';

describe('parseMarkers', () => {
  it('separates keywords from the text around them', () => {
    expect(parseMarkers('Took [[two weeks]] of [[manual entry]].')).toEqual([
      { text: 'Took ', keyword: false },
      { text: 'two weeks', keyword: true },
      { text: ' of ', keyword: false },
      { text: 'manual entry', keyword: true },
      { text: '.', keyword: false },
    ]);
  });

  it.each([
    ['plain text', [{ text: 'plain text', keyword: false }]],
    ['[[a]]', [{ text: 'a', keyword: true }]],
    ['[[a]][[b]]', [{ text: 'a', keyword: true }, { text: 'b', keyword: true }]],
    ['', []],
  ])('parses %j', (value, segments) => {
    expect(parseMarkers(value)).toEqual(segments);
  });

  it('loses no text from any real brief or story', () => {
    for (const principle of content.principles) {
      for (const value of [principle.brief, principle.story]) {
        expect(parseMarkers(value).map((s) => s.text).join('')).toBe(stripMarkers(value));
      }
    }
  });
});
