import { describe, expect, it } from 'vitest';
import { askPlace, bubbleText } from '../../src/lib/ask/bubble';
import { validateContent } from '../../src/content/validate';
import { realContent } from './helpers';

const result = validateContent(realContent() as never);
if (!result.ok) throw new Error(result.errors.join('\n'));
const { site, principles } = result.content;
const text = (path: string, active: number | null = null) =>
  bubbleText(path, active, principles, site.ask);

describe('the Ask bubble', () => {
  it('follows the active principle on Home and Principles', () => {
    expect(text('/', 3)).toBe(principles[3]!.askPrompt);
    expect(text('/principles', 5)).toBe(principles[5]!.askPrompt);
  });

  it('starts with the first principle', () => {
    expect(text('/')).toBe(principles[0]!.askPrompt);
    expect(text('/principles')).toBe(principles[0]!.askPrompt);
  });

  it('uses the page prompt on other pages, whatever principle was last active', () => {
    expect(text('/journey', 3)).toBe(site.ask.pagePrompts.journey);
    expect(text('/projects')).toBe(site.ask.pagePrompts.projects);
    expect(text('/about')).toBe(site.ask.pagePrompts.about);
    expect(text('/writing')).toBe(site.ask.pagePrompts.writing);
  });

  it('uses the Writing prompt on a post, and the default anywhere else', () => {
    expect(text('/writing/a-post')).toBe(site.ask.pagePrompts.writing);
    expect(text('/no-such-page')).toBe(site.ask.defaultPrompt);
    expect(askPlace('/principles/')).toBe('principles');
  });
});
