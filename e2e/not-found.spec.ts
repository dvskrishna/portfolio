import { expect, test } from '@playwright/test';
import site from '../content/site.json' with { type: 'json' };

const label = (id: string) => site.nav.find((item) => item.id === id)!.label;

for (const url of ['/no-such-page', '/writing/no-such-post']) {
  test(`${url} returns a 404 with links to Home and Principles`, async ({ page }) => {
    const hydrationErrors: string[] = [];
    page.on('pageerror', (error) => hydrationErrors.push(error.message));
    const response = await page.goto(url);
    expect(response?.status()).toBe(404);
    await expect(page.locator('h1')).toHaveText(site.ui.notFoundHeading);
    await expect(page).toHaveTitle(`${site.ui.notFoundHeading} · ${site.name}`);
    const main = page.locator('main');
    await expect(main.getByRole('link', { name: label('home') })).toHaveAttribute('href', '/');
    await expect(main.getByRole('link', { name: label('principles') })).toHaveAttribute(
      'href',
      '/principles',
    );
    // No page is current, and the shared layout is still there.
    await expect(page.locator('[aria-current="page"]')).toHaveCount(0);
    await expect(page.getByRole('contentinfo')).toBeVisible();
    expect(hydrationErrors).toEqual([]);
  });
}
