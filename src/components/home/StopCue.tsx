import type { Content } from '@/content/schema';
import styles from './Home.module.css';

type Props = {
  ui: Content['site']['ui'];
  active: number;
  count: number;
  pinned: boolean;
  onSkip: () => void;
};

/** Says that scrolling turns the prism, how far along it is, and how to leave. */
export function StopCue({ ui, active, count, pinned, onSkip }: Props) {
  const cue = active === count - 1 ? ui.continueCue : pinned ? ui.scrollCue : ui.swipeCue;

  return (
    <div className={styles.cue}>
      <p>
        <strong>
          {active + 1} {ui.stepOf} {count}
        </strong>{' '}
        · {cue} <span className={styles.cueArrow} aria-hidden="true" />
      </p>
      <button type="button" className={styles.skip} onClick={onSkip}>
        {ui.skipToJourney}
      </button>
    </div>
  );
}
