import { expect, test } from '@playwright/test';
import site from '../content/site.json' with { type: 'json' };
import { openHome } from './helpers';
import {
  arrow,
  deckOffset,
  expectHash,
  expectSlide,
  numberLink,
  openDeck,
  principles,
  slide,
} from './principles';

test('next and previous change the slide and the hash', async ({ page }) => {
  await openDeck(page);
  await expectSlide(page, 0);
  // Nothing is written to the address until the slide changes.
  await expect(page).toHaveURL('/principles');

  await arrow(page, 'Next').click();
  await expectSlide(page, 1);
  await expectHash(page, 1);

  await arrow(page, 'Previous').click();
  await expectSlide(page, 0);
  await expectHash(page, 0);
});

test('a greyed arrow, or its key, leaves the address alone', async ({ page }) => {
  await openDeck(page);
  await arrow(page, 'Previous').click({ force: true });
  await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(300);
  await expectSlide(page, 0);
  await expect(page).toHaveURL('/principles');
});

test('Back from another page returns to the slide that was left', async ({ page }) => {
  await openDeck(page);
  await numberLink(page, 3).click();
  await expectHash(page, 3);
  await page.locator('nav[aria-label="Pages"] a[href="/journey"]').click();
  await expect(page).toHaveURL('/journey');
  await page.goBack();
  await expectHash(page, 3);
  await expectSlide(page, 3);
});

test('changing slides leaves the page scrolled where it was', async ({ page }) => {
  await page.setViewportSize({ width: page.viewportSize()!.width, height: 500 });
  await openDeck(page);
  await page.evaluate(() => window.scrollTo({ top: 150, behavior: 'instant' }));
  await page.keyboard.press('ArrowRight');
  await expectSlide(page, 1);
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.scrollY)).toBe(150);
});

test('quick presses each move one slide', async ({ page }) => {
  await openDeck(page);
  for (let press = 0; press < 3; press++) await arrow(page, 'Next').click();
  await expectSlide(page, 3);
  await expectHash(page, 3);
});

test('the arrow button is disabled at each end, and keeps focus there', async ({ page }) => {
  await openDeck(page);
  await expect(arrow(page, 'Previous')).toBeDisabled();
  await expect(arrow(page, 'Next')).toBeEnabled();

  await numberLink(page, 4).click();
  await expectSlide(page, 4);
  await arrow(page, 'Next').focus();
  await page.keyboard.press('Enter');
  await expectSlide(page, 5);
  await expect(arrow(page, 'Next')).toBeDisabled();
  await expect(arrow(page, 'Next')).toBeFocused();
  await page.keyboard.press('Enter');
  await expectSlide(page, 5);
});

test('the number buttons go to their slides, forward and back', async ({ page }) => {
  await openDeck(page);
  for (const index of [5, 2, 3, 0]) {
    await numberLink(page, index).click();
    await expectSlide(page, index);
    await expectHash(page, index);
    await expect(slide(page, index).getByRole('heading', { level: 2 })).toBeInViewport();
  }
});

test('the left and right keys move one slide', async ({ page }) => {
  await openDeck(page);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expectSlide(page, 2);
  await page.keyboard.press('ArrowLeft');
  await expectSlide(page, 1);
  // Also with the deck itself focused, where the browser has its own use for them.
  await page.getByTestId('deck').focus();
  await page.keyboard.press('ArrowRight');
  await expectSlide(page, 2);
});

test('changing slides adds nothing to the history: Back leaves the page', async ({ page }) => {
  await page.goto('/journey');
  await openDeck(page);
  for (let press = 0; press < 3; press++) await arrow(page, 'Next').click();
  await expectHash(page, 3);
  await page.goBack();
  await expect(page).toHaveURL('/journey');
});

/** The page itself is at its top, with the controls under the bar. */
async function expectPageAtTop(page: import('@playwright/test').Page) {
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await expect(arrow(page, 'Next')).toBeInViewport();
}

for (const index of [0, 3, 5]) {
  test(`opening /principles#${principles[index]!.id} shows slide ${principles[index]!.n}`, async ({
    page,
  }) => {
    await openDeck(page, `#${principles[index]!.id}`);
    await expectSlide(page, index);
    await expectHash(page, index);
    await expectPageAtTop(page);
  });
}

test('without animation: the slide is in place as soon as the script is', async ({ page }) => {
  await openDeck(page, `#${principles[5]!.id}`);
  expect(await deckOffset(page, 5)).toBeLessThan(0.005);
});

test('a link to a story from Home opens that slide, with the page at its top', async ({ page }) => {
  await openHome(page);
  // A client-side navigation, which scrolls to the hash by its own route.
  await page.evaluate(() => {
    (window as Window & { stayed?: boolean }).stayed = true;
  });
  await page.locator('nav[aria-label="Pages"] a[href="/principles"]').click();
  await expect(page).toHaveURL('/principles');
  await page.goBack();
  const link = page.locator(`a[href="/principles#${principles[0]!.id}"]`).first();
  await expect(link).toBeAttached();
  await link.focus();
  await page.keyboard.press('Enter');
  await expectHash(page, 0);
  await expectSlide(page, 0);
  await expectPageAtTop(page);
  expect(await page.evaluate(() => (window as Window & { stayed?: boolean }).stayed)).toBe(true);
});

test('choosing a principle on Home, then its story link, opens that slide', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openHome(page);
  const third = principles[2]!;
  await page.getByRole('button', { name: `Principle ${third.n}: ${third.title}` }).click();
  await page
    .locator('#stage')
    .getByRole('link', { name: site.ui.storyLink })
    .filter({ visible: true })
    .first()
    .click();
  await expectHash(page, 2);
  await expectSlide(page, 2);
  await expectPageAtTop(page);
});

test('editing the hash moves the deck', async ({ page }) => {
  await openDeck(page);
  await page.evaluate((id) => {
    window.location.hash = id;
  }, principles[4]!.id);
  await expectSlide(page, 4);
  await expectPageAtTop(page);
});

test('a change of width keeps the current slide', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the window is resized, one project is enough');
  await openDeck(page, `#${principles[3]!.id}`);
  for (const width of [1000, 700, 1440]) {
    await page.setViewportSize({ width, height: 860 });
    await expectSlide(page, 3);
    await expectHash(page, 3);
  }
});

test('a full-page capture, which lays the page out again, keeps the slide', async ({ page }) => {
  await openDeck(page, `#${principles[2]!.id}`);
  await page.screenshot({ fullPage: true });
  await page.waitForTimeout(500);
  await expectSlide(page, 2);
  await expectHash(page, 2);
});

test('each slide is exactly as wide as the deck', async ({ page }) => {
  await openDeck(page);
  const widths = await page.getByTestId('deck').evaluate((deck) => ({
    deck: deck.clientWidth,
    slides: [...deck.children].map((child) => child.getBoundingClientRect().width),
  }));
  expect(widths.slides).toHaveLength(6);
  for (const width of widths.slides) expect(Math.abs(width - widths.deck)).toBeLessThan(0.5);
});

test('the heading shows from 900px and is kept for screen readers below', async ({
  page,
  isMobile,
}) => {
  await openDeck(page);
  const heading = page.getByRole('heading', { level: 1, name: site.principlesHeading });
  await expect(heading).toHaveCount(1);
  const box = await heading.evaluate((element) => {
    const parent = element.parentElement!.getBoundingClientRect();
    return { width: parent.width, height: parent.height };
  });
  if (isMobile) expect(box).toEqual({ width: 1, height: 1 });
  else expect(box.height).toBeGreaterThan(50);
});
