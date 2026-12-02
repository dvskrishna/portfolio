import { expect, test, type Page } from '@playwright/test';
import site from '../content/site.json' with { type: 'json' };
import { openHome, progressOf, scrollToProgress, withoutStops } from './helpers';

const tourLabel = site.heroButtons.find((button) => button.action === 'tour')!.label;

/** The style of State 1 as a whole: the block that holds the eyebrow. */
const heroStyle = (page: Page) =>
  page.getByText(site.heroEyebrow, { exact: true }).evaluate((eyebrow) => {
    const style = getComputedStyle(eyebrow.parentElement!.parentElement!.parentElement!);
    return { opacity: Number(style.opacity), transform: style.transform };
  });
const heroHeight = (page: Page) =>
  page
    .getByText(site.heroEyebrow, { exact: true })
    .evaluate((e) => e.parentElement!.parentElement!.parentElement!.offsetHeight);
const scrollTo = (page: Page, top: number) =>
  page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), top);

test.describe('phone', () => {
  test.skip(({ isMobile }) => !isMobile, 'stacked layout');

  test('State 1 eases back as it leaves the screen, and returns', async ({ page }) => {
    await withoutStops(page);
    await openHome(page);
    expect((await heroStyle(page)).opacity).toBe(1);
    const height = await heroHeight(page);

    await scrollTo(page, height / 2);
    await expect.poll(async () => (await heroStyle(page)).opacity).toBeLessThan(0.75);
    const halfway = await heroStyle(page);
    await scrollTo(page, height * 0.9);
    await expect.poll(async () => (await heroStyle(page)).opacity).toBeLessThan(halfway.opacity);
    expect((await heroStyle(page)).opacity).toBeGreaterThanOrEqual(0.25);
    expect((await heroStyle(page)).transform).toMatch(/^matrix\(0\.9/);

    await scrollTo(page, 0);
    await expect.poll(async () => (await heroStyle(page)).opacity).toBe(1);
  });

  test('nothing is pinned, and State 2 does not repeat State 1', async ({ page }) => {
    await openHome(page);
    await expect(page.locator('[data-pin], [data-ready]')).toHaveCount(0);
    await expect(page.locator('#stage h1, #stage img')).toHaveCount(0);
    await expect(page.locator('#stage').getByText(site.pitch)).toHaveCount(0);
  });

  test('the tour button goes to the top of State 2 and starts the tour', async ({ page }) => {
    await openHome(page);
    await page.getByRole('link', { name: tourLabel }).click();
    await expect(page.getByRole('button', { name: site.ui.tourStop })).toBeVisible();
    await expect.poll(async () => Math.abs((await page.locator('#stage').boundingBox())!.y - 57)).toBeLessThanOrEqual(2);
  });

  test('with reduced motion there is no ease-back', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openHome(page);
    await scrollTo(page, (await heroHeight(page)) / 2);
    await page.waitForTimeout(300);
    expect(await heroStyle(page)).toEqual({ opacity: 1, transform: 'none' });
  });
});

test.describe('desktop with reduced motion', () => {
  test.skip(({ isMobile }) => isMobile, 'pinned layout');
  test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: 'reduce' }));

  /** What is on screen: both states' opacity and where the travellers are. */
  const snapshot = (page: Page) =>
    page.evaluate(() => {
      const opacity = (selector: string) => getComputedStyle(document.querySelector(selector)!).opacity;
      const rect = (element: Element) => {
        const r = element.getBoundingClientRect();
        return [r.x, r.y, r.width, r.height].map(Math.round).join(',');
      };
      return {
        state1: opacity('main .eyebrow'),
        state2: opacity('#stage [aria-live]'),
        portrait: rect(document.querySelector('main img')!.parentElement!),
        headline: rect(document.querySelector('h1')!),
      };
    });

  /** Positions may differ by a pixel of rounding between two scroll positions. */
  function rounded<T extends Record<string, string>>(now: T, expected: T): T {
    const close = (a: string, b: string) =>
      a.split(',').every((value, i) => Math.abs(Number(value) - Number(b.split(',')[i])) <= 1);
    return Object.fromEntries(
      Object.entries(now).map(([key, value]) => [
        key,
        close(value, expected[key]!) ? expected[key] : value,
      ]),
    ) as T;
  }

  test('at 0.49 State 1 is shown, at 0.51 State 2, with nothing in between', async ({ page }) => {
    await openHome(page);
    const stateOne = await snapshot(page);
    expect(stateOne).toMatchObject({ state1: '1', state2: '0' });
    await scrollToProgress(page, 1);
    await expect.poll(async () => (await snapshot(page)).state2).toBe('1');
    const stateTwo = await snapshot(page);
    expect(stateTwo).toMatchObject({ state1: '0', state2: '1' });

    for (const [p, expected] of [
      [0.2, stateOne],
      [0.49, stateOne],
      [0.51, stateTwo],
      [0.8, stateTwo],
    ] as const) {
      await scrollToProgress(page, p);
      await expect
        .poll(() => snapshot(page).then((now) => rounded(now, expected)), { message: `at ${p}` })
        .toEqual(expected);
    }
  });

  test('there is no settling animation', async ({ page }) => {
    await openHome(page);
    await scrollToProgress(page, 0.3);
    const at = await progressOf(page);
    await page.waitForTimeout(600);
    expect(await progressOf(page)).toBe(at);
  });

  test('the tour still works and the progress bar steps without animating', async ({ page }) => {
    await page.clock.install();
    await openHome(page);
    await page.getByRole('link', { name: tourLabel }).click();
    await page.clock.runFor(100);
    await expect(page.getByRole('button', { name: site.ui.tourStop })).toBeVisible();
    const bar = page.locator('#stage i').last();
    await expect(bar).toHaveCSS('animation-name', 'none');
    const width = () => bar.evaluate((i) => i.getBoundingClientRect().width / i.parentElement!.clientWidth);
    expect(await width()).toBeCloseTo(1 / 6, 2);
    await page.clock.runFor(10_000);
    expect(await width()).toBeCloseTo(2 / 6, 2);
  });
});
