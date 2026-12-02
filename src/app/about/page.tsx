import { AboutView } from '@/components/AboutView';
import { content } from '@/content';
import { navLabel, pageMetadata } from '@/lib/page-meta';
import { resumeExists } from '@/lib/resume';

export const metadata = pageMetadata(navLabel('about'), content.site.pageHeadings.about, '/about');

export default function About() {
  return <AboutView site={content.site} eyebrow={navLabel('about')} hasResume={resumeExists()} />;
}
