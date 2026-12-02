import { describe, expect, it } from 'vitest';
import { addProject } from '../../scripts/new-project';
import { postSource, slugify } from '../../scripts/new-post';
import { parsePost } from '../../src/content/posts';
import { readFileSync } from 'node:fs';

describe('new post', () => {
  it('makes a URL-safe slug from a title', () => {
    expect(slugify('Cutting token use by 70% without losing quality')).toBe(
      'cutting-token-use-by-70-percent-without-losing-quality',
    );
    expect(slugify("What a regulator taught me: roadmaps & plans?")).toBe(
      'what-a-regulator-taught-me-roadmaps-and-plans',
    );
    expect(slugify('???')).toBe('');
  });

  it('writes a file the post loader accepts, unpublished, without the template notes', () => {
    const source = postSource(
      readFileSync('scripts/post-template.md', 'utf8'),
      'A title: with "quotes"',
      '2026-12-02',
    );
    const post = parsePost('a-title', source);
    expect(post).toMatchObject({ title: 'A title: with "quotes"', date: '2026-12-02', published: false });
    expect(source).not.toContain('HOW TO USE THIS TEMPLATE');
    expect(source).toContain('## The situation');
  });
});

describe('new project', () => {
  const existing = [{ slug: 'one', status: 'Idea', title: 'One', summary: 'First.' }];

  it('adds the newest at the top', () => {
    const next = addProject(existing, ['Two Tools', 'Building', 'A second one.']);
    expect(next.map((p) => p.slug)).toEqual(['two-tools', 'one']);
  });

  it('keeps the optional link and post only when given', () => {
    const [entry] = addProject(existing, ['Two', 'Shipped', 'S.', 'https://example.com', 'a-post']);
    expect(entry).toMatchObject({ link: 'https://example.com', post: 'a-post' });
    expect(Object.keys(addProject(existing, ['Two', 'Idea', 'S.'])[0]!)).toEqual([
      'slug',
      'status',
      'title',
      'summary',
    ]);
  });

  it('rejects a bad status, a missing summary and a duplicate', () => {
    expect(() => addProject(existing, ['Two', 'Done', 'S.'])).toThrow('Status must be one of');
    expect(() => addProject(existing, ['Two', 'Idea', undefined])).toThrow('summary');
    expect(() => addProject(existing, ['One', 'Idea', 'S.'])).toThrow('already exists');
  });
});
