import { expect, type Page } from '@playwright/test';

/** Opens Home and waits until the page's script has taken over. */
export async function openHome(page: Page) {
  await page.goto('/');
  // The tour button is rendered by script only.
  await expect(page.locator('#stage button').first()).toBeAttached();
  const pins = await page.evaluate(
    () => window.matchMedia('(min-width: 1000px) and (min-height: 620px)').matches,
  );
  if (pins) await expect(page.locator('[data-ready]')).toHaveCount(1);
  await page.evaluate(() => document.fonts.ready);
}

/** The scroll position at which the pinned transition is complete: with stops, principle 01's. */
export const pinRange = (page: Page) =>
  page.evaluate(() => {
    const intro = document.querySelector<HTMLElement>('[data-pin]')!;
    const pin = intro.querySelector<HTMLElement>(':scope > div')!;
    return intro.hasAttribute('data-steps')
      ? pin.offsetHeight
      : intro.offsetHeight - pin.offsetHeight;
  });

/** Jumps to progress `p` of the pinned transition. */
export async function scrollToProgress(page: Page, p: number) {
  const top = Math.round((await pinRange(page)) * p);
  await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), top);
}

export const progressOf = async (page: Page) =>
  (await page.evaluate(() => window.scrollY)) / (await pinRange(page));

/** The visitor has already passed or skipped the six stops in this tab. */
export const withoutStops = (page: Page) =>
  page.addInitScript(() => window.sessionStorage.setItem('home-stops-done', 'yes'));

/** The scroll positions the page can rest on: the opening, 01 to 06, and what follows. */
export const stopPositions = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelector('[data-steps]')!.lastElementChild!.children].map((marker) =>
      Math.round(marker.getBoundingClientRect().top + window.scrollY - 57),
    ),
  );

export async function goToStop(page: Page, stop: number) {
  const top = (await stopPositions(page))[stop]!;
  await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), top);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(top);
}

/** The stop the page is resting on, or -1 between stops. */
export async function currentStop(page: Page) {
  const [positions, y] = [await stopPositions(page), await page.evaluate(() => window.scrollY)];
  return positions.findIndex((position) => Math.abs(position - y) <= 2);
}
