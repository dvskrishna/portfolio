import type { Metadata } from 'next';
import { content } from '@/content';
import type { Content } from '@/content/schema';

export function navLabel(id: Content['site']['nav'][number]['id']): string {
  const item = content.site.nav.find((entry) => entry.id === id);
  if (!item) throw new Error(`site.json: nav: no entry "${id}"`);
  return item.label;
}

/** Title, description, canonical address and share cards for one page. `path` starts with "/". */
export function pageMetadata(
  title: string,
  description: string,
  path: string,
  extra: { article?: { publishedTime: string }; fullTitle?: string } = {},
): Metadata {
  const { name } = content.site;
  // The share card's title is the browser title in full, as the layout's template makes it.
  const full = extra.fullTitle ?? `${title} · ${name}`;
  return {
    title,
    description,
    // Stated here because a page's own `alternates` replace the layout's.
    alternates: { canonical: path, types: { 'application/rss+xml': '/feed.xml' } },
    openGraph: {
      title: full,
      description,
      url: path,
      siteName: name,
      locale: 'en_CA',
      // Stated here because a page's own share details replace the ones it would inherit.
      images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: `${name} · ${content.site.role}` }],
      ...(extra.article ? { type: 'article', publishedTime: extra.article.publishedTime } : { type: 'website' }),
    },
    twitter: {
      card: 'summary_large_image',
      title: full,
      description,
      images: [{ url: '/twitter-image', alt: `${name} · ${content.site.role}` }],
    },
  };
}
