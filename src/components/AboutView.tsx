import { PageHead } from '@/components/PageHead';
import type { Content } from '@/content/schema';
import styles from './AboutView.module.css';

type Props = {
  site: Content['site'];
  eyebrow: string;
  hasResume: boolean;
};

export function AboutView({ site, eyebrow, hasResume }: Props) {
  return (
    <div className="wrap page">
      <PageHead eyebrow={eyebrow} heading={site.pageHeadings.about} />
      <div className={styles.prose}>
        {site.about.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
      <div className={styles.facts}>
        <section>
          <h2 className="eyebrow">{site.ui.credentials}</h2>
          <ul className={styles.list}>
            {site.credentials.map((credential) => (
              <li key={credential}>{credential}</li>
            ))}
          </ul>
        </section>
        <section id="contact" className={styles.contact}>
          <h2 className="eyebrow">{site.ui.contact}</h2>
          <ul className={styles.list}>
            <li>
              {site.ui.email}: <a href={`mailto:${site.email}`}>{site.email}</a>
            </li>
            <li>
              {site.ui.linkedinName}: <a href={site.linkedin}>{site.linkedinLabel}</a>
            </li>
          </ul>
          {hasResume && (
            <p className={styles.resume}>
              <a className={styles.button} href="/resume.pdf" download={site.ui.resumeFile}>
                {site.ui.resume} <span aria-hidden="true">↓</span>
              </a>
            </p>
          )}
        </section>
        {site.outsideWork && (
          <section>
            <h2 className="eyebrow">{site.ui.outsideWork}</h2>
            <ul className={styles.list}>
              {site.outsideWork.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
