import MiniSearch from 'minisearch';
import type { AskRecord } from './records';

/** Longest snippet, in characters. */
export const SNIPPET_MAX = 240;

const STOP_WORDS = new Set(
  (
    'a an and are as at be been but by can could did do does for from had has have how i if in ' +
    'into is it its me my of on or our so than that the their them then there these they this ' +
    'those to us was we were what when where which who whom why will with would you your yours ' +
    'about tell please much many any some'
  ).split(' '),
);

/** The same treatment for what is indexed and what is asked: lower case, no filler, no plurals. */
export function normaliseTerm(raw: string): string | null {
  const term = raw.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
  if (!term || STOP_WORDS.has(term)) return null;
  return term.length > 3 && term.endsWith('s') && !term.endsWith('ss') ? term.slice(0, -1) : term;
}

const TOKENS = /[\n\r\p{Z}\p{P}]+/u;
const termsOf = (text: string) => [
  ...new Set(text.split(TOKENS).map(normaliseTerm).filter((term): term is string => term !== null)),
];

export type AskMatch = { record: AskRecord; snippet: string };

/**
 * The sentence that best fits the question, with the next one if that fits it too and both stay
 * within `SNIPPET_MAX` characters. Always whole sentences.
 */
export function snippetFor(record: AskRecord, wanted: ReadonlyArray<string>): string {
  const scored = record.sentences.map((sentence, index) => {
    const have = termsOf(sentence);
    const score = wanted.filter((term) => have.some((word) => covers(word, term))).length;
    return { sentence, index, score };
  });
  const best = scored.reduce((a, b) => (b.score > a.score ? b : a));
  const next = scored[best.index + 1];
  return next && next.score > 0 && `${best.sentence} ${next.sentence}`.length <= SNIPPET_MAX
    ? `${best.sentence} ${next.sentence}`
    : best.sentence;
}

/** An indexed word answers a question word when it is the same, or starts with it (4+ letters). */
function covers(indexed: string, asked: string): boolean {
  return indexed === asked || (asked.length >= 4 && indexed.startsWith(asked));
}

/**
 * Step 2. A record answers only if it has most of the words that carry meaning in the question:
 * more than half of them. Sorting by score alone would drift as posts are added.
 */
export function createSearch(records: ReadonlyArray<AskRecord>) {
  const engine = new MiniSearch<{ id: string; title: string; text: string }>({
    fields: ['title', 'text'],
    storeFields: ['id'],
    tokenize: (text) => text.split(TOKENS),
    processTerm: normaliseTerm,
    searchOptions: { prefix: (term) => term.length >= 4, fuzzy: false, combineWith: 'OR', boost: { title: 2 } },
  });
  engine.addAll(records.map((record) => ({ id: record.id, title: record.title, text: record.sentences.join(' ') })));
  const byId = new Map(records.map((record) => [record.id, record]));

  return {
    search(question: string): AskMatch | null {
      const wanted = termsOf(question);
      if (wanted.length === 0) return null;
      const hit = engine
        .search(question)
        .map((result) => {
          const indexed = Object.keys(result.match);
          const found = wanted.filter((term) => indexed.some((word) => covers(word, term))).length;
          return { result, found };
        })
        .find(({ found }) => found * 2 > wanted.length);
      if (!hit) return null;
      const record = byId.get(String(hit.result.id))!;
      return { record, snippet: snippetFor(record, wanted) };
    },
  };
}
