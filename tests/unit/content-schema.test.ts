import { describe, expect, it } from 'vitest';
import { markersAreBalanced } from '../../src/content/markers';
import { validateContent, type RawContent } from '../../src/content/validate';
import { realContent } from './helpers';

function errorsFor(breakIt: (content: ReturnType<typeof realContent>) => void): string {
  const content = realContent();
  breakIt(content);
  const result = validateContent(content as RawContent);
  return result.ok ? '' : result.errors.join('\n');
}

describe('content schema', () => {
  it('accepts the current content', () => {
    expect(errorsFor(() => {})).toBe('');
  });

  it('rejects an unknown faqId and names the field', () => {
    expect(errorsFor((c) => (c.principles[2].faqId = 'no-such-answer'))).toBe(
      'principles.json: [2].faqId: no entry "no-such-answer" in faq.json',
    );
  });

  it.each(['brief', 'story'])('rejects an unbalanced marker in %s', (field) => {
    expect(errorsFor((c) => (c.principles[0][field] = 'Took [[two weeks of entry.'))).toContain(
      `principles.json: [0].${field}: has unbalanced [[ ]] markers`,
    );
  });

  it('rejects five steps and names the field', () => {
    expect(errorsFor((c) => c.principles[1].steps.push('A fifth step.'))).toContain(
      'principles.json: [1].steps:',
    );
  });

  it('requires exactly six principles', () => {
    expect(errorsFor((c) => c.principles.pop())).toContain('principles.json: (top level):');
  });

  it('requires n to run from 01 to 06 in order', () => {
    expect(errorsFor((c) => (c.principles[3].n = '05'))).toContain(
      'principles.json: [3].n: must be "04"',
    );
  });

  it('requires the headline lines to join to the headline', () => {
    expect(errorsFor((c) => (c.site.headlineLines[3] = 'shipping.'))).toContain(
      'site.json: headlineLines:',
    );
  });

  it('rejects a misspelt optional field', () => {
    expect(errorsFor((c) => (c.site.outsidework = ['x']))).toContain('outsidework');
  });

  it('rejects a tool without a tool name', () => {
    expect(errorsFor((c) => (c.principles[2].toolName = null))).toContain(
      'principles.json: [2].toolName:',
    );
  });

  it('rejects a result without its caption, and a caption without its result', () => {
    expect(errorsFor((c) => (c.principles[0].statCaption = null))).toContain(
      'principles.json: [0].statCaption:',
    );
    expect(errorsFor((c) => (c.principles[3].statCaption = 'A caption alone'))).toContain(
      'principles.json: [3].statCaption:',
    );
  });

  it('accepts a principle with no result', () => {
    expect(errorsFor((c) => ((c.principles[0].stat = null), (c.principles[0].statCaption = null)))).toBe('');
  });

  it('rejects duplicate ids', () => {
    expect(errorsFor((c) => c.faq.push(structuredClone(c.faq[0])))).toContain(
      'faq.json: [7].id: duplicate value "find-the-real-need"',
    );
  });

  it('accepts new prepared answers without a code change', () => {
    expect(errorsFor((c) => c.faq.push({ ...c.faq[0], id: 'another-answer' }))).toBe('');
  });
});

describe('marker balance', () => {
  it.each(['plain', 'a [[b]] c', '[[a]] [[b]]'])('accepts %j', (value) => {
    expect(markersAreBalanced(value)).toBe(true);
  });

  it.each(['[[a', 'a]]', '[[a [[b]] c]]', '[[]]', ']]a[['])('rejects %j', (value) => {
    expect(markersAreBalanced(value)).toBe(false);
  });
});
