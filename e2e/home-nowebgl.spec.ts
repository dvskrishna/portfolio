import { expect, test } from '@playwright/test';
import principles from '../content/principles.json' with { type: 'json' };
import site from '../content/site.json' with { type: 'json' };
import { openHome, scrollToProgress } from './helpers';

test.use({ launchOptions: { args: ['--disable-webgl', '--disable-3d-apis'] } });

const label = (p: (typeof principles)[number]) => `Principle ${p.n}: ${p.title}`;

test('without WebGL the fallback shows, with no errors, and the buttons work', async ({ page }) => {
  const messages: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') messages.push(m.text());
  });
  page.on('pageerror', (error) => messages.push(error.message));
  await openHome(page);
  // the test is meaningless unless WebGL really is off
  expect(await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'))).toBe(false);
  if (await page.locator('[data-pin]').count()) await scrollToProgress(page, 1);

  const fallback = page.getByTestId('prism-fallback');
  await expect(fallback.locator('p')).toHaveText([principles[0]!.n, principles[0]!.title]);
  // while holding, the scroll cue stands where either hint would
  await expect(page.getByRole('button', { name: site.ui.skipToJourney })).toBeVisible();
  await expect(page.getByText(site.ui.dragHint)).toHaveCount(0);
  await page.getByRole('button', { name: label(principles[4]!) }).click();
  await expect(fallback.locator('p')).toHaveText([principles[4]!.n, principles[4]!.title]);
  await expect(page.locator('#stage [aria-live] h2')).toHaveText(principles[4]!.title);
  await expect(page.locator('#stage canvas')).toHaveCount(0);

  await page.getByRole('button', { name: site.heroButtons[1]!.label }).click();
  await expect(page.getByRole('button', { name: site.ui.tourStop })).toBeVisible();
  await expect(fallback.locator('p').first()).toHaveText('01');
  // one wait past the point where the scene would have loaded
  await page.waitForTimeout(1000);
  expect(messages).toEqual([]);
});

test('without WebGL and without stops, the hint says to choose a principle', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openHome(page);
  await expect(page.getByText(site.ui.chooseHint)).toBeAttached();
  await expect(page.getByText(site.ui.dragHint)).toHaveCount(0);
});
