import type { Content } from '@/content/schema';

export type FaqEntry = Content['faq'][number];

/**
 * Step 1. The question is lower-cased and each entry scores one point for every keyword found in
 * it as a substring. The highest score wins; a tie goes to the entry earlier in the file.
 */
export function matchFaq(question: string, faq: ReadonlyArray<FaqEntry>): FaqEntry | null {
  const asked = question.toLowerCase();
  let best: FaqEntry | null = null;
  let bestScore = 0;
  for (const entry of faq) {
    const score = entry.keywords.filter((keyword) => asked.includes(keyword)).length;
    if (score > bestScore) {
      best = entry;
      bestScore = score;
    }
  }
  return best;
}

/** The prepared questions with the one for the active principle first. */
export function orderedFaq(faq: ReadonlyArray<FaqEntry>, firstId: string | null): FaqEntry[] {
  return [...faq].sort((a, b) => Number(b.id === firstId) - Number(a.id === firstId));
}
