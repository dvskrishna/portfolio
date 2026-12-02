// The prism's rotation, drag and text fitting as pure functions. Values: the reference draft.

export const FACE_ANGLE = Math.PI / 3;
/** Radians of turn per pixel dragged. */
export const DRAG_RADIANS_PER_PX = 0.011;
/** A pointer must move this far before it counts as a drag. */
export const DRAG_THRESHOLD_PX = 6;
/** How long a turn takes, at any screen refresh rate. */
export const TURN_MS = 900;

/** The rotation that puts face `index` at the front, reached the short way round from `current`. */
export function rotationFor(index: number, current: number): number {
  let target = -(index + 0.5) * FACE_ANGLE;
  while (target - current > Math.PI) target -= 2 * Math.PI;
  while (target - current < -Math.PI) target += 2 * Math.PI;
  return target;
}

/** The face nearest the front at `rotation`. */
export function faceAt(rotation: number, count = 6): number {
  const index = Math.round(-rotation / FACE_ANGLE - 0.5);
  return ((index % count) + count) % count;
}

/** Shrinks a font size in steps until the measured text fits, but not below `min`. */
export function fitFontSize(
  widthAt: (size: number) => number,
  maxWidth: number,
  start: number,
  min: number,
  step = 4,
): number {
  let size = start;
  while (widthAt(size) > maxWidth && size > min) size -= step;
  return size;
}

/** Greedy word wrap, given a way to measure a line. */
export function wrapLines(text: string, widthOf: (line: string) => number, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const longer = line ? `${line} ${word}` : word;
    if (line && widthOf(longer) > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = longer;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * Portrait tilt in degrees, from where the pointer is relative to the portrait's centre as a
 * share of the window.
 */
export function tiltFor(
  pointer: { x: number; y: number },
  portrait: { x: number; y: number; width: number; height: number },
  viewport: { width: number; height: number },
): { rotateX: number; rotateY: number } {
  const dx = (pointer.x - (portrait.x + portrait.width / 2)) / viewport.width;
  const dy = (pointer.y - (portrait.y + portrait.height / 2)) / viewport.height;
  return { rotateX: -dy * 26, rotateY: dx * 26 };
}

/** The rotation `elapsed` milliseconds into a turn, easing in and out. */
export function turnAt(from: number, to: number, elapsed: number): number {
  const t = Math.min(1, Math.max(0, elapsed / TURN_MS));
  const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  return from + (to - from) * eased;
}

/**
 * How far back the camera stands: close enough for a large prism, and further when the scene is
 * narrow, so that the side faces stay in view.
 */
export function cameraDistance(aspect: number): number {
  return Math.max(4.58, 3.93 / aspect);
}

/** The one small turn and back that shows the prism can move. */
export const PEEK_MS = 1400;
export function peekAt(elapsed: number): number {
  if (elapsed <= 0 || elapsed >= PEEK_MS) return 0;
  return -0.3 * Math.sin((elapsed / PEEK_MS) * Math.PI);
}
