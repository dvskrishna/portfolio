import Link from 'next/link';
import type { Post } from '@/content/posts';
import { formatDate } from '@/lib/format-date';
import styles from './PostView.module.css';

type Props = {
  post: Post;
  /** Sanitised HTML from renderMarkdown. */
  html: string;
  eyebrow: string;
  backLabel: string;
};

export function PostView({ post, html, eyebrow, backLabel }: Props) {
  return (
    <article className="wrap page">
      <header className={styles.head}>
        <p className="eyebrow">{eyebrow}</p>
        <h1 className={styles.title}>{post.title}</h1>
        <p className={styles.date}>
          <time dateTime={post.date}>{formatDate(post.date)}</time>
        </p>
      </header>
      <div className={styles.body} dangerouslySetInnerHTML={{ __html: html }} />
      <p>
        <Link prefetch={false} href="/writing" className="more">
          {backLabel} <span aria-hidden="true">→</span>
        </Link>
      </p>
    </article>
  );
}
