/** `[[keyword]]` markers must alternate open and close, and wrap some text. */
export function markersAreBalanced(text: string): boolean {
  let openedAt: number | null = null;
  for (const match of text.matchAll(/\[\[|\]\]/g)) {
    if (match[0] === '[[') {
      if (openedAt !== null) return false;
      openedAt = match.index + 2;
    } else {
      if (openedAt === null || text.slice(openedAt, match.index).trim() === '') return false;
      openedAt = null;
    }
  }
  return openedAt === null;
}

export function stripMarkers(text: string): string {
  return text.replace(/\[\[|\]\]/g, '');
}

export type Segment = { text: string; keyword: boolean };

/** Splits text on its (balanced) `[[ ]]` markers. */
export function parseMarkers(text: string): Segment[] {
  return text
    .split(/\[\[(.*?)\]\]/)
    .map((part, index) => ({ text: part, keyword: index % 2 === 1 }))
    .filter((segment) => segment.text !== '');
}
