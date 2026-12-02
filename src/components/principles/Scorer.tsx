'use client';

import { useId, useState } from 'react';
import type { Content } from '@/content/schema';
import { TRADEOFF_DEFAULTS, tradeoffVerdict, type TradeoffInput } from '@/lib/tools';
import styles from './Principles.module.css';

const sliders = ['value', 'build', 'run', 'wrong'] as const satisfies Array<keyof TradeoffInput>;

export function Scorer({ text }: { text: Content['site']['tools']['tradeoff'] }) {
  const id = useId();
  const [values, setValues] = useState(TRADEOFF_DEFAULTS);
  const verdict = text.verdicts[tradeoffVerdict(values)];

  return (
    <>
      <div className={styles.fields}>
        {sliders.map((name) => (
          <div key={name} className={styles.field}>
            <div className={styles.fieldHead}>
              <label htmlFor={`${id}-${name}`}>{text.sliders[name]}</label>
              <span aria-hidden="true">{values[name]}</span>
            </div>
            <input
              id={`${id}-${name}`}
              type="range"
              min={1}
              max={5}
              step={1}
              value={values[name]}
              // Otherwise the browser may restore a position the verdict does not match.
              autoComplete="off"
              onChange={(event) => setValues({ ...values, [name]: Number(event.target.value) })}
            />
          </div>
        ))}
      </div>
      <div className={styles.verdict} aria-live="polite">
        <p className={`eyebrow ${styles.verdictLabel}`}>{text.verdictLabel}</p>
        <p className={styles.verdictHeading}>{verdict.heading}</p>
        <p className={styles.verdictSentence}>{verdict.sentence}</p>
      </div>
    </>
  );
}
