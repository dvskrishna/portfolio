import { expect, test, type Page } from '@playwright/test';
import { openPrism, picture } from './prism';

/** Two pictures a second apart, with the pointer moved between them to push the camera. */
async function twoPictures(page: Page, isMobile: boolean) {
  await openPrism(page);
  if (!isMobile) await page.mouse.move(200, 200);
  await page.waitForTimeout(800);
  const first = await picture(page);
  if (!isMobile) await page.mouse.move(1300, 750, { steps: 4 });
  await page.waitForTimeout(1000);
  return [first, await picture(page)] as const;
}

test('with reduced motion nothing moves', async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const [first, second] = await twoPictures(page, isMobile);
  expect(second.equals(first)).toBe(true);
});

test('without it the prism floats', async ({ page, isMobile }) => {
  const [first, second] = await twoPictures(page, isMobile);
  expect(second.equals(first)).toBe(false);
});

test('with reduced motion a turn is complete at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openPrism(page);
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: /^Principle 04:/ }).click();
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const atOnce = await picture(page);
  await page.waitForTimeout(800);
  expect((await picture(page)).equals(atOnce)).toBe(true);
});
