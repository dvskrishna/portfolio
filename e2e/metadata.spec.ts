import { expect, test, type Page } from '@playwright/test';
import site from '../content/site.json' with { type: 'json' };
import { routes } from './routes';

const head = (page: Page) =>
  page.evaluate(() => {
    const meta = (selector: string) => document.querySelector(selector)?.getAttribute('content') ?? null;
    return {
      title: document.title,
      description: meta('meta[name="description"]'),
      canonical: document.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? null,
      ogTitle: meta('meta[property="og:title"]'),
      ogImage: meta('meta[property="og:image"]'),
      twitterCard: meta('meta[name="twitter:card"]'),
      twitterImage: meta('meta[name="twitter:image"]'),
      icon: document.querySelector('link[rel="icon"]')?.getAttribute('href') ?? null,
    };
  });

test('every route has its own title, description and canonical address', async ({ page }) => {
  const seen: Array<Awaited<ReturnType<typeof head>>> = [];
  for (const route of routes) {
    await page.goto(route);
    const tags = await head(page);
    const label = site.nav.find((item) => (item.id === 'home' ? '/' : `/${item.id}`) === route)!.label;
    expect(tags.title, route).toBe(route === '/' ? `${site.name} · ${site.role}` : `${label} · ${site.name}`);
    expect(tags.description, route).toBeTruthy();
    expect(new URL(tags.canonical!).pathname, route).toBe(route);
    expect(tags.ogTitle, route).toBe(tags.title);
    expect(tags.twitterCard, route).toBe('summary_large_image');
    expect(tags.ogImage, route).toContain('/opengraph-image');
    expect(tags.twitterImage, route).toContain('/twitter-image');
    seen.push(tags);
  }
  expect(new Set(seen.map((tags) => tags.title)).size).toBe(routes.length);
  expect(new Set(seen.map((tags) => tags.description)).size).toBe(routes.length);
  expect(seen[0]!.description).toBe(site.pitch);
});

test('the share image is a 1200x630 PNG, and the favicon is a PNG', async ({ page, request }) => {
  await page.goto('/principles');
  const tags = await head(page);
  for (const [url, width, height] of [
    [tags.ogImage!, 1200, 630],
    [tags.twitterImage!, 1200, 630],
    [tags.icon!, 32, 32],
  ] as const) {
    const response = await request.get(new URL(url, page.url()).href);
    expect(response.status(), url).toBe(200);
    expect(response.headers()['content-type'], url).toBe('image/png');
    const png = await response.body();
    expect(png.subarray(1, 4).toString(), url).toBe('PNG');
    expect([png.readUInt32BE(16), png.readUInt32BE(20)], url).toEqual([width, height]);
  }
});

test('Home carries Person data with no employer, and no other page does', async ({ page }) => {
  await page.goto('/');
  const scripts = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(scripts).toHaveLength(1);
  const data = JSON.parse(scripts[0]!);
  expect(data).toEqual({
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: site.name,
    jobTitle: site.role,
    homeLocation: { '@type': 'Place', name: site.location },
    sameAs: [site.linkedin],
  });
  for (const route of routes.slice(1)) {
    await page.goto(route);
    await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0);
  }
});

test('the sitemap lists the six pages and no unpublished post', async ({ request }) => {
  const xml = await (await request.get('/sitemap.xml')).text();
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]!).pathname);
  expect(locs).toEqual(routes);
  expect(xml).not.toContain('sample-post');
});

test('robots.txt allows everything and points at the sitemap', async ({ request }) => {
  const text = await (await request.get('/robots.txt')).text();
  expect(text).toMatch(/User-Agent: \*\s+Allow: \//i);
  expect(text).toMatch(/Sitemap: https?:\/\/[^\s]+\/sitemap\.xml/);
});

test('the feed is well-formed XML with no items while nothing is published', async ({ page }) => {
  const response = await page.request.get('/feed.xml');
  expect(response.headers()['content-type']).toContain('application/rss+xml');
  const xml = await response.text();
  const parsed = await page.evaluate((text) => {
    const doc = new DOMParser().parseFromString(text, 'application/xml');
    return {
      error: doc.querySelector('parsererror')?.textContent ?? null,
      root: doc.documentElement.nodeName,
      channel: doc.querySelectorAll('channel').length,
      items: doc.querySelectorAll('item').length,
      title: doc.querySelector('channel > title')?.textContent,
    };
  }, xml);
  expect(parsed).toEqual({
    error: null,
    root: 'rss',
    channel: 1,
    items: 0,
    title: `${site.name} · ${site.role}`,
  });
  await page.goto('/');
  await expect(page.locator('link[rel="alternate"][type="application/rss+xml"]')).toHaveAttribute(
    'href',
    new RegExp('^https?://[^/]+/feed\\.xml$'),
  );
});

test('an unpublished post has no page', async ({ page }) => {
  const response = await page.goto('/writing/sample-post');
  expect(response?.status()).toBe(404);
});
