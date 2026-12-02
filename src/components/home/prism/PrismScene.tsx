'use client';

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import type { Content } from '@/content/schema';
import { prefersReducedMotion } from '@/lib/client-hooks';
import { DRAG_RADIANS_PER_PX, DRAG_THRESHOLD_PX } from '@/lib/prism-math';
import type { Prism } from './createPrism';
import styles from '../Home.module.css';

type Props = {
  principles: Content['principles'];
  active: number;
  /** A face chosen by dragging. */
  onSelect: (index: number) => void;
  /** The visitor has started to turn the prism by hand. */
  onDragStart: () => void;
  /** False while the scene is on the page but cannot be seen. Must not change between renders. */
  canRender: () => boolean;
  /** False while the scene is still fading in. Must not change between renders either. */
  fullyShown: () => boolean;
  hints: { choose: string; drag: string };
  /** Shown in place of the hint while scrolling turns the prism. */
  cue?: ReactNode;
};

/** Runs `then` once the browser has painted the page as it stands. Returns a cancel function. */
function afterPaint(then: () => void): () => void {
  let request = requestAnimationFrame(() => {
    request = requestAnimationFrame(then);
  });
  return () => cancelAnimationFrame(request);
}

const fontFamily = (variable: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(variable).trim() || 'Arial';

/**
 * The centre column. The large number and title are in the server's HTML and stay unless the
 * prism can be shown. Nothing here reports an error to the visitor.
 */
export function PrismScene({ principles, active, onSelect, onDragStart, canRender, fullyShown, hints, cue }: Props) {
  const [scene, setScene] = useState<'fallback' | 'prism'>('fallback');
  const viewport = useRef<HTMLDivElement>(null);
  const prism = useRef<Prism | null>(null);
  const latestActive = useRef(active);
  const drag = useRef<{ pointer: number; startX: number; moved: number } | null>(null);

  useEffect(() => {
    latestActive.current = active;
    prism.current?.setActive(active);
  }, [active]);

  useEffect(() => {
    let cancelled = false;
    const cancelPaintWait = afterPaint(async () => {
      // The context is made here, so that a failure is silent and three is not even downloaded.
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
      if (!context) return;
      try {
        const [{ createPrism }, { loadFaceFonts }] = await Promise.all([
          import('./createPrism'),
          import('./drawFaces'),
        ]);
        const fonts = { display: fontFamily('--font-archivo'), body: fontFamily('--font-hanken') };
        await loadFaceFonts(principles, fonts);
        if (cancelled) {
          context.getExtension('WEBGL_lose_context')?.loseContext();
          return;
        }
        prism.current = createPrism({
          container: viewport.current!,
          canvas,
          context,
          faces: principles,
          fonts,
          active: latestActive.current,
          reducedMotion: prefersReducedMotion,
          canRender,
          fullyShown,
          // Marked on the element so that the moment of the peek can be checked.
          onPeek: () => viewport.current?.setAttribute('data-peeked', ''),
          onContextLost: (lost) => setScene(lost ? 'fallback' : 'prism'),
        });
        setScene('prism');
      } catch {
        context.getExtension('WEBGL_lose_context')?.loseContext();
      }
    });
    return () => {
      cancelled = true;
      cancelPaintWait();
      prism.current?.dispose();
      prism.current = null;
    };
  }, [principles, canRender, fullyShown]);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!prism.current || event.button !== 0) return;
    drag.current = { pointer: event.pointerId, startX: event.clientX, moved: 0 };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event: PointerEvent) => {
    const current = drag.current;
    if (!current || current.pointer !== event.pointerId) return;
    const distance = event.clientX - current.startX;
    const wasDrag = current.moved > DRAG_THRESHOLD_PX;
    current.moved = Math.max(current.moved, Math.abs(distance));
    if (!wasDrag && current.moved > DRAG_THRESHOLD_PX) onDragStart();
    prism.current?.drag(distance * DRAG_RADIANS_PER_PX);
  };
  const onPointerEnd = (event: PointerEvent) => {
    const current = drag.current;
    if (!current || current.pointer !== event.pointerId || !prism.current) return;
    drag.current = null;
    const nearest = prism.current.release();
    if (current.moved > DRAG_THRESHOLD_PX) {
      prism.current.setActive(nearest);
      onSelect(nearest);
    } else {
      prism.current.setActive(latestActive.current);
    }
  };

  const showPrism = scene === 'prism';
  const principle = principles[active]!;

  return (
    <>
      <div
        ref={viewport}
        className={showPrism ? `${styles.viewport} ${styles.draggable}` : styles.viewport}
        data-testid="prism-viewport"
        role={showPrism ? 'img' : undefined}
        aria-label={
          showPrism
            ? 'Six principles on a rotating 3D prism. Use the numbered buttons to choose one.'
            : undefined
        }
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
      >
        {!showPrism && (
          <div className={styles.fallback} data-testid="prism-fallback">
            <p className={`big ${styles.fallbackNumber}`}>{principle.n}</p>
            <p className={`eyebrow ${styles.fallbackTitle}`}>{principle.title}</p>
          </div>
        )}
      </div>
      {cue ?? <p className={styles.hint}>{showPrism ? hints.drag : hints.choose}</p>}
    </>
  );
}
