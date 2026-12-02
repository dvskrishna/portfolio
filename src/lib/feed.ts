export type FeedPost = { slug: string; title: string; summary: string; date: string };

type Feed = {
  name: string;
  role: string;
  pitch: string;
  /** The public address, without a trailing slash. */
  base: string;
  /** Published posts only. */
  posts: ReadonlyArray<FeedPost>;
};

export function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/** An ISO date as an RFC 822 date at midnight UTC, as RSS wants it. */
export function rssDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toUTCString();
}

/** RSS 2.0. With no posts it is a valid feed with no items. */
export function buildFeed({ name, role, pitch, base, posts }: Feed): string {
  const items = [...posts]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((post) => {
      const link = `${base}/writing/${post.slug}`;
      return [
        '    <item>',
        `      <title>${escapeXml(post.title)}</title>`,
        `      <link>${escapeXml(link)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
        `      <pubDate>${rssDate(post.date)}</pubDate>`,
        `      <description>${escapeXml(post.summary)}</description>`,
        '    </item>',
      ].join('\n');
    });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    `    <title>${escapeXml(`${name} · ${role}`)}</title>`,
    `    <link>${escapeXml(base)}/writing</link>`,
    `    <description>${escapeXml(pitch)}</description>`,
    '    <language>en</language>',
    `    <atom:link href="${escapeXml(base)}/feed.xml" rel="self" type="application/rss+xml"/>`,
    ...items,
    '  </channel>',
    '</rss>',
    '',
  ].join('\n');
}
