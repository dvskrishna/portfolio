import Link from 'next/link';
import { content } from '@/content';
import { listPosts, loadPosts } from '@/content/posts';
import { navLabel } from '@/lib/page-meta';
import { ContactForm } from './ContactForm';
import styles from './BelowStage.module.css';

function MoreLink({ href, label }: { href: string; label: string }) {
  return (
    <p className={styles.more}>
      <Link prefetch={false} href={href} className="more">
        {label} <span aria-hidden="true">→</span>
      </Link>
    </p>
  );
}

function IdeaBand() {
  const { idea } = content.site;
  const at = idea.heading.indexOf(idea.accentWords);

  return (
    <section id="idea" className={styles.idea} aria-labelledby="idea-heading">
      <div className={`wrap ${styles.ideaGrid}`}>
        <div>
          <p className={styles.ideaEyebrow}>{idea.eyebrow}</p>
          <h2 id="idea-heading" className={styles.ideaHeading} tabIndex={-1}>
            {idea.heading.slice(0, at)}
            <em>{idea.accentWords}</em>
            {idea.heading.slice(at + idea.accentWords.length)}
          </h2>
          <p className={styles.ideaLede}>{idea.lede}</p>
          <ol className={styles.ideaSteps}>
            {idea.steps.map((step) => (
              <li key={step.label}>
                <h3>{step.label}</h3>
                <p>{step.line}</p>
              </li>
            ))}
          </ol>
          <p className={styles.ideaNote}>{idea.note}</p>
        </div>
        <ContactForm copy={idea.form} />
      </div>
    </section>
  );
}

export function BelowStage() {
  const { site, projects } = content;
  const posts = listPosts(loadPosts()).slice(0, 3);
  const homeProjects = projects.slice(0, 3);

  return (
    <>
      <section id="journey-strip" className={`${styles.section} ${styles.band}`}>
        <div className="wrap">
          <p className="eyebrow">{navLabel('journey')}</p>
          <h2 className={styles.heading} tabIndex={-1}>
            {site.pageHeadings.journey}
          </h2>
          <ul className={styles.path}>
            {site.pathDetail.map((step) => (
              <li key={step.label}>
                <h3>{step.label}</h3>
                <p>{step.line}</p>
              </li>
            ))}
          </ul>
          <MoreLink href="/journey" label={site.ui.fullJourney} />
        </div>
      </section>

      <div className={styles.section}>
        <div className={`wrap ${styles.two}`}>
          <section>
            <h2 className="eyebrow">{navLabel('writing')}</h2>
            {posts.length === 0 ? (
              <p className={styles.empty}>{site.ui.noPosts}</p>
            ) : (
              <ul className={styles.list}>
                {posts.map((post) => (
                  <li key={post.slug}>
                    <h3>
                      <Link prefetch={false} href={`/writing/${post.slug}`}>{post.title}</Link>
                    </h3>
                    <p>{post.summary}</p>
                  </li>
                ))}
              </ul>
            )}
            <MoreLink href="/writing" label={site.ui.allWriting} />
          </section>
          <section>
            <h2 className="eyebrow">{navLabel('projects')}</h2>
            <ul className={styles.list}>
              {homeProjects.map((project) => (
                <li key={project.slug}>
                  <span className="tag">{project.status}</span>
                  <h3>{project.title}</h3>
                  <p>{project.summary}</p>
                </li>
              ))}
            </ul>
            <MoreLink href="/projects" label={site.ui.allProjects} />
          </section>
        </div>
      </div>

      <IdeaBand />
    </>
  );
}
