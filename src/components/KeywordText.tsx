import type { CSSProperties } from 'react';
import { parseMarkers } from '@/content/markers';

/**
 * Story text with its keywords marked. They zoom one after another once the surrounding
 * element has the `kw-play` class; the animation itself is in tokens.css.
 */
export function KeywordText({ text }: { text: string }) {
  // The count of keywords before each segment sets its turn.
  const segments = parseMarkers(text);
  return segments.map((segment, index) => {
    if (!segment.keyword) return segment.text;
    const turn = segments.slice(0, index).filter((s) => s.keyword).length;
    return (
      <span key={index} className="kw" style={{ '--turn': turn } as CSSProperties}>
        {segment.text}
      </span>
    );
  });
}
