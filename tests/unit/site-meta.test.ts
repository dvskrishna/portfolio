import { describe, expect, it } from 'vitest';
import { buildFeed, escapeXml, rssDate } from '../../src/lib/feed';
import { resolveSiteUrl } from '../../src/lib/site-url';
import { jsonForScript, personJsonLd } from '../../src/lib/structured-data';
import { validateContent } from '../../src/content/validate';
import { realContent } from './helpers';

const result = validateContent(realContent() as never);
if (!result.ok) throw new Error(result.errors.join('\n'));
const { site } = result.content;

describe('the public address', () => {
  it('is SITE_URL without a path or trailing slash', () => {
    expect(resolveSiteUrl({ SITE_URL: 'https://example.vercel.app/' })).toBe('https://example.vercel.app');
    expect(resolveSiteUrl({ SITE_URL: 'https://example.vercel.app/a/b' })).toBe('https://example.vercel.app');
  });

  it('falls back to the local address in development and preview', () => {
    expect(resolveSiteUrl({})).toBe('http://localhost:3000');
    expect(resolveSiteUrl({ VERCEL_ENV: 'preview' })).toBe('http://localhost:3000');
  });

  it('fails a production build on Vercel when it is not set', () => {
    expect(() => resolveSiteUrl({ VERCEL_ENV: 'production' })).toThrow(/SITE_URL is not set/);
    expect(() => resolveSiteUrl({ VERCEL_ENV: 'production', SITE_URL: '  ' })).toThrow(/not set/);
  });

  it('refuses an address that is not https, other than a local one', () => {
    expect(() => resolveSiteUrl({ SITE_URL: 'http://example.com' })).toThrow(/https/);
    expect(() => resolveSiteUrl({ SITE_URL: 'not a url' })).toThrow(/valid address/);
    expect(resolveSiteUrl({ SITE_URL: 'http://localhost:3100' })).toBe('http://localhost:3100');
  });
});

describe('the feed', () => {
  const base = 'https://example.vercel.app';
  const feed = (posts: Parameters<typeof buildFeed>[0]['posts']) =>
    buildFeed({ name: site.name, role: site.role, pitch: site.pitch, base, posts });

  it('is a valid feed with no items when nothing is published', () => {
    const xml = feed([]);
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain('<channel>');
    expect(xml).toContain('</channel>');
    expect(xml).not.toContain('<item>');
    expect(xml).toContain(`<link>${base}/writing</link>`);
  });

  it('lists a published post, newest first, with its address', () => {
    const xml = feed([
      { slug: 'old', title: 'Old', summary: 'An older note.', date: '2026-01-05' },
      { slug: 'new', title: 'New', summary: 'A newer note.', date: '2026-03-01' },
    ]);
    expect(xml.indexOf('/writing/new')).toBeLessThan(xml.indexOf('/writing/old'));
    expect(xml).toContain(`<guid isPermaLink="true">${base}/writing/new</guid>`);
    expect(xml).toContain('<pubDate>Sun, 01 Mar 2026 00:00:00 GMT</pubDate>');
  });

  it('escapes what XML reserves', () => {
    expect(escapeXml(`a & b < c > "d" 'e'`)).toBe('a &amp; b &lt; c &gt; &quot;d&quot; &apos;e&apos;');
    const xml = feed([{ slug: 'x', title: 'Cost & <benefit>', summary: 'S', date: '2026-01-01' }]);
    expect(xml).toContain('<title>Cost &amp; &lt;benefit&gt;</title>');
    expect(rssDate('2026-01-05')).toBe('Mon, 05 Jan 2026 00:00:00 GMT');
  });
});

describe('the Person data', () => {
  it('has the name, job title, location and LinkedIn, and nothing about an employer', () => {
    const data = personJsonLd(site);
    expect(data).toEqual({
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: site.name,
      jobTitle: site.role,
      homeLocation: { '@type': 'Place', name: site.location },
      sameAs: [site.linkedin],
    });
    expect(JSON.stringify(data)).not.toMatch(/worksFor|employer|affiliation/i);
  });

  it('cannot close its script element', () => {
    const text = jsonForScript({ name: '</script><script>alert(1)</script>' });
    expect(text).not.toContain('<');
    expect(JSON.parse(text).name).toBe('</script><script>alert(1)</script>');
  });
});
