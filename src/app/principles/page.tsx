import { Deck } from '@/components/principles/Deck';
import styles from '@/components/principles/Principles.module.css';
import { content } from '@/content';
import { navLabel, pageMetadata } from '@/lib/page-meta';

const { site, principles } = content;

export const metadata = pageMetadata(navLabel('principles'), site.principlesHeading, '/principles');

export default function Principles() {
  return (
    <div className="wrap page">
      <div className={styles.head}>
        <p className="eyebrow">{navLabel('principles')}</p>
        <h1 className={styles.heading}>{site.principlesHeading}</h1>
      </div>
      <Deck principles={principles} ui={site.ui} tools={site.tools} />
    </div>
  );
}
