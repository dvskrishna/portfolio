import type { MetadataRoute } from 'next';
import { content } from '@/content';
import { loadPosts, publishedPosts } from '@/content/posts';
import { routeFor } from '@/lib/routes';
import { siteUrl } from '@/lib/site-url';

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  return [
    ...content.site.nav.map((item) => ({ url: `${base}${routeFor(item.id)}` })),
    ...publishedPosts(loadPosts()).map((post) => ({
      url: `${base}/writing/${post.slug}`,
      lastModified: post.date,
    })),
  ];
}
