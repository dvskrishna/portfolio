import { expect, test, type Page } from '@playwright/test';
import principles from '../content/principles.json' with { type: 'json' };
import site from '../content/site.json' with { type: 'json' };
import { openHome, progressOf, scrollToProgress } from './helpers';

test.skip(({ isMobile }) => isMobile, 'the pinned mode is for desktop windows');

const tourLabel = site.heroButtons.find((button) => button.action === 'tour')!.label;
const portraitWidth = (page: Page) =>
  page
    .getByRole('img', { name: /portrait/i })
    .evaluate((img) => img.parentElement!.getBoundingClientRect().width);

/** Polls until the progress is exactly at one end. */
async function expectProgress(page: Page, target: 0 | 1) {
  await expect.poll(() => progressOf(page).then((p) => Math.abs(p - target))).toBeLessThan(0.005);
}

test('scrolled less than half-way, nothing starts and the page returns to the opening', async ({ page }) => {
  await openHome(page);
  const width = await portraitWidth(page);
  await scrollToProgress(page, 0.3);
  await expectProgress(page, 0);
  await expect.poll(() => portraitWidth(page)).toBeCloseTo(width, 0);
});

test('the change plays over about 1.2 seconds however fast the page is scrolled', async ({ page }) => {
  await openHome(page);
  const width = await portraitWidth(page);
  await scrollToProgress(page, 1); // all at once
  await page.waitForTimeout(450);
  const midway = await portraitWidth(page);
  expect(midway).toBeLessThan(width - 5);
  expect(midway).toBeGreaterThan(137);
  await page.waitForTimeout(1_100);
  expect(await portraitWidth(page)).toBeCloseTo(132, 0);
  await scrollToProgress(page, 0); // and back
  await page.waitForTimeout(450);
  expect(await portraitWidth(page)).toBeLessThan(width - 5);
  await expect.poll(() => portraitWidth(page)).toBeCloseTo(width, 0);
});

test('the hero tour button ends at State 2 with the tour running', async ({ page }) => {
  await openHome(page);
  await page.getByRole('link', { name: tourLabel }).click();
  await expectProgress(page, 1);
  await expect(page.getByRole('button', { name: site.ui.tourStop })).toBeVisible();
  await expect(page.locator('#stage [aria-live] h2')).toHaveText(principles[0]!.title);
  await expect(page).toHaveURL('/');
});

for (const key of ['ArrowDown', 'PageDown', 'Space']) {
  test(`${key} in State 1 reaches State 2`, async ({ page }) => {
    await openHome(page);
    await page.keyboard.press(key);
    await expectProgress(page, 1);
  });
}

test('tabbing never lands on a control that cannot be seen', async ({ page }) => {
  await openHome(page);
  await page.getByRole('link', { name: site.heroButtons[2]!.label }).focus();
  await page.keyboard.press('Shift+Tab'); // make the focus a keyboard focus
  await page.keyboard.press('Tab');
  await expectProgress(page, 0);

  await page.keyboard.press('Tab'); // into State 2: the way out comes first
  await expect(page.getByRole('button', { name: site.ui.skipToJourney })).toBeFocused();
  await expectProgress(page, 1);
  await expect(page.locator('[data-stage-live]')).toHaveCount(1);

  await page.keyboard.press('Shift+Tab'); // and back to State 1
  await expect(page.getByRole('link', { name: site.heroButtons[2]!.label })).toBeFocused();
  await expectProgress(page, 0);
  await expect(page.locator('[data-hero-live]')).toHaveCount(1);
});

test('pointer input moves from State 1 to State 2', async ({ page }) => {
  await openHome(page);
  const topElementIsIn = (selector: string) =>
    page.locator(selector).evaluate((element) => {
      const box = element.getBoundingClientRect();
      return element.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
    });
  const heroLink = 'a[href="/about#contact"]';
  const storyLink = `#stage a[href="/principles#${principles[0]!.id}"]`;
  expect(await topElementIsIn(heroLink)).toBe(true);
  expect(await topElementIsIn(storyLink)).toBe(false);
  await scrollToProgress(page, 1);
  await expect(page.locator('[data-stage-live]')).toHaveCount(1);
  expect(await topElementIsIn(storyLink)).toBe(true);
});

test('resizing below the pinned size leaves no inline styles, and back again re-pins', async ({ page }) => {
  await openHome(page);
  await scrollToProgress(page, 1);
  await page.setViewportSize({ width: 900, height: 860 });
  await expect(page.locator('[data-pin], [data-ready], [data-hero-live], [data-stage-live]')).toHaveCount(0);
  const leftovers = await page.evaluate(() =>
    [...document.querySelectorAll('#stage, #stage *, main > div:first-child, main > div:first-child div, h1, h1 ~ *')]
      .map((element) => element.getAttribute('style'))
      // next/image styles its own img, and keywords carry their turn in the zoom
      .filter((style) => style && !style.startsWith('color:transparent') && !style.startsWith('--turn'))
      // the stacked layout's own ease-back may write its two values, and nothing else
      .filter((style) => !/^(\s*--ease-[os]: [\d.]+;)+$/.test(style!)),
  );
  expect(leftovers).toEqual([]);
  await expect.poll(() => portraitWidth(page)).toBeLessThanOrEqual(300);
  await expect(page.locator('#stage [aria-live]')).toHaveCSS('opacity', '1');

  await page.setViewportSize({ width: 1440, height: 860 });
  await expect(page.locator('[data-pin][data-ready]')).toHaveCount(1);
});

test('a resize while pinned remeasures the landing places', async ({ page }) => {
  await openHome(page);
  await scrollToProgress(page, 1);
  await page.setViewportSize({ width: 1200, height: 760 });
  await scrollToProgress(page, 1);
  await expect.poll(() => portraitWidth(page)).toBeCloseTo(132, 0);
  const gap = await page.evaluate(() => {
    const real = document.querySelector('h1')!.getBoundingClientRect();
    const slot = document.querySelectorAll('#stage [aria-hidden="true"]');
    const headlineSlot = [...slot].find((e) => e.textContent?.startsWith('A product'))!.getBoundingClientRect();
    return Math.max(Math.abs(real.x - headlineSlot.x), Math.abs(real.y - headlineSlot.y));
  });
  expect(gap).toBeLessThanOrEqual(1);
});

for (const how of ['the Home link', 'the back button'] as const) {
  test(`returning by ${how} starts at State 1`, async ({ page }) => {
    await openHome(page);
    await scrollToProgress(page, 1);
    await expect(page.locator('[data-stage-live]')).toHaveCount(1);
    const nav = page.getByRole('navigation', { name: 'Pages' });
    await nav.getByRole('link', { name: 'Journey' }).click();
    await expect(page).toHaveURL('/journey');
    if (how === 'the Home link') await nav.getByRole('link', { name: 'Home' }).click();
    else await page.goBack();
    await expect(page).toHaveURL('/');
    await expect(page.locator('[data-ready][data-hero-live]')).toHaveCount(1);
    await page.waitForTimeout(400); // longer than any late scroll restoration
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await expect.poll(() => portraitWidth(page)).toBeGreaterThan(300);
  });
}

test('Back still restores the scroll position on other pages', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 640 });
  await openHome(page);
  const nav = page.getByRole('navigation', { name: 'Pages' });
  await nav.getByRole('link', { name: 'Journey' }).click();
  await expect(page).toHaveURL('/journey');
  await page.evaluate(() => window.scrollTo({ top: 250, behavior: 'instant' }));
  expect(await page.evaluate(() => window.scrollY)).toBe(250); // the page is long enough
  await page.waitForTimeout(200);
  await nav.getByRole('link', { name: 'About' }).click();
  await expect(page).toHaveURL('/about');
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await page.goBack();
  await expect(page).toHaveURL('/journey');
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(250);
});

for (const [how, key] of [
  ['the hero tour button with Enter', 'Enter'],
  ['Arrow Down while a hero link has focus', 'ArrowDown'],
] as const) {
  test(`after ${how}, focus follows into State 2`, async ({ page }) => {
    await openHome(page);
    const hero = page.getByRole('link', { name: tourLabel });
    await hero.focus();
    await page.keyboard.press(key);
    await expectProgress(page, 1);
    if (key === 'Enter') {
      await expect(page.getByRole('button', { name: site.ui.tourStop })).toBeFocused();
    }
    await expect(hero).not.toBeFocused();
    await page.keyboard.press('Tab');
    await page.waitForTimeout(500);
    await expectProgress(page, 1);
    expect(await page.evaluate(() => !!document.activeElement?.closest('#stage'))).toBe(true);
    if (key === 'Enter') {
      await expect(page.getByRole('button', { name: site.ui.tourStop })).toBeVisible();
    }
  });
}

test('scrolling back up moves focus out of State 2', async ({ page }) => {
  await openHome(page);
  await scrollToProgress(page, 1);
  await expect(page.locator('[data-stage-live]')).toHaveCount(1);
  await page.getByRole('button', { name: new RegExp('^Principle 03:') }).click();
  await scrollToProgress(page, 0);
  await expect(page.getByRole('link', { name: tourLabel })).toBeFocused();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test('reloading from State 2 starts at State 1', async ({ page }) => {
  await openHome(page);
  await scrollToProgress(page, 1);
  await expect(page.locator('[data-stage-live]')).toHaveCount(1);
  await page.reload({ waitUntil: 'load' });
  await expect(page.locator('[data-ready][data-hero-live]')).toHaveCount(1);
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});
