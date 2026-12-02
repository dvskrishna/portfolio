export function clampSlide(index: number, count: number): number {
  return Math.max(0, Math.min(count - 1, index));
}

/** The slide nearest the deck's scroll position. */
export function nearestSlide(scrollLeft: number, width: number, count: number): number {
  if (width <= 0) return 0;
  return clampSlide(Math.round(scrollLeft / width), count);
}

/** The slide a `#<principle id>` names, or null when it names none. */
export function slideFromHash(hash: string, ids: readonly string[]): number | null {
  const index = ids.indexOf(hash.replace(/^#/, ''));
  return index < 0 ? null : index;
}
