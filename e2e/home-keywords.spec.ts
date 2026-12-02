import { expect, test, type Page } from '@playwright/test';
import principles from '../content/principles.json' with { type: 'json' };
import { openHome, scrollToProgress } from './helpers';

// pinned, the brief is in the principle panel; on phones with stops it follows the last stop
const brief = (page: Page) =>
  page.locator('#stage [aria-live] p:has(.kw), [data-testid="phone-more"] p:has(.kw)');
const animations = (page: Page) =>
  brief(page)
    .locator('.kw')
    .evaluateAll((words) =>
      words.map((word) => {
        const style = getComputedStyle(word);
        return `${style.animationName} ${style.animationDelay}`;
      }),
    );
const fourth = principles[3]!;

/** Brings the principle panel on show: by the transition on desktop, by scrolling when stacked. */
async function showPanel(page: Page) {
  await openHome(page);
  if (await page.locator('[data-pin]').count()) await scrollToProgress(page, 1);
  else await brief(page).evaluate((element) => element.scrollIntoView({ block: 'center' }));
}

test('keywords zoom one after another and replay when the principle changes', async ({ page }) => {
  await showPanel(page);
  await expect(brief(page)).toHaveClass(/kw-play/);
  // the first keyword starts at 0.2s and each next one 0.5s later
  const words = principles[0]!.brief.match(/\[\[/g)!.length;
  expect(await animations(page)).toEqual(
    Array.from({ length: words }, (_, word) => `kw ${(0.2 + word * 0.5).toFixed(1)}s`),
  );

  const before = await brief(page).elementHandle();
  await page.getByRole('button', { name: `Principle ${fourth.n}: ${fourth.title}` }).click();
  await expect(brief(page)).toHaveClass(/kw-play/);
  // A new element, so the animation starts from the beginning.
  expect(await before!.evaluate((element) => element.isConnected)).toBe(false);
});

test('reduced motion applies no animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await showPanel(page);
  await expect(brief(page)).toHaveClass(/kw-play/);
  expect(new Set(await animations(page))).toEqual(new Set(['none 0s']));
});

test('the zoom waits until the panel is on show', async ({ page, isMobile }) => {
  test.skip(isMobile, 'stacked, the panel is on show when it is scrolled to');
  await openHome(page);
  await page.waitForTimeout(500);
  await expect(brief(page)).not.toHaveClass(/kw-play/);
});
