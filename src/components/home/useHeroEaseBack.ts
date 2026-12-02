'use client';

import { useEffect, type RefObject } from 'react';
import { REDUCED_MOTION } from '@/lib/client-hooks';
import { PIN_QUERY } from '@/lib/pin';
import { easeBack } from '@/lib/transition';
import type { TransitionRefs } from './useHomeTransition';

/**
 * Stacked layout (phones and small windows): State 1 eases back as it scrolls away.
 * Off when pinned and with reduced motion.
 */
export function useHeroEaseBack(
  refs: TransitionRefs,
  hero: RefObject<HTMLDivElement | null>,
  pinned: boolean,
) {
  useEffect(() => {
    if (pinned || window.matchMedia(PIN_QUERY).matches) return;
    const intro = refs.intro.current!;
    const pin = refs.pin.current!;
    const motion = window.matchMedia(REDUCED_MOTION);

    const clear = () => {
      intro.removeAttribute('data-ease');
      intro.style.removeProperty('--ease-o');
      intro.style.removeProperty('--ease-s');
      if (intro.getAttribute('style') === '') intro.removeAttribute('style');
    };
    const apply = () => {
      if (motion.matches) return clear();
      // Measured on the untransformed parent, so that the scaling does not feed back into it.
      const gone = -pin.getBoundingClientRect().top / Math.max(1, hero.current!.offsetHeight);
      const { opacity, scale } = easeBack(gone);
      intro.setAttribute('data-ease', '');
      intro.style.setProperty('--ease-o', String(opacity));
      intro.style.setProperty('--ease-s', String(scale));
    };

    apply();
    window.addEventListener('scroll', apply, { passive: true });
    window.addEventListener('resize', apply);
    motion.addEventListener('change', apply);
    return () => {
      window.removeEventListener('scroll', apply);
      window.removeEventListener('resize', apply);
      motion.removeEventListener('change', apply);
      clear();
    };
  }, [refs, hero, pinned]);
}
