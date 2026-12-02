import Link from 'next/link';
import { useState } from 'react';
import { KeywordText } from '@/components/KeywordText';
import type { Content } from '@/content/schema';
import { useSeenOnce } from '@/lib/client-hooks';
import styles from './Home.module.css';

type Props = {
  principle: Content['principles'][number];
  storyLinkLabel: string;
  /** False while the panel is on the page but not on show. */
  onShow: boolean;
  /** Only the title and result: the rest is shown after the stops (phones). */
  compact?: boolean;
  /** True while the visitor's scroll is still moving between stops. */
  moving: boolean;
};

export function PrinciplePanel({ principle, storyLinkLabel, onShow, compact = false, moving }: Props) {
  const [briefRef, briefSeen] = useSeenOnce<HTMLParagraphElement>(onShow);
  // The principle whose keywords may play: the one on show when the page last came to rest.
  const [rested, setRested] = useState(principle.id);
  if (!moving && rested !== principle.id) setRested(principle.id);
  const play = briefSeen && rested === principle.id;

  return (
    // aria-busy holds the announcement back until the scrolling stops.
    <section
      className={styles.detail}
      aria-live="polite"
      aria-atomic="true"
      aria-busy={moving}
    >
      <div className={styles.eyebrowRow}>
        <p className={`eyebrow ${styles.detailEyebrow}`}>
          {principle.n} · {principle.area}
        </p>
        {/* On a phone stop the longer text is out of reach, so its link sits here. */}
        {compact && (
          <Link prefetch={false} href={`/principles#${principle.id}`} className={styles.eyebrowLink}>
            {storyLinkLabel} <span aria-hidden="true">→</span>
          </Link>
        )}
      </div>
      <h2 className={styles.detailTitle}>{principle.title}</h2>
      {principle.stat !== null && (
        <>
          <p className={`big ${styles.stat}`}>{principle.stat}</p>
          <p className={styles.caption}>{principle.statCaption}</p>
        </>
      )}
      {!compact && (
        <>
          <p className={styles.belief}>{principle.belief}</p>
          {/* A new key for each principle, so that the keyword zoom starts again. */}
          <p
            key={principle.id}
            ref={briefSeen ? undefined : briefRef}
            className={play ? `${styles.brief} kw-play` : styles.brief}
          >
            <KeywordText text={principle.brief} />
          </p>
          <Link prefetch={false} href={`/principles#${principle.id}`} className={styles.stageButton}>
            {storyLinkLabel} <span aria-hidden="true">→</span>
          </Link>
        </>
      )}
    </section>
  );
}
