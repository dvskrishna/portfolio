import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { listPosts, loadPosts, parsePost, publishedPosts } from '../../src/content/posts';
import { scanPost } from '../../src/content/rules';
import { formatDate } from '../../src/lib/format-date';
import { renderMarkdown } from '../../src/lib/markdown';
import { contentDirectory } from './helpers';

const slug = 'a-fixture-post';
const source = (published: boolean) => `---
title: Fixture title
date: 2026-03-09
summary: Fixture summary.
published: ${published}
---

Body text.
`;

describe('publishing', () => {
  let directory: string;
  beforeEach(() => (directory = mkdtempSync(join(tmpdir(), 'posts-'))));
  afterEach(() => rmSync(directory, { recursive: true, force: true }));

  const write = (published: boolean) =>
    writeFileSync(join(directory, `${slug}.md`), source(published));

  it('does not route or list an unpublished post', () => {
    write(false);
    const posts = loadPosts(directory);
    expect(publishedPosts(posts)).toEqual([]);
    expect(listPosts(posts)).toEqual([]);
  });

  it('routes and lists the post once the flag is flipped, with no other file needed', () => {
    write(true);
    const posts = loadPosts(directory);
    expect(publishedPosts(posts).map((post) => post.slug)).toEqual([slug]);
    expect(listPosts(posts)).toEqual([
      { slug, title: 'Fixture title', summary: 'Fixture summary.', date: '2026-03-09' },
    ]);
  });

  it('lists published posts newest first', () => {
    const older = parsePost('older', source(true).replace('2026-03-09', '2026-01-01'));
    const newer = parsePost('newer', source(true).replace('2026-03-09', '2026-05-01'));
    const draft = parsePost('draft', source(false).replace('2026-03-09', '2026-06-01'));
    expect(listPosts([older, draft, newer]).map((row) => row.slug)).toEqual(['newer', 'older']);
  });

  it.each([
    ['date', source(true).replace('2026-03-09', 'March 9')],
    ['date', source(true).replace('2026-03-09', '2026-02-30')],
    ['published', source(true).replace('published: true', 'published: yes please')],
    ['title', source(true).replace('title: Fixture title\n', '')],
  ])('rejects bad front matter and names %s', (field, bad) => {
    expect(() => parsePost('fixture', bad)).toThrow(`posts/fixture.md: ${field}:`);
  });

  it('loads the sample draft, which stays unpublished and passes the content rules', () => {
    const posts = loadPosts(join(contentDirectory, 'posts'));
    const sample = posts.find((post) => post.slug === 'sample-post');
    expect(sample).toMatchObject({ published: false, date: '2026-01-05' });
    expect(posts.flatMap(scanPost)).toEqual([]);
  });

  it('applies the content rules to prose but allows "!" in code', () => {
    const post = parsePost('fixture', source(false));
    expect(scanPost({ ...post, body: 'Use `a != b`.' })).toEqual([]);
    expect(scanPost({ ...post, body: 'It works!' })).toEqual(['posts/fixture.md: body: exclamation mark']);
    expect(scanPost({ ...post, body: '`call 204-555-0134`' })).toEqual([
      'posts/fixture.md: body: phone number',
    ]);
  });
});

describe('Markdown', () => {
  it('renders every element a post can use', async () => {
    const { body } = parsePost(
      'sample-post',
      readFileSync(join(contentDirectory, 'posts', 'sample-post.md'), 'utf8'),
    );
    const html = await renderMarkdown(body);
    for (const tag of ['<h2>', '<h3>', '<ul>', '<ol>', '<a href="https://example.com">', '<blockquote>', '<code>', '<pre tabindex="0">']) {
      expect(html).toContain(tag);
    }
  });

  it('removes scripts, event handlers and script links', async () => {
    const html = await renderMarkdown(
      '<script>alert(1)</script>\n\n<img src=x onerror=alert(1)>\n\n[x](javascript:alert(1))',
    );
    expect(html).not.toMatch(/<script|onerror|javascript:/i);
  });
});

describe('formatDate', () => {
  it('keeps the calendar day', () => {
    expect(formatDate('2026-01-05')).toBe('Jan 5, 2026');
  });
});
