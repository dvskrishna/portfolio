import { expect, test } from '@playwright/test';
import site from '../content/site.json' with { type: 'json' };
import { scrollToProgress } from './helpers';
import { canvas, openPrism, spyOnWebGL, watchConsole } from './prism';

// These check that the console stays clean, so nothing is filtered out. They run in full Chromium,
// which draws with the machine's graphics chip. Playwright's default headless shell draws WebGL in
// software (SwiftShader), and that logs "GPU stall due to ReadPixels" even for a bare page that
// only clears a WebGL 2 canvas.
test.use({ channel: 'chromium' });

test('the prism shows with its drag hint and no console messages', async ({ page }) => {
  const messages = watchConsole(page);
  await openPrism(page);
  // while holding, the scroll cue stands where the drag hint would
  await expect(page.getByRole('button', { name: site.ui.skipToJourney })).toBeVisible();
  await expect(page.getByText(site.ui.chooseHint)).toHaveCount(0);
  await page.waitForTimeout(2_000); // drawing all the while
  expect(messages).toEqual([]);
});

test('ten trips to About and back leave one live context and no steady memory growth', async ({ page }) => {
  test.setTimeout(90_000);
  const messages = watchConsole(page);
  await spyOnWebGL(page);
  await openPrism(page);
  const nav = page.getByRole('navigation', { name: 'Pages' });
  const session = await page.context().newCDPSession(page);
  const heap: number[] = [];

  for (let trip = 0; trip < 10; trip++) {
    await nav.getByRole('link', { name: 'About' }).click();
    await expect(page).toHaveURL('/about');
    await expect(page.locator('canvas')).toHaveCount(0);
    await nav.getByRole('link', { name: 'Home' }).click();
    await expect(page).toHaveURL('/');
    if (await page.locator('[data-pin]').count()) {
      await expect(page.locator('[data-ready]')).toHaveCount(1);
      await scrollToProgress(page, 1);
    }
    await expect(canvas(page)).toHaveCount(1);
    await session.send('HeapProfiler.collectGarbage');
    heap.push((await session.send('Runtime.getHeapUsage')).usedSize);
  }

  await page.waitForTimeout(2_000);
  const lost = await page.evaluate(() =>
    (window as unknown as { contexts: WebGL2RenderingContext[] }).contexts.map((c) => c.isContextLost()),
  );
  expect(lost).toHaveLength(11);
  expect(lost.slice(0, -1).every(Boolean)).toBe(true);
  expect(lost.at(-1)).toBe(false);
  // after the first trips have warmed up, memory stays level
  const growth = (heap[9]! - heap[3]!) / 1e6;
  test.info().annotations.push({ type: 'heap MB', description: heap.map((b) => (b / 1e6).toFixed(1)).join(' ') });
  expect(growth).toBeLessThan(2);
  expect(messages).toEqual([]);
});
