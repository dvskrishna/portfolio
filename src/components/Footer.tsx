import { content } from '@/content';
import styles from './Footer.module.css';

export function Footer() {
  const { site } = content;

  return (
    <footer className={styles.footer}>
      <div className={`wrap ${styles.row}`}>
        <span>
          {site.name} · {site.role}
        </span>
        <a href={`mailto:${site.email}`}>{site.email}</a>
        <a href={site.linkedin}>{site.ui.linkedinName}</a>
      </div>
    </footer>
  );
}
