import { expect, type Page } from '@playwright/test';
import principles from '../content/principles.json' with { type: 'json' };

export { principles };

/** The texts that are set: a principle without a result has no stat. */
export const present = (...texts: Array<string | null>): string[] =>
  texts.filter((text): text is string => text !== null);

/** The index of the principle that carries a tool. */
export const toolIndex = (tool: 'tradeoff' | 'quality-cost'): number =>
  principles.findIndex((principle) => principle.tool === tool);

export async function openDeck(page: Page, hash = '') {
  await page.goto(`/principles${hash}`);
  await expect(page.locator('[data-ready]')).toHaveCount(1);
  await page.evaluate(() => document.fonts.ready);
}

export const slide = (page: Page, index: number) => page.locator(`#${principles[index]!.id}`);

export const numberLink = (page: Page, index: number) =>
  page.getByRole('link', {
    name: `Principle ${principles[index]!.n}: ${principles[index]!.title}`,
  });

export const arrow = (page: Page, name: 'Previous' | 'Next') =>
  page.getByRole('button', { name: `${name} principle` });

/** How far the deck is from showing exactly slide `index`, in slides. */
export const deckOffset = (page: Page, index: number) =>
  page
    .getByTestId('deck')
    .evaluate((deck, wanted) => Math.abs(deck.scrollLeft / deck.clientWidth - wanted), index);

/** Slide `index` is on screen, its number is marked and the address names it. */
export async function expectSlide(page: Page, index: number) {
  await expect.poll(() => deckOffset(page, index)).toBeLessThan(0.005);
  await expect(numberLink(page, index)).toHaveAttribute('aria-current', 'true');
  await expect(page.locator('nav[aria-label="Principles"] [aria-current]')).toHaveCount(1);
}

export const expectHash = (page: Page, index: number) =>
  expect(page).toHaveURL(`/principles#${principles[index]!.id}`);

export const tab = (page: Page, index: number, name: string) =>
  slide(page, index).getByRole('tab', { name });
