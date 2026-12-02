'use client';

import { useId, useState } from 'react';
import type { Content } from '@/content/schema';
import {
  amount,
  CONSEQUENCES,
  COST_DEFAULTS,
  qualityCost,
  wholeDollars,
  type Consequence,
} from '@/lib/tools';
import styles from './Principles.module.css';

const numbers = [
  { name: 'tasks', label: 'tasksLabel', step: 100 },
  { name: 'tokens', label: 'tokensLabel', step: 1000 },
  { name: 'price', label: 'priceLabel', step: 0.5 },
] as const;

export function Calculator({ text }: { text: Content['site']['tools']['qualityCost'] }) {
  const id = useId();
  const [fields, setFields] = useState(COST_DEFAULTS);
  const design = text.options[fields.consequence];
  const cost = qualityCost(amount(fields.tasks), amount(fields.tokens), amount(fields.price));

  return (
    <>
      <div className={styles.fields}>
        <div className={styles.field}>
          <label htmlFor={`${id}-consequence`}>{text.questionLabel}</label>
          <select
            id={`${id}-consequence`}
            value={fields.consequence}
            autoComplete="off"
            // A closed list leaves these keys to the browser, which would scroll the deck.
            onKeyDown={(event) => {
              if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') event.preventDefault();
            }}
            onChange={(event) =>
              setFields({ ...fields, consequence: event.target.value as Consequence })
            }
          >
            {CONSEQUENCES.map((key) => (
              <option key={key} value={key}>
                {text.options[key].label}
              </option>
            ))}
          </select>
        </div>
        {numbers.map(({ name, label, step }) => (
          <div key={name} className={styles.field}>
            <label htmlFor={`${id}-${name}`}>{text[label]}</label>
            <input
              id={`${id}-${name}`}
              type="number"
              inputMode="decimal"
              min={0}
              step={step}
              value={fields[name]}
              autoComplete="off"
              onChange={(event) => setFields({ ...fields, [name]: event.target.value })}
            />
          </div>
        ))}
      </div>
      <div className={styles.verdict} aria-live="polite">
        <p className={`eyebrow ${styles.verdictLabel}`}>{text.resultLabel}</p>
        <p className={styles.verdictHeading}>{design.heading}</p>
        <p className={styles.verdictSentence}>{design.sentence}</p>
      </div>
      <dl className={styles.costs} aria-live="polite">
        {(['now', 'cut', 'saved'] as const).map((key) => (
          <div key={key}>
            <dt>{text[`${key}Label`]}</dt>
            <dd className="big">{wholeDollars(cost[key])}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
