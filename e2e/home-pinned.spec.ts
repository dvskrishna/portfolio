import { expect, test, type Locator } from '@playwright/test';
import site from '../content/site.json' with { type: 'json' };
import { openHome, scrollToProgress } from './helpers';

test.skip(({ isMobile }) => isMobile, 'the pinned mode is for desktop windows');

const box = async (locator: Locator) => (await locator.boundingBox())!;
const overlaps = (a: { x: number; y: number; width: number; height: number }, b: typeof a) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

for (const viewport of [
  { width: 1440, height: 860 },
  { width: 1280, height: 720 },
  { width: 1000, height: 620 },
]) {
  test(`State 1 fits ${viewport.width}x${viewport.height} with nothing overlapping`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await openHome(page);
    const headline = await box(page.locator('h1'));
    const portrait = await box(page.getByRole('img', { name: /portrait/i }).locator('..'));
    const band = await box(page.locator('main ul').filter({ hasText: site.glance[0]!.caption }));
    const buttons = await Promise.all(
      site.heroButtons.map((b) => box(page.getByRole('link', { name: b.label }))),
    );
    const pitch = await box(page.getByText(site.pitch, { exact: true }).first());
    const eyebrow = await box(page.getByText(site.heroEyebrow, { exact: true }));

    // The band rests on the bottom of the screen and the portrait's bottom edge meets it.
    expect(Math.abs(band.y + band.height - viewport.height)).toBeLessThanOrEqual(1);
    expect(Math.abs(portrait.y + portrait.height - band.y)).toBeLessThanOrEqual(1);
    expect(portrait.width / portrait.height).toBeCloseTo(0.56, 1);
    expect(eyebrow.y).toBeGreaterThanOrEqual(57);
    for (const item of [headline, pitch, ...buttons]) {
      expect(overlaps(item, band)).toBe(false);
      expect(overlaps(item, portrait)).toBe(false);
    }
    for (const button of buttons) expect(overlaps(button, pitch)).toBe(false);
    // State 2 is there but unseen.
    await expect(page.locator('#stage [aria-live]')).toHaveCSS('opacity', '0');
  });
}

test('a window too small to pin keeps the stacked layout', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 600 });
  await page.goto('/');
  await expect(page.locator('#stage [aria-live]')).toHaveCSS('opacity', '1');
  await expect(page.locator('[data-pin]')).toHaveCount(0);
});

test('a failed page script leaves the stacked layout usable', async ({ page }) => {
  await page.clock.install();
  await page.route('**/_next/static/**/*.js', (route) => route.abort());
  await page.goto('/');
  await expect(page.locator('[data-pin]')).toHaveCount(1);
  await page.clock.runFor(5_500);
  await expect(page.locator('[data-pin]')).toHaveCount(0);
  await expect(page.locator('#stage [aria-live]')).toHaveCSS('opacity', '1');
});

test('at progress 1 the portrait is 132px square in the left column', async ({ page }) => {
  await openHome(page);
  await scrollToProgress(page, 1);
  const portrait = page.getByRole('img', { name: /portrait/i }).locator('..');
  await expect.poll(async () => (await box(portrait)).width).toBeCloseTo(132, 0);
  // The height has further to travel, so it can still be arriving when the width has.
  await expect.poll(async () => (await box(portrait)).height).toBeCloseTo(132, 0);
  const photo = await box(portrait);
  expect(Math.abs(photo.x - 30)).toBeLessThanOrEqual(1);

  // identity, prism column and principle panel, side by side and all on screen
  const headline = await box(page.locator('h1'));
  const pitch = await box(page.locator('main p').filter({ hasText: site.pitch }));
  const path = await box(page.getByText(site.factsLine));
  const scene = await box(page.getByTestId('prism-viewport'));
  const panel = await box(page.locator('#stage [aria-live]'));
  expect(photo.y + photo.height).toBeLessThan(headline.y);
  expect(headline.y + headline.height).toBeLessThanOrEqual(pitch.y);
  expect(pitch.y + pitch.height).toBeLessThan(path.y);
  expect(headline.x + headline.width).toBeLessThan(scene.x);
  expect(scene.x + scene.width).toBeLessThanOrEqual(panel.x);
  for (const item of [photo, headline, pitch, path, scene, panel]) {
    expect(item.y).toBeGreaterThanOrEqual(57);
    expect(item.y + item.height).toBeLessThanOrEqual(860);
    expect(item.x + item.width).toBeLessThanOrEqual(1440);
  }
  await expect(page.locator('#stage [aria-live]')).toHaveCSS('opacity', '1');
  await expect(page.getByText(site.heroEyebrow, { exact: true })).toHaveCSS('opacity', '0');
});

test('there is exactly one headline and one portrait on screen throughout', async ({ page }) => {
  await openHome(page);
  for (const p of [0, 0.5, 1]) {
    await scrollToProgress(page, p);
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    await expect(page.getByRole('img', { name: /portrait/i })).toHaveCount(1);
    const visibleCopies = await page.getByText(site.pitch, { exact: true }).filter({ visible: true }).count();
    expect(visibleCopies).toBe(1);
  }
});

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 1000, height: 620 },
]) {
  test(`State 2 fits ${viewport.width}x${viewport.height} for every principle`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await openHome(page);
    await scrollToProgress(page, 1);
    await expect(page.locator('[data-stage-live]')).toHaveCount(1);
    for (let index = 0; index < 6; index++) {
      await page.getByRole('button', { name: new RegExp(`^Principle 0${index + 1}:`) }).click();
      await expect
        .poll(() =>
          page.evaluate(() => {
            const parts = [
              ...document.querySelectorAll('#stage [aria-live] > *, #stage [data-testid="prism-viewport"] ~ *, #stage [data-testid="prism-viewport"], h1'),
              ...[...document.querySelectorAll('#stage p')],
              ...[...document.querySelectorAll('#stage button')],
            ];
            return parts
              .map((element) => ({ element, box: element.getBoundingClientRect() }))
              .filter(({ element, box }) => getComputedStyle(element).visibility !== 'hidden' && box.height > 0)
              .filter(({ box }) => box.top < 56.5 || box.bottom > window.innerHeight + 0.5 || box.right > window.innerWidth + 0.5)
              .map(({ element, box }) => `${element.textContent?.slice(0, 30)} ${Math.round(box.top)}..${Math.round(box.bottom)}`);
          }),
        )
        .toEqual([]);
    }
  });
}

test('the travelling headline passes in front of the portrait', async ({ page }) => {
  await openHome(page);
  const layer = (selector: string) =>
    page.locator(selector).evaluate((element) => Number(getComputedStyle(element).zIndex));
  expect(await layer('h1')).toBeGreaterThan(await layer('[data-portrait]'));
});

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 1000, height: 620 },
]) {
  test(`tabbing through the stage never scrolls it inside its frame at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await openHome(page);
    await scrollToProgress(page, 1);
    await expect(page.locator('[data-stage-live]')).toHaveCount(1);
    for (let press = 0; press < 40; press++) {
      await page.keyboard.press('Tab');
      const inside = await page.evaluate(() => document.querySelector<HTMLElement>('[data-pin] > div')!.scrollTop);
      expect(inside, `after Tab ${press + 1}`).toBe(0);
    }
  });
}
