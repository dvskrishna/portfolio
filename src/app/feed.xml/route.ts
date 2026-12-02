import { content } from '@/content';
import { loadPosts, publishedPosts } from '@/content/posts';
import { buildFeed } from '@/lib/feed';
import { siteUrl } from '@/lib/site-url';

export const dynamic = 'force-static';

export function GET() {
  const { site } = content;
  const xml = buildFeed({
    name: site.name,
    role: site.role,
    pitch: site.pitch,
    base: siteUrl(),
    posts: publishedPosts(loadPosts()),
  });
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
