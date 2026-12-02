import { expect, test, type Page } from '@playwright/test';
import { openHome, scrollToProgress } from './helpers';
import { draws, drawsDuring, openPrism, spyOnWebGL } from './prism';

const image = (page: Page) => page.getByRole('img', { name: /portrait/i });
const transform = (page: Page) => image(page).evaluate((img) => getComputedStyle(img).transform);

test.describe('desktop', () => {
  test.skip(({ isMobile }) => isMobile, 'pinned layout and a mouse');

  test('the portrait leans toward the pointer only when the transition is complete', async ({ page }) => {
    await openHome(page);
    await page.mouse.move(1200, 700);
    expect(await transform(page)).toBe('none');

    await scrollToProgress(page, 1);
    await expect(page.locator('[data-stage-live]')).toHaveCount(1);
    await page.mouse.move(1100, 650, { steps: 3 });
    await expect.poll(() => transform(page)).toMatch(/^matrix3d/);
    const towardRight = await transform(page);
    await page.mouse.move(10, 70, { steps: 3 });
    await expect.poll(() => transform(page)).not.toBe(towardRight);

    await scrollToProgress(page, 0);
    await expect.poll(() => transform(page)).toBe('none');
    await expect(page.locator('[data-tilt]')).toHaveCount(0);
  });

  test('no tilt with reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openHome(page);
    await scrollToProgress(page, 1);
    await expect(page.locator('[data-stage-live]')).toHaveCount(1);
    await page.mouse.move(1100, 650, { steps: 3 });
    await page.waitForTimeout(300);
    expect(await transform(page)).toBe('none');
  });

  test('nothing is drawn at progress 0, and drawing starts with State 2', async ({ page }) => {
    await spyOnWebGL(page);
    await openHome(page);
    // the scene exists, but has not drawn
    await expect(page.locator('#stage canvas')).toHaveCount(1);
    await page.waitForTimeout(500);
    expect(await draws(page)).toBe(0);
    await scrollToProgress(page, 1);
    await expect.poll(() => drawsDuring(page, 200)).toBeGreaterThan(0);
    await scrollToProgress(page, 0);
    await page.waitForTimeout(1_600); // the change back takes 1.2s, drawing until it passes 0.3
    expect(await drawsDuring(page)).toBe(0);
  });
});

test.describe('phone', () => {
  test.skip(({ isMobile }) => !isMobile, 'touch');

  test('touching never tilts the portrait', async ({ page }) => {
    await openPrism(page);
    await image(page).evaluate((e) => e.scrollIntoView({ block: 'center' }));
    const box = (await image(page).boundingBox())!;
    await page.touchscreen.tap(box.x + 20, box.y + 20);
    await page.waitForTimeout(300);
    expect(await transform(page)).toBe('none');
  });
});
