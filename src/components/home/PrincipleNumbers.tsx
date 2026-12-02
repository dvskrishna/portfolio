import type { Content } from '@/content/schema';
import styles from './Home.module.css';

type Props = {
  principles: Content['principles'];
  active: number;
  /** Absent until script runs: the numbers are then plain links to the Principles page. */
  onSelect?: (index: number) => void;
};

export function PrincipleNumbers({ principles, active, onSelect }: Props) {
  return (
    <div className={styles.numbers}>
      {principles.map((principle, index) => {
        const label = `Principle ${principle.n}: ${principle.title}`;
        return onSelect ? (
          <button
            key={principle.id}
            type="button"
            aria-label={label}
            aria-current={index === active ? 'true' : undefined}
            onClick={() => onSelect(index)}
          >
            {principle.n}
          </button>
        ) : (
          <a key={principle.id} href={`/principles#${principle.id}`} aria-label={label}>
            {principle.n}
          </a>
        );
      })}
    </div>
  );
}
