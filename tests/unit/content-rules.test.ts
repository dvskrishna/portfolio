import { describe, expect, it } from 'vitest';
import { brokenRules, scanContent } from '../../src/content/rules';
import { realContent } from './helpers';

describe('content rules', () => {
  it('passes on the current content', () => {
    expect(scanContent(realContent())).toEqual([]);
  });

  it.each([
    ['em dash', 'Fast — and safe.'],
    ['exclamation mark', 'It shipped!'],
    ['emoji', 'Shipped \u{1F680}'],
    ['phone number', 'Call 204-555-0134.'],
    ['phone number', 'Call (204) 555 0134.'],
    ['phone number', 'Call 2045550134.'],
    ['phone number', 'Call +1 204.555.0134.'],
    ['phone number', 'Call +44 20 7946 0958.'],
    ['phone number', 'Call 555-0134.'],
    ['self-description', 'This site shows my work.'],
    ['self-description', 'Welcome to this portfolio.'],
    ['hiring language', 'What you are hiring for.'],
    ['hiring language', 'Why hire me.'],
  ])('fails on %s: %j', (rule, value) => {
    expect(brokenRules(value)).toContain(rule);
  });

  it.each([
    'Portfolio as a product',
    '2016–18',
    '2024–now',
    '90,000+ registered users',
    'about 150K to about 40K',
    '2 WKS → 1 DAY',
    '−90%',
    '10 / 10',
    '98%+',
    'https://www.linkedin.com/in/dvskrishna',
  ])('allows %j', (value) => {
    expect(brokenRules(value)).toEqual([]);
  });

  it('names the file and field of a violation', () => {
    const content = realContent();
    content.journey[1].took.text = 'Great!';
    expect(scanContent(content)).toEqual([
      'journey.json: [1].took.text: exclamation mark in "Great!"',
    ]);
  });
});
