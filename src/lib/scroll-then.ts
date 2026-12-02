/**
 * Scrolls the page to `top` and calls `onArrive` once it gets there. If the visitor takes over
 * the scroll first, `onArrive` is not called. `onEnd` is called either way.
 * Returns a function that cancels.
 */
export function scrollThen(
  top: number,
  instant: boolean,
  onArrive: () => void,
  onEnd: () => void = () => {},
): () => void {
  const target = Math.max(
    0,
    Math.min(top, document.documentElement.scrollHeight - window.innerHeight),
  );
  const takeOver = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;
  let done = false;
  let fallback = 0;

  const cancel = () => {
    if (done) return;
    done = true;
    window.clearTimeout(fallback);
    window.removeEventListener('scroll', check);
    for (const type of takeOver) window.removeEventListener(type, cancel);
    onEnd();
  };
  const arrive = () => {
    if (done) return;
    cancel();
    onArrive();
  };
  function check() {
    if (Math.abs(window.scrollY - target) <= 2) arrive();
  }

  window.addEventListener('scroll', check, { passive: true });
  for (const type of takeOver) window.addEventListener(type, cancel, { passive: true });
  // In case no scroll event reports the final position. Short of the target, give up instead.
  fallback = window.setTimeout(() => {
    check();
    cancel();
  }, 3000);
  window.scrollTo({ top: target, behavior: instant ? 'instant' : 'smooth' });
  check();

  return cancel;
}
