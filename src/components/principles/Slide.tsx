'use client';

import { useRef, useState, type AnimationEvent, type KeyboardEvent } from 'react';
import { KeywordText } from '@/components/KeywordText';
import type { Content } from '@/content/schema';
import { useSeenOnce } from '@/lib/client-hooks';
import { Calculator } from './Calculator';
import styles from './Principles.module.css';
import { Scorer } from './Scorer';

type Props = {
  principle: Content['principles'][number];
  ui: Content['site']['ui'];
  tools: Content['site']['tools'];
  /** Another slide is the current one. */
  offScreen: boolean;
  /** This is the current slide and the deck has stopped. */
  atRest: boolean;
};

type Tab = 'story' | 'method' | 'tool';

export function Slide({ principle, ui, tools, offScreen, atRest }: Props) {
  const tabs: Array<{ id: Tab; label: string }> = [
    { id: 'method', label: ui.methodTab },
    { id: 'story', label: ui.storyTab },
    ...(principle.toolName ? [{ id: 'tool' as const, label: principle.toolName }] : []),
  ];
  // Method is open when the page opens; the story is shown when it is chosen.
  const [tab, setTab] = useState<Tab>('method');
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);

  // The keywords zoom once: the first time the story is shown and seen at rest.
  const [storyRef, seen] = useSeenOnce<HTMLParagraphElement>(atRest && tab === 'story');
  // Taken off afterwards, because showing a hidden panel again would restart the animation.
  const [played, setPlayed] = useState(false);

  const select = (next: Tab) => {
    if (seen && next !== 'story') setPlayed(true);
    setTab(next);
  };

  const onTabKey = (event: KeyboardEvent, index: number) => {
    const target = {
      ArrowRight: index + 1,
      ArrowLeft: index - 1,
      Home: 0,
      End: tabs.length - 1,
    }[event.key];
    if (target === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
    // Also tells the deck to leave this arrow key alone.
    event.preventDefault();
    const next = (target + tabs.length) % tabs.length;
    select(tabs[next]!.id);
    buttons.current[next]!.focus();
  };

  const onZoomEnd = (event: AnimationEvent<HTMLParagraphElement>) => {
    const words = event.currentTarget.querySelectorAll('.kw');
    if (event.target === words[words.length - 1]) setPlayed(true);
  };

  const panel = (id: Tab, focusable: boolean) => ({
    id: `${principle.id}-panel-${id}`,
    role: 'tabpanel',
    'aria-labelledby': `${principle.id}-tab-${id}`,
    className: styles.panel,
    'data-selected': tab === id,
    // A panel with nothing to focus is focusable itself, so Tab reaches its text.
    tabIndex: focusable ? 0 : undefined,
  });

  return (
    <article id={principle.id} className={styles.slide} aria-labelledby={`${principle.id}-title`}>
      <div>
        <p className={`big ${styles.number}`} aria-hidden="true">
          {principle.n}
        </p>
        <p className="eyebrow">{principle.area}</p>
        <h2 id={`${principle.id}-title`} className={styles.title}>
          {principle.title}
        </h2>
        <p className={styles.belief}>{principle.belief}</p>
        {principle.stat !== null && (
          <div className={styles.result}>
            <p className={`big ${styles.stat}`}>{principle.stat}</p>
            <p className={styles.caption}>{principle.statCaption}</p>
          </div>
        )}
      </div>
      {/* Off screen, its controls are out of the Tab order; otherwise Tab would drag the deck to
          them. The title and result stay readable to screen readers and page search. */}
      <div className={styles.detail} inert={offScreen}>
        <div className={styles.tabs} role="tablist" aria-labelledby={`${principle.id}-title`}>
          {tabs.map(({ id, label }, index) => (
            <button
              key={id}
              ref={(element) => {
                buttons.current[index] = element;
              }}
              type="button"
              role="tab"
              id={`${principle.id}-tab-${id}`}
              aria-selected={tab === id}
              aria-controls={`${principle.id}-panel-${id}`}
              tabIndex={tab === id ? 0 : -1}
              onClick={() => select(id)}
              onKeyDown={(event) => onTabKey(event, index)}
            >
              {label}
            </button>
          ))}
        </div>
        {/* In the same order as the tabs, so that without script the method is read first. */}
        <div {...panel('method', true)}>
          <ol className={styles.steps}>
            {principle.steps.map((stepText) => (
              <li key={stepText}>
                <span>{stepText}</span>
              </li>
            ))}
          </ol>
        </div>
        <div {...panel('story', true)}>
          <p
            ref={storyRef}
            className={`${styles.story} ${seen && !played ? 'kw-play' : ''}`}
            onAnimationEnd={onZoomEnd}
          >
            <KeywordText text={principle.story} />
          </p>
          <p className={styles.outcome}>{principle.outcome}</p>
        </div>
        {principle.tool && (
          <div {...panel('tool', false)} data-tool="">
            {principle.tool === 'tradeoff' ? (
              <Scorer text={tools.tradeoff} />
            ) : (
              <Calculator text={tools.qualityCost} />
            )}
          </div>
        )}
      </div>
    </article>
  );
}
