import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import site from '../content/site.json' with { type: 'json' };
import { watchConsole } from './prism';

// Full Chromium, as in prism-console.spec.ts: the headless shell draws WebGL in software, which
// logs "GPU stall due to ReadPixels" now and then whatever the page does.
test.use({ channel: 'chromium' });

test('home loads with a title, no console errors and no serious axe violations @smoke', async ({
  page,
}) => {
  const errors = watchConsole(page);

  const response = await page.goto('/');

  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle(`${site.name} · ${site.role}`);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
  expect(errors).toEqual([]);
});

test('the viewport matches the project size', async ({ page }, testInfo) => {
  await page.goto('/');
  const size = await page.evaluate(() => [window.innerWidth, window.innerHeight]);
  expect(size).toEqual(testInfo.project.name === 'desktop' ? [1440, 860] : [390, 844]);
});
