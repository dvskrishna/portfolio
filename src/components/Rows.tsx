import Link from 'next/link';
import styles from './Rows.module.css';

export type Row = {
  key: string;
  tag: string;
  /** ISO date, when the tag is a date. */
  dateTime?: string;
  title: string;
  summary: string;
  href?: string;
  /** Small links under the summary. */
  links?: ReadonlyArray<{ label: string; href: string; external?: boolean }>;
};

export function Rows({ rows }: { rows: ReadonlyArray<Row> }) {
  return (
    <ul className={styles.rows}>
      {rows.map((row) => (
        <li key={row.key} className={styles.row}>
          <span className="tag">
            {row.dateTime ? <time dateTime={row.dateTime}>{row.tag}</time> : row.tag}
          </span>
          <h2 className={styles.title}>
            {row.href ? <Link prefetch={false} href={row.href}>{row.title}</Link> : row.title}
          </h2>
          <p className={styles.summary}>{row.summary}</p>
          {row.links && row.links.length > 0 && (
            <p className={styles.links}>
              {row.links.map((link) =>
                link.external ? (
                  <a key={link.href} className="more" href={link.href} rel="noopener noreferrer">
                    {link.label} <span aria-hidden="true">→</span>
                  </a>
                ) : (
                  <Link key={link.href} prefetch={false} className="more" href={link.href}>
                    {link.label} <span aria-hidden="true">→</span>
                  </Link>
                ),
              )}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}
