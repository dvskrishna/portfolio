import { expect, test } from '@playwright/test';
import { openHome, scrollToProgress } from './helpers';
import { canvas, drawsDuring, openPrism, spyOnWebGL, threeChunks } from './prism';

test('drawing stops when the scene is off screen or the tab is hidden', async ({ page }) => {
  await spyOnWebGL(page);
  await openPrism(page);
  expect(await drawsDuring(page)).toBeGreaterThan(0);

  await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
  await page.waitForTimeout(300);
  expect(await drawsDuring(page)).toBe(0);

  if (await page.locator('[data-pin]').count()) await scrollToProgress(page, 1);
  else await page.getByTestId('prism-viewport').evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await expect.poll(() => drawsDuring(page, 200)).toBeGreaterThan(0);

  const setHidden = (hidden: boolean) =>
    page.evaluate((value) => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => value });
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
  await setHidden(true);
  await page.waitForTimeout(200);
  expect(await drawsDuring(page)).toBe(0);
  await setHidden(false);
  await expect.poll(() => drawsDuring(page, 200)).toBeGreaterThan(0);
});

test('the pixel ratio is capped at 2 and the canvas follows a resize', async ({ browser, isMobile }, testInfo) => {
  const context = await browser.newContext({
    ...testInfo.project.use,
    deviceScaleFactor: 3,
  });
  const page = await context.newPage();
  await openPrism(page);
  const ratio = () =>
    canvas(page).evaluate((c: HTMLCanvasElement) => c.width / c.clientWidth);
  await expect.poll(ratio).toBeGreaterThan(1.99);
  expect(await ratio()).toBeLessThanOrEqual(2.001);

  const width = () => canvas(page).evaluate((c: HTMLCanvasElement) => c.width);
  const before = await width();
  await page.setViewportSize(isMobile ? { width: 340, height: 800 } : { width: 1100, height: 800 });
  await expect.poll(width).toBeLessThan(before);
  await context.close();
});

test('a lost context shows the fallback until it is restored', async ({ page }) => {
  await spyOnWebGL(page);
  await openPrism(page);
  await page.evaluate(() => {
    const context = (window as unknown as { contexts: WebGL2RenderingContext[] }).contexts.at(-1)!;
    const extension = context.getExtension('WEBGL_lose_context')!;
    (window as unknown as { restore: () => void }).restore = () => extension.restoreContext();
    extension.loseContext();
  });
  await expect(page.getByTestId('prism-fallback')).toBeVisible();
  await page.evaluate(() => (window as unknown as { restore: () => void }).restore());
  await expect(page.getByTestId('prism-fallback')).toHaveCount(0);
  await expect.poll(() => drawsDuring(page, 200)).toBeGreaterThan(0);
});

test('if three cannot be downloaded the fallback stays and the page works', async ({ page }) => {
  test.skip(!!process.env.BASE_URL, 'reads the local build output');
  const chunks = threeChunks();
  let blocked = 0;
  await page.route(
    (url) => chunks.some((chunk) => url.pathname.endsWith(chunk)),
    (route) => {
      blocked++;
      return route.abort();
    },
  );
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await openHome(page);
  if (await page.locator('[data-pin]').count()) await scrollToProgress(page, 1);
  await expect.poll(() => blocked).toBeGreaterThan(0);
  await expect(page.getByTestId('prism-fallback')).toBeVisible();
  await page.getByRole('button', { name: /^Principle 04:/ }).click();
  await expect(page.getByTestId('prism-fallback').locator('p').first()).toHaveText('04');
  expect(errors).toEqual([]);
});
