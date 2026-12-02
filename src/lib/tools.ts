// The logic of the two Principles tools. The rules are the tables in docs/site-spec.md.
// These return keys; the wording is in content/site.json.

export type TradeoffInput = { value: number; build: number; run: number; wrong: number };
export type Verdict = 'kill' | 'scaleBack' | 'personInLoop' | 'cheaperRoute' | 'build';

export const TRADEOFF_DEFAULTS: TradeoffInput = { value: 3, build: 3, run: 2, wrong: 4 };

/** The conditions are tested in this order; the first that holds wins. */
export function tradeoffVerdict({ value, build, run, wrong }: TradeoffInput): Verdict {
  const net = value - (build + run) / 2;
  if (net <= 0 && value <= 3) return 'kill';
  if (wrong >= 4 && value <= 3) return 'scaleBack';
  if (wrong >= 4) return 'personInLoop';
  if (net <= 0) return 'cheaperRoute';
  return 'build';
}

export type Consequence = 'retry' | 'fix' | 'harm';

export const CONSEQUENCES: readonly Consequence[] = ['retry', 'fix', 'harm'];

/** As the fields start: the numbers are held as typed. */
export const COST_DEFAULTS: {
  consequence: Consequence;
  tasks: string;
  tokens: string;
  price: string;
} = { consequence: 'fix', tasks: '10000', tokens: '150000', price: '3' };

/** Token use after the cut, as a share of the use before it: about 40K of about 150K. */
const AFTER_CUT = 40 / 150;

/** A number field's value. Empty, negative and unusable input count as 0. */
export function amount(typed: string): number {
  const value = Number(typed);
  return Number.isFinite(value) && value > 0 ? value : 0;
}

/** Monthly cost in US dollars: as entered, with the context cut, and the difference. */
export function qualityCost(tasks: number, tokens: number, price: number) {
  const entered = (tasks * tokens * price) / 1_000_000;
  const now = Number.isFinite(entered) ? entered : 0;
  const cut = now * AFTER_CUT;
  return { now, cut, saved: now - cut };
}

export function wholeDollars(value: number): string {
  return `$${Math.round(value).toLocaleString('en-US')}`;
}
