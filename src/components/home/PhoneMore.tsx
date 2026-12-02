import Link from 'next/link';
import { KeywordText } from '@/components/KeywordText';
import type { Content } from '@/content/schema';
import { useSeenOnce } from '@/lib/client-hooks';
import { PathLine } from './PathLine';
import styles from './Home.module.css';

type Props = {
  site: Content['site'];
  principle: Content['principles'][number];
};

/**
 * Phones with stops: each stop's screen holds only the prism, title and result, so the longer
 * text of the principle and the career details follow the last stop.
 */
export function PhoneMore({ site, principle }: Props) {
  const [briefRef, briefSeen] = useSeenOnce<HTMLParagraphElement>();

  return (
    <div className={styles.more} data-testid="phone-more">
      <p className={`eyebrow ${styles.detailEyebrow}`}>
        {principle.n} · {principle.title}
      </p>
      <p className={styles.belief}>{principle.belief}</p>
      <p
        key={principle.id}
        ref={briefSeen ? undefined : briefRef}
        className={briefSeen ? `${styles.brief} kw-play` : styles.brief}
      >
        <KeywordText text={principle.brief} />
      </p>
      <Link prefetch={false} href={`/principles#${principle.id}`} className={styles.stageButton}>
        {site.ui.storyLink} <span aria-hidden="true">→</span>
      </Link>
      <PathLine words={site.path} />
      <p className={styles.facts}>{site.factsLine}</p>
    </div>
  );
}
