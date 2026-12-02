import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Rows } from '../../src/components/Rows';

const row = { key: 'a', title: 'A title', summary: 'A summary.' };
const render = (extra: { tag: string; dateTime?: string; href?: string }) =>
  renderToStaticMarkup(createElement(Rows, { rows: [{ ...row, ...extra }] }));

describe('Rows', () => {
  it('shows a published post with its date as the tag and its title as a link', () => {
    const html = render({ tag: 'Jan 5, 2026', dateTime: '2026-01-05', href: '/writing/a' });
    expect(html).toContain('<time dateTime="2026-01-05">Jan 5, 2026</time>');
    expect(html).toContain('<a href="/writing/a">A title</a>');
  });

  it('shows a plain title and tag when there is no link or date', () => {
    const html = render({ tag: 'Coming soon' });
    expect(html).toContain('<span class="tag">Coming soon</span>');
    expect(html).not.toMatch(/<a |<time/);
  });
});
