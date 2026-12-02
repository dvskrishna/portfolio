import { expect, test } from '@playwright/test';
import site from '../content/site.json' with { type: 'json' };

test.describe('Home without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('has all of State 1 and the State 2 identity text', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveText(site.headline);
    const main = page.locator('main');
    for (const text of [site.heroEyebrow, site.pitch, site.factsLine]) {
      await expect(main.getByText(text, { exact: true })).toBeVisible();
    }
    for (const item of site.glance) {
      await expect(main.getByText(item.stat, { exact: true }).first()).toBeVisible();
      await expect(main.getByText(item.caption, { exact: true })).toBeVisible();
    }
    for (const word of site.path) await expect(main.locator('#stage')).toContainText(word);
    await expect(page.getByRole('img', { name: `Illustrated portrait of ${site.name}` })).toBeVisible();
  });

  test('the three hero buttons are plain links', async ({ page }) => {
    await page.goto('/');
    const hrefs = { principles: '/principles', tour: '#stage', about: '/about#contact' };
    for (const button of site.heroButtons) {
      await expect(page.getByRole('link', { name: button.label })).toHaveAttribute(
        'href',
        hrefs[button.action as keyof typeof hrefs],
      );
    }
    await page.getByRole('link', { name: site.heroButtons[1]!.label }).click();
    await expect(page.locator('#stage')).toBeInViewport();
  });
});
