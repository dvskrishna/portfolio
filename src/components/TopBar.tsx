'use client';

import Link from 'next/link';
import { useSelectedLayoutSegment } from 'next/navigation';
import { routeFor } from '@/lib/routes';
import styles from './TopBar.module.css';

type Props = {
  name: string;
  nav: ReadonlyArray<{ id: string; label: string }>;
};

export function TopBar({ name, nav }: Props) {
  // The segment, not the pathname, so that an unknown URL marks nothing on server and client alike.
  const current = useSelectedLayoutSegment() ?? 'home';

  return (
    <header className={styles.top}>
      <div className={styles.bar}>
        <Link prefetch={false} href="/" className={styles.brand}>
          {name}
        </Link>
        <nav className={styles.nav} aria-label="Pages">
          {nav.map((item) => (
            <Link
              prefetch={false}
              key={item.id}
              href={routeFor(item.id)}
              className={styles.link}
              aria-current={item.id === current ? 'page' : undefined}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
