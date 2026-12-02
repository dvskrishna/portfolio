import Link from 'next/link';
import { PageHead } from '@/components/PageHead';
import { content } from '@/content';
import { navLabel } from '@/lib/page-meta';
import { routeFor } from '@/lib/routes';

export const metadata = { title: content.site.ui.notFoundHeading };

export default function NotFound() {
  return (
    <div className="wrap page">
      <PageHead eyebrow={content.site.ui.notFoundEyebrow} heading={content.site.ui.notFoundHeading} />
      <ul className="not-found-links">
        {(['home', 'principles'] as const).map((id) => (
          <li key={id}>
            <Link prefetch={false} href={routeFor(id)} className="more">
              {navLabel(id)} <span aria-hidden="true">→</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
