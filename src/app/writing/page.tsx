import { PageHead } from '@/components/PageHead';
import { Rows } from '@/components/Rows';
import { content } from '@/content';
import { listPosts, loadPosts } from '@/content/posts';
import { formatDate } from '@/lib/format-date';
import { navLabel, pageMetadata } from '@/lib/page-meta';

const heading = content.site.pageHeadings.writing;

export const metadata = pageMetadata(navLabel('writing'), heading, '/writing');

export default function Writing() {
  const rows = listPosts(loadPosts());
  return (
    <div className="wrap page">
      <PageHead eyebrow={navLabel('writing')} heading={heading} />
      {rows.length === 0 ? (
        <p className="empty">{content.site.ui.noPosts}</p>
      ) : (
        <Rows
          rows={rows.map((row) => ({
            key: row.slug,
            tag: formatDate(row.date),
            dateTime: row.date,
            title: row.title,
            summary: row.summary,
            href: `/writing/${row.slug}`,
          }))}
        />
      )}
    </div>
  );
}
