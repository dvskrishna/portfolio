import { expect, test, type Page } from '@playwright/test';
import { expectHash, expectSlide, openDeck, principles, slide, tab, toolIndex } from './principles';

const SCORER = toolIndex('tradeoff');

test.describe('phone', () => {
  test.skip(({ isMobile }) => !isMobile, 'phone layout');

  /** A swipe as a finger makes it, with momentum. */
  async function swipe(page: Page, from: { x: number; y: number }, x: number, y: number, speed = 1400) {
    const session = await page.context().newCDPSession(page);
    await session.send('Input.synthesizeScrollGesture', {
      ...from,
      xDistance: x,
      yDistance: y,
      gestureSourceType: 'touch',
      speed,
      preventFling: false,
    });
    await session.detach();
  }

  const onSlide = async (page: Page) => {
    const box = (await page.getByTestId('deck').boundingBox())!;
    const height = page.viewportSize()!.height;
    return { x: Math.round(box.x + box.width * 0.8), y: Math.round(Math.min(height * 0.5, box.y + 200)) };
  };

  for (const viewport of [
    { width: 390, height: 844 },
    { width: 390, height: 664 },
    { width: 320, height: 640 },
  ]) {
    test(`each slide fills at least a screen at ${viewport.width}x${viewport.height}`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await openDeck(page);
      const { top, heights } = await page.getByTestId('deck').evaluate((deck) => ({
        // where the slides start, with the page at its top: under the header and the controls
        top: deck.getBoundingClientRect().top + deck.clientTop,
        heights: [...deck.children].map((child) => child.getBoundingClientRect().height),
      }));
      for (const height of heights) expect(height).toBeGreaterThanOrEqual(viewport.height - top - 1);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }

  // Distances in px and speeds in px per second: a slow drag, an ordinary swipe and a quick flick.
  // Harder flicks are left out because the browser's own snapping can pass a slide: at 180px and
  // 6000 about 1 time in 60 here and in the reference; at 300px and 6000 every time, here, in the
  // reference and on a bare snapping page. See docs/review/phase-4/results.md and P7.
  for (const [distance, speed] of [
    [250, 800],
    [180, 1400],
    [120, 3000],
  ] as const) {
    test(`a swipe of ${distance}px at ${speed} moves exactly one slide`, async ({ page }) => {
      await openDeck(page);
      const from = await onSlide(page);
      for (const index of [1, 2]) {
        await swipe(page, from, -distance, 0, speed);
        await expectSlide(page, index);
        await expectHash(page, index);
        await page.waitForTimeout(500);
        await expectSlide(page, index);
      }
      await swipe(page, { x: 40, y: from.y }, distance, 0, speed);
      await expectSlide(page, 1);
      await expectHash(page, 1);
    });
  }

  test('a swipe on a scrolled page changes the slide and keeps the height', async ({ page }) => {
    await openDeck(page);
    await page.evaluate(() => window.scrollTo({ top: 150, behavior: 'instant' }));
    const from = await onSlide(page);
    await swipe(page, from, -180, 0);
    await expectSlide(page, 1);
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => window.scrollY)).toBe(150);
  });

  test('a swipe up scrolls the page and keeps the slide', async ({ page }) => {
    await openDeck(page, `#${principles[1]!.id}`);
    await swipe(page, await onSlide(page), 0, -250);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
    await expectSlide(page, 1);
  });

  test('dragging a slider moves the slider, not the slide', async ({ page }) => {
    await openDeck(page, `#${principles[SCORER]!.id}`);
    await tab(page, SCORER, principles[SCORER]!.toolName!).click();
    const slider = slide(page, SCORER).getByRole('slider').first();
    await slider.evaluate((element) => element.scrollIntoView({ block: 'center' }));
    const box = (await slider.boundingBox())!;
    const y = box.y + box.height / 2;
    const session = await page.context().newCDPSession(page);
    const touch = (type: string, x?: number) =>
      session.send('Input.dispatchTouchEvent', {
        type: type as 'touchStart',
        touchPoints: x === undefined ? [] : [{ x, y }],
      });
    await touch('touchStart', box.x + box.width / 2);
    for (let step = 1; step <= 8; step++) await touch('touchMove', box.x + box.width / 2 - step * 20);
    await touch('touchEnd');
    await page.waitForTimeout(500);
    await expectSlide(page, SCORER);
    expect(Number(await slider.inputValue())).toBeLessThan(3);
  });
});
