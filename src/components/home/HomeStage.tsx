'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { InlineScript } from '@/components/InlineScript';
import type { Content } from '@/content/schema';
import { setAskPrinciple } from '@/lib/ask/context';
import { prefersReducedMotion, useMediaQuery, useMounted } from '@/lib/client-hooks';
import { shortcutBlocked } from '@/lib/keys';
import { PIN_QUERY } from '@/lib/pin';
import { scrollThen } from '@/lib/scroll-then';
import portrait from '../../../assets/avatar-original.png';
import { Headline } from './Headline';
import styles from './Home.module.css';
import { PrincipleNumbers } from './PrincipleNumbers';
import { PathLine } from './PathLine';
import { PhoneMore } from './PhoneMore';
import { PrinciplePanel } from './PrinciplePanel';
import { PrismScene } from './prism/PrismScene';
import { useHeroEaseBack } from './useHeroEaseBack';
import { useHomeTransition, type TransitionRefs } from './useHomeTransition';
import { pinScript } from './pinScript';
import { StopCue } from './StopCue';
import { useStops } from './useStops';
import { useTour } from './useTour';

type Props = {
  site: Content['site'];
  principles: Content['principles'];
};

const heroLinks = { principles: '/principles', tour: '#stage', about: '/about#contact' } as const;

export function HomeStage({ site, principles }: Props) {
  const mounted = useMounted();
  const { active, touring, run, choose, start, stop } = useTour(principles.length);
  const principle = principles[active]!;
  // The Ask button follows the principle on show.
  useEffect(() => {
    setAskPrinciple(active);
    return () => setAskPrinciple(null);
  }, [active]);
  const tourLabel = site.heroButtons.find((button) => button.action === 'tour')!.label;

  const pinned = useMediaQuery(PIN_QUERY);
  const introRef = useRef<HTMLDivElement>(null);
  // The attribute is set here and by the inline script, never by React's render.
  useLayoutEffect(() => {
    introRef.current!.toggleAttribute('data-pin', window.matchMedia(PIN_QUERY).matches);
  }, [pinned]);

  const pinRef = useRef<HTMLDivElement>(null);
  const fromPortrait = useRef<HTMLDivElement>(null);
  const fromHeadline = useRef<HTMLDivElement>(null);
  const fromPitch = useRef<HTMLDivElement>(null);
  const toPortrait = useRef<HTMLDivElement>(null);
  const toHeadline = useRef<HTMLDivElement>(null);
  const toPitch = useRef<HTMLDivElement>(null);
  const refs = useMemo<TransitionRefs>(
    () => ({
      intro: introRef,
      pin: pinRef,
      from: { portrait: fromPortrait, headline: fromHeadline, pitch: fromPitch },
      to: { portrait: toPortrait, headline: toHeadline, pitch: toPitch },
    }),
    [],
  );
  const heroRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const markersRef = useRef<HTMLDivElement>(null);
  // Before the transition, whose scroll distance depends on whether there are stops.
  const { steps, holding, moving, release } = useStops({
    intro: introRef,
    hero: heroRef,
    stage: stageRef,
    markers: markersRef,
    pinned,
    count: principles.length,
    active,
    onScrolledTo: choose,
  });
  const phoneStops = steps && !pinned;
  const { progress, stageShown, goTo } = useHomeTransition(refs, pinned);

  /** Leaves the stops for the Journey strip. */
  const skip = () => {
    release();
    const journey = document.getElementById('journey-strip')!;
    const offset = parseFloat(getComputedStyle(introRef.current!).getPropertyValue('--bar'));
    window.scrollTo({
      top: journey.getBoundingClientRect().top + window.scrollY - offset,
      behavior: 'instant',
    });
    journey.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
  };
  // Pinned, the scene is not drawn until State 2 is on its way in.
  const canRenderPrism = useCallback(
    () => !window.matchMedia(PIN_QUERY).matches || progress.current >= 0.3,
    [progress],
  );
  const prismFullyShown = useCallback(
    () => !window.matchMedia(PIN_QUERY).matches || progress.current >= 0.999,
    [progress],
  );
  useHeroEaseBack(refs, heroRef, pinned);

  // True when this mount came from moving around the site, not from loading the page.
  const [cameFromAnotherPage] = useState(mounted);
  // Whether this visit began with a screen that always starts at the top: pinned, or with stops.
  const [startedAtOpening] = useState(pinned || steps);
  useLayoutEffect(() => {
    if (cameFromAnotherPage && startedAtOpening && !window.location.hash) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [cameFromAnotherPage, startedAtOpening]);
  // The browser would otherwise restore the old position after the line above, on Back. The setting
  // belongs to the history entry, so it covers Home's entry and no other page's.
  useEffect(() => {
    if (!pinned && !steps) return;
    window.history.scrollRestoration = 'manual';
    return () => {
      window.history.scrollRestoration = 'auto';
    };
  }, [pinned, steps]);

  const cancelScroll = useRef<() => void>(undefined);
  useEffect(() => () => cancelScroll.current?.(), []);

  /** The hero's tour button: go to State 2, then start the tour on arrival. */
  const tourFromHero = (event: MouseEvent) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    cancelScroll.current?.();
    stop();
    if (pinned) {
      goTo(1, start);
      return;
    }
    const stage = stageRef.current!;
    const top = stage.getBoundingClientRect().top + window.scrollY - parseFloat(getComputedStyle(stage).scrollMarginTop);
    cancelScroll.current = scrollThen(top, prefersReducedMotion(), start);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
      if (!step || event.shiftKey || shortcutBlocked(event)) return;
      choose(active + step);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, choose]);

  return (
    // The inline script adds an attribute here before React starts.
    <div ref={introRef} className={styles.intro} suppressHydrationWarning>
      <InlineScript html={pinScript} />
      <div ref={pinRef} className={styles.pin}>
        {/* State 1: the opening. Without script it is simply the first block. */}
        <div ref={heroRef} className={styles.heroLayer}>
          <div className={styles.heroTop}>
            <div className={styles.heroText}>
              <p className={`eyebrow ${styles.heroEyebrow}`}>{site.heroEyebrow}</p>
              {pinned && (
                <div ref={fromHeadline} className={`${styles.ghost} ${styles.headline}`} aria-hidden="true">
                  <Headline lines={site.headlineLines} accent={site.headlineAccentWord} />
                </div>
              )}
              <h1 className={`${styles.headline} ${styles.travelHeadline}`}>
                <Headline lines={site.headlineLines} accent={site.headlineAccentWord} />
              </h1>
              {pinned && (
                <div ref={fromPitch} className={`${styles.ghost} ${styles.pitch}`} aria-hidden="true">
                  {site.pitch}
                </div>
              )}
              <p className={`${styles.pitch} ${styles.travelPitch}`}>{site.pitch}</p>
              <div className={styles.heroButtons}>
                {site.heroButtons.map((button, index) => {
                  const className =
                    index === 0 ? `${styles.heroButton} ${styles.filled}` : styles.heroButton;
                  return button.action === 'tour' ? (
                    <a
                      key={button.action}
                      href={heroLinks.tour}
                      data-tour="hero"
                      className={className}
                      onClick={tourFromHero}
                    >
                      <span className={styles.playIcon} aria-hidden="true" />
                      {button.label}
                    </a>
                  ) : (
                    <Link prefetch={false} key={button.action} href={heroLinks[button.action]} className={className}>
                      {button.label}
                    </Link>
                  );
                })}
              </div>
            </div>
            {pinned && (
              <div ref={fromPortrait} className={`${styles.ghost} ${styles.portrait}`} aria-hidden="true" />
            )}
            <div data-portrait className={`${styles.portrait} ${styles.travelPortrait}`}>
              <Image
                src={portrait}
                alt={`Illustrated portrait of ${site.name}`}
                // The square source is cropped to fill a tall box, so its height sets the size needed.
                sizes="(min-width: 1000px) and (min-height: 620px) 75vh, 90vw"
                preload
              />
            </div>
          </div>
          <ul className={styles.band}>
            {site.glance.map((item) => (
              <li key={item.stat}>
                <span className={`big ${styles.bandStat}`}>{item.stat}</span>
                <p>{item.caption}</p>
              </li>
            ))}
          </ul>
        </div>

        {/* State 2: the stage. */}
        <div id="stage" ref={stageRef} className={styles.stageLayer}>
          <div className={styles.stage}>
            <div className={styles.identity}>
              {pinned && (
                <>
                  <div ref={toPortrait} className={`${styles.ghost} ${styles.landPortrait}`} aria-hidden="true" />
                  <div ref={toHeadline} className={`${styles.ghost} ${styles.headline} ${styles.landHeadline}`} aria-hidden="true">
                    <Headline lines={site.headlineLines} accent={site.headlineAccentWord} />
                  </div>
                  <div ref={toPitch} className={`${styles.ghost} ${styles.pitch} ${styles.landPitch}`} aria-hidden="true">
                    {site.pitch}
                  </div>
                </>
              )}
              <PathLine words={site.path} />
              <p className={styles.facts}>{site.factsLine}</p>
            </div>

            <div className={styles.scene}>
              <PrismScene
                principles={principles}
                active={active}
                onSelect={choose}
                onDragStart={stop}
                canRender={canRenderPrism}
                fullyShown={prismFullyShown}
                hints={{ choose: site.ui.chooseHint, drag: site.ui.dragHint }}
                cue={
                  holding ? (
                    <StopCue
                      ui={site.ui}
                      active={active}
                      count={principles.length}
                      pinned={pinned}
                      onSkip={skip}
                    />
                  ) : undefined
                }
              />
              <div className={styles.controls}>
                <PrincipleNumbers
                  principles={principles}
                  active={active}
                  onSelect={mounted ? choose : undefined}
                />
                {mounted && (
                  <button
                    type="button"
                    data-tour="stage"
                    className={`${styles.stageButton} ${styles.filled}`}
                    onClick={touring ? stop : start}
                  >
                    <span className={touring ? styles.stopIcon : styles.playIcon} aria-hidden="true" />
                    {touring ? site.ui.tourStop : tourLabel}
                  </button>
                )}
              </div>
              <div className={styles.tourBar} aria-hidden="true">
                {touring && (
                  <i
                    key={run}
                    style={{ '--stepped': (active + 1) / principles.length } as CSSProperties}
                  />
                )}
              </div>
            </div>

            <PrinciplePanel
              principle={principle}
              storyLinkLabel={site.ui.storyLink}
              onShow={!pinned || stageShown}
              compact={phoneStops}
              moving={moving}
            />
          </div>
        </div>
        {phoneStops && <PhoneMore site={site} principle={principle} />}
      </div>
      {/* Where the page comes to rest while there are stops. */}
      <div ref={markersRef} className={styles.stops} aria-hidden="true">
        {Array.from({ length: principles.length + 2 }, (_, index) => (
          <i key={index} style={{ '--k': index } as CSSProperties} />
        ))}
      </div>
    </div>
  );
}
