import { describe, expect, it } from 'vitest';
import {
  amount,
  COST_DEFAULTS,
  qualityCost,
  TRADEOFF_DEFAULTS,
  tradeoffVerdict,
  wholeDollars,
} from '../../src/lib/tools';

const input = (value: number, build: number, run: number, wrong: number) => ({
  value,
  build,
  run,
  wrong,
});

describe('scorer', () => {
  it.each([
    ['net <= 0 and value <= 3', input(2, 3, 3, 1), 'kill'],
    ['wrong >= 4 and value <= 3', input(3, 2, 2, 4), 'scaleBack'],
    ['wrong >= 4', input(5, 2, 2, 4), 'personInLoop'],
    ['net <= 0', input(4, 5, 5, 1), 'cheaperRoute'],
    ['otherwise', input(4, 2, 2, 2), 'build'],
  ])('%s', (_row, values, verdict) => {
    expect(tradeoffVerdict(values)).toBe(verdict);
  });

  it('takes the first row that holds', () => {
    // Also true for the "wrong >= 4" rows.
    expect(tradeoffVerdict(input(3, 3, 3, 5))).toBe('kill');
    // Also true for the "net <= 0" row.
    expect(tradeoffVerdict(input(4, 5, 5, 4))).toBe('personInLoop');
  });

  it('counts a net of exactly zero as not worth its cost', () => {
    expect(tradeoffVerdict(input(3, 4, 2, 1))).toBe('kill');
    expect(tradeoffVerdict(input(4, 5, 3, 1))).toBe('cheaperRoute');
  });

  it('starts at "Scale it back"', () => {
    expect(tradeoffVerdict(TRADEOFF_DEFAULTS)).toBe('scaleBack');
  });
});

describe('calculator', () => {
  const figures = (tasks: string, tokens: string, price: string) => {
    const cost = qualityCost(amount(tasks), amount(tokens), amount(price));
    return [cost.now, cost.cut, cost.saved].map(wholeDollars);
  };

  it('gives $4,500, $1,200 and $3,300 by default', () => {
    expect(figures(COST_DEFAULTS.tasks, COST_DEFAULTS.tokens, COST_DEFAULTS.price)).toEqual([
      '$4,500',
      '$1,200',
      '$3,300',
    ]);
  });

  it.each([
    ['', '150000', '3'],
    ['10000', '-1', '3'],
    ['10000', '150000', ''],
    ['-10000', '-150000', '-3'],
    ['abc', '150000', '3'],
    ['1e999', '150000', '3'],
    ['1e200', '1e200', '3'],
  ])('gives $0 for tasks %j, tokens %j, price %j', (tasks, tokens, price) => {
    expect(figures(tasks, tokens, price)).toEqual(['$0', '$0', '$0']);
  });
});
