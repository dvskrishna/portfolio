import type { Content } from '@/content/schema';

type Ask = Content['site']['ask'];

const PAGE_PROMPTS = ['journey', 'writing', 'projects', 'about'] as const;

/** Where the Ask button is: a page that shows principles, a page with its own prompt, or other. */
export function askPlace(pathname: string): 'principles' | (typeof PAGE_PROMPTS)[number] | 'other' {
  const first = pathname.split('/')[1] ?? '';
  if (first === '' || first === 'principles') return 'principles';
  return (PAGE_PROMPTS as readonly string[]).includes(first)
    ? (first as (typeof PAGE_PROMPTS)[number])
    : 'other';
}

/**
 * The words in the bubble. On Home and Principles, the active principle's prompt (the first before
 * script says otherwise); on the other pages the page's own; anywhere else the default.
 */
export function bubbleText(
  pathname: string,
  active: number | null,
  principles: ReadonlyArray<{ askPrompt: string }>,
  ask: Ask,
): string {
  const place = askPlace(pathname);
  if (place === 'principles') return principles[active ?? 0]!.askPrompt;
  if (place === 'other') return ask.defaultPrompt;
  return ask.pagePrompts[place];
}
