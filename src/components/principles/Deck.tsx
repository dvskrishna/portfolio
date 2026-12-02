'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, type MouseEvent } from 'react';
import { InlineScript } from '@/components/InlineScript';
import type { Content } from '@/content/schema';
import { setAskPrinciple } from '@/lib/ask/context';
import styles from './Principles.module.css';
import { Slide } from './Slide';
import { useDeck } from './useDeck';

type Props = {
  principles: Content['principles'];
  ui: Content['site']['ui'];
  tools: Content['site']['tools'];
};

/**
 * Switches on the tabs and arrows before the first paint, so the page does not jump when React
 * arrives. If it has not arrived after 5 seconds, everything is shown again.
 */
const enhanceScript = `(function(){var d=document.currentScript.parentElement;d.setAttribute('data-js','');setTimeout(function(){if(!d.hasAttribute('data-ready'))d.removeAttribute('data-js')},5000)})()`;

export function Deck({ principles, ui, tools }: Props) {
  const ids = useMemo(() => principles.map((principle) => principle.id), [principles]);
  const { deckRef, current, moving, ready, goTo, step } = useDeck(ids);
  // The Ask button follows the slide on show.
  useEffect(() => {
    setAskPrinciple(current);
    return () => setAskPrinciple(null);
  }, [current]);

  const rootRef = useRef<HTMLDivElement>(null);
  // The attributes are set here and by the inline script, never by React's render.
  useLayoutEffect(() => {
    rootRef.current!.setAttribute('data-js', '');
    rootRef.current!.setAttribute('data-ready', '');
  }, []);

  const open = (index: number) => (event: MouseEvent) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    goTo(index);
  };

  const first = current === 0;
  const last = current === principles.length - 1;

  return (
    // The inline script adds an attribute here before React starts.
    <div ref={rootRef} suppressHydrationWarning>
      <InlineScript html={enhanceScript} />
      <div className={styles.controls}>
        {/* Links, so they still reach their slide without script. */}
        <nav className={styles.numbers} aria-label="Principles">
          {principles.map((principle, index) => (
            <a
              key={principle.id}
              href={`#${principle.id}`}
              aria-label={`Principle ${principle.n}: ${principle.title}`}
              aria-current={index === current ? 'true' : undefined}
              onClick={open(index)}
            >
              {principle.n}
            </a>
          ))}
        </nav>
        <p className={styles.swipeHint}>{ui.slideSwipeHint}</p>
        {/* aria-disabled, not disabled: a button that loses focus when it greys out strands the keyboard. */}
        <div className={styles.arrows}>
          <button
            type="button"
            aria-label="Previous principle"
            aria-disabled={first}
            onClick={() => step(-1)}
          >
            ←
          </button>
          <button
            type="button"
            aria-label="Next principle"
            aria-disabled={last}
            onClick={() => step(1)}
          >
            →
          </button>
        </div>
      </div>
      <div
        ref={deckRef}
        className={styles.deck}
        tabIndex={0}
        role="group"
        aria-label="Six principles"
        data-testid="deck"
      >
        {principles.map((principle, index) => (
          <Slide
            key={principle.id}
            principle={principle}
            ui={ui}
            tools={tools}
            offScreen={ready && index !== current}
            atRest={ready && !moving && index === current}
          />
        ))}
      </div>
    </div>
  );
}
