import { PageHead } from '@/components/PageHead';
import { Rows } from '@/components/Rows';
import { content } from '@/content';
import { navLabel, pageMetadata } from '@/lib/page-meta';

const heading = content.site.pageHeadings.projects;

export const metadata = pageMetadata(navLabel('projects'), heading, '/projects');

export default function Projects() {
  return (
    <div className="wrap page">
      <PageHead eyebrow={navLabel('projects')} heading={heading} />
      <Rows
        rows={content.projects.map((project) => ({
          key: project.slug,
          tag: project.status,
          title: project.title,
          summary: project.summary,
          links: [
            ...(project.link
              ? [{ label: content.site.ui.projectLink, href: project.link, external: true }]
              : []),
            ...(project.post
              ? [{ label: content.site.ui.projectPost, href: `/writing/${project.post}` }]
              : []),
          ],
        }))}
      />
    </div>
  );
}
