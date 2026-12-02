import { expect, test } from '@playwright/test';
import { watchConsole } from './prism';
import { arrow, expectSlide, openDeck, principles, slide, tab } from './principles';
import site from '../content/site.json' with { type: 'json' };

// Full Chromium, for a console free of the headless shell's own graphics messages.
test.use({ channel: 'chromium' });

test('if the page script never arrives, everything is shown again', async ({ page }) => {
  await page.route('**/_next/**/*.js', (route) => route.abort());
  await page.goto('/principles');
  // The inline script has set the tabs up in expectation of the rest: the method is shown and the
  // story waits behind its tab.
  await expect(slide(page, 0).getByText(principles[0]!.steps[0]!)).toBeVisible();
  await expect(slide(page, 0).getByText(principles[0]!.outcome)).toBeHidden();
  // Then, with no script, both are shown, method first.
  await expect(slide(page, 0).getByText(principles[0]!.outcome)).toBeVisible({ timeout: 8000 });
  await expect(page.getByRole('tab')).toHaveCount(0);
});

test('coming from another page sets up the tabs and arrows', async ({ page }) => {
  await page.goto('/journey');
  const nav = page.getByRole('navigation', { name: 'Pages' });
  await nav.getByRole('link', { name: 'Principles' }).click();
  await expect(page.locator('[data-ready]')).toHaveCount(1);
  await expect(arrow(page, 'Next')).toBeVisible();
  await expect(slide(page, 0).getByRole('tabpanel')).toHaveCount(1);
});

test('the page logs nothing while it is used', async ({ page }) => {
  const messages = watchConsole(page);
  await openDeck(page, `#${principles[3]!.id}`);
  await tab(page, 3, principles[3]!.toolName!).click();
  await arrow(page, 'Previous').click();
  await expectSlide(page, 2);
  await tab(page, 2, site.ui.methodTab).click();
  await page.waitForTimeout(500);
  expect(messages).toEqual([]);
});
