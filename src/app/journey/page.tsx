import Link from 'next/link';
import { PageHead } from '@/components/PageHead';
import { content } from '@/content';
import { navLabel, pageMetadata } from '@/lib/page-meta';
import styles from './journey.module.css';

const { site, journey, principles } = content;
const heading = site.pageHeadings.journey;

export const metadata = pageMetadata(navLabel('journey'), heading, '/journey');

export default function Journey() {
  const now = site.journeyNow;
  const principle = new Map(principles.map((item) => [item.id, item]));
  // One segment for each chapter after the first: what had been carried forward by then.
  const segments = journey.length - 1;
  // The file is in the order lived; the page reads from the newest chapter back to the first.
  const newestFirst = journey.map((chapter, lived) => ({ chapter, lived })).reverse();

  return (
    <>
      <div className="wrap">
        <PageHead eyebrow={navLabel('journey')} heading={heading} />
      </div>

      <section className={styles.now} aria-labelledby="journey-now">
        <div className="wrap">
          <h2 id="journey-now" className={styles.nowHeading}>
            {now.heading}
          </h2>
          <p className={styles.nowSummary}>{now.summary}</p>
          <ul className={styles.seats}>
            {now.rows.map((row) => (
              <li key={row.from} className={styles.seat}>
                <h3>{row.from}</h3>
                <p>{row.text}</p>
                <div>
                  <p className={styles.label}>{now.principlesLabel}</p>
                  <ul className={styles.feeds}>
                    {row.principles.map((id) => {
                      const item = principle.get(id)!;
                      return (
                        <li key={id}>
                          <Link prefetch={false} href={`/principles#${id}`}>
                            {item.n} {item.title}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="wrap page">
        <h2 id="journey-path" className={styles.pathHeading}>
          {now.pathHeading}
        </h2>
        <ol className={styles.timeline} aria-labelledby="journey-path">
          {newestFirst.map(({ chapter, lived }) => (
            <li key={chapter.years} className={styles.row}>
              <span className={styles.years}>{chapter.years}</span>
              <div>
                <h3 className={styles.role}>{chapter.role}</h3>
                <p className={styles.context}>{chapter.context}</p>
              </div>
              <div className={styles.story}>
                {chapter.parts.map((part) => (
                  <div key={part.label}>
                    <p className={styles.label}>{part.label}</p>
                    <p>{part.text}</p>
                  </div>
                ))}
                <p className={styles.took}>
                  <span className={`${styles.label} ${styles.tookLabel}`}>{chapter.took.label}</span>
                  {chapter.took.text}
                </p>
                {chapter.arrival && (
                  <p className={styles.arrival}>
                    <span className={styles.label}>{chapter.arrival.label}</span>
                    {chapter.arrival.text}
                  </p>
                )}
              </div>
              {/* Decoration only; the text says the same. It counts in the order lived, so the
                  newest chapter, shown first, has it full. */}
              <div className={styles.carried} aria-hidden="true">
                {Array.from({ length: segments }, (_, segment) => (
                  <i key={segment} data-on={segment < Math.min(lived + 1, segments) ? '' : undefined} />
                ))}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </>
  );
}
