import { expect, test, type Page } from '@playwright/test';
import principles from '../content/principles.json' with { type: 'json' };
import site from '../content/site.json' with { type: 'json' };
import { currentStop } from './helpers';
import { openPrism, picture } from './prism';

const label = (index: number) => `Principle ${principles[index]!.n}: ${principles[index]!.title}`;
const number = (page: Page, index: number) => page.getByRole('button', { name: label(index) });
const title = (page: Page) => page.locator('#stage [aria-live] h2');
const tourLabel = site.heroButtons[1]!.label;

/** A still picture: reduced motion stops the float, so only a turn can change it. */
async function openStill(page: Page) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openPrism(page);
  await page.waitForTimeout(300);
}

async function centre(page: Page) {
  const box = (await page.getByTestId('prism-viewport').boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** A finger swipe, delivered by the browser as real touch input. */
async function swipe(page: Page, from: { x: number; y: number }, dx: number, dy: number) {
  const session = await page.context().newCDPSession(page);
  await session.send('Input.synthesizeScrollGesture', {
    ...from,
    xDistance: dx,
    yDistance: dy,
    gestureSourceType: 'touch',
    speed: 600,
  });
  await session.detach();
}

test('clicking 05 turns the prism and updates the panel; going back restores it', async ({ page }) => {
  await openStill(page);
  const first = await picture(page);
  await number(page, 4).click();
  await expect(title(page)).toHaveText(principles[4]!.title);
  await expect.poll(async () => (await picture(page)).equals(first)).toBe(false);
  await number(page, 0).click();
  await expect.poll(async () => (await picture(page)).equals(first)).toBe(true);
});

test('dragging with the mouse turns to the next face and snaps to it', async ({ page, isMobile }) => {
  test.skip(isMobile, 'touch is tested below');
  await openStill(page);
  const from = await centre(page);
  await number(page, 1).click();
  const second = await picture(page);
  await number(page, 0).click();

  // 95px at 0.011 radians a pixel is just under one face
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x - 95, from.y, { steps: 8 });
  await page.mouse.up();
  await expect(title(page)).toHaveText(principles[1]!.title);
  await expect.poll(async () => (await picture(page)).equals(second)).toBe(true);

  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 190, from.y, { steps: 8 });
  await page.mouse.up();
  await expect(title(page)).toHaveText(principles[5]!.title);
});

test('a drag stops the tour, but a click on the prism does not', async ({ page }) => {
  await openPrism(page);
  await page.getByRole('button', { name: tourLabel }).click();
  const stopButton = page.getByRole('button', { name: site.ui.tourStop });
  await page.getByTestId('prism-viewport').scrollIntoViewIfNeeded();
  const from = await centre(page);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.up();
  await expect(stopButton).toBeVisible();
  await page.mouse.down();
  await page.mouse.move(from.x - 100, from.y, { steps: 8 });
  await page.mouse.up();
  await expect(stopButton).toHaveCount(0);
});

test('the tour turns the prism', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.install();
  await openPrism(page);
  await page.getByRole('button', { name: tourLabel }).click();
  await page.clock.runFor(200);
  const first = await picture(page);
  // fastForward fires each due timer once, so it does not draw every frame in between
  await page.clock.fastForward(10_000);
  await expect(title(page)).toHaveText(principles[1]!.title);
  await page.clock.runFor(200);
  expect((await picture(page)).equals(first)).toBe(false);
});

test.describe('touch', () => {
  test.skip(({ isMobile }) => !isMobile, 'needs a touch screen');

  test('a sideways swipe turns the prism without scrolling', async ({ page }) => {
    await openPrism(page);
    await page.waitForTimeout(500); // let any snapping finish
    const from = await centre(page);
    const before = await page.evaluate(() => window.scrollY);
    await swipe(page, from, -110, 0);
    await expect(title(page)).toHaveText(principles[1]!.title);
    // the page moves one stop with the choice; the stage is pinned, so nothing but the prism moves
    await expect.poll(() => currentStop(page)).toBe(2);
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(before);
  });

  test('a vertical swipe on the prism still scrolls: to the next stop', async ({ page }) => {
    await openPrism(page);
    const from = await centre(page);
    await swipe(page, from, 0, -420);
    await expect.poll(() => currentStop(page)).toBe(2);
    await expect(title(page)).toHaveText(principles[1]!.title);
  });

});
