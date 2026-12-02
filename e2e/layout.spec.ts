import { expect, test } from '@playwright/test';
import site from '../content/site.json' with { type: 'json' };
import { routes } from './routes';

const routeFor = (id: string) => (id === 'home' ? '/' : `/${id}`);

test('each nav link loads its route and is marked current', async ({ page }) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Pages' });
  // Home last, so that every step is a real navigation.
  for (const item of [...site.nav].reverse()) {
    const link = nav.getByRole('link', { name: item.label, exact: true });
    await link.click();
    await expect(page).toHaveURL(routeFor(item.id));
    await expect(link).toHaveAttribute('aria-current', 'page');
    await expect(nav.locator('[aria-current="page"]')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveCount(1);
  }
});

test('the footer has the email and LinkedIn links', async ({ page }) => {
  await page.goto('/');
  const footer = page.getByRole('contentinfo');
  await expect(footer).toContainText(`${site.name} · ${site.role}`);
  await expect(footer.getByRole('link', { name: site.email })).toHaveAttribute(
    'href',
    `mailto:${site.email}`,
  );
  await expect(footer.getByRole('link', { name: site.ui.linkedinName })).toHaveAttribute(
    'href',
    site.linkedin,
  );
});

test('the footer keeps its spacing, with room below for the Ask button', async ({ page }) => {
  await page.goto('/');
  const row = page.getByRole('contentinfo').locator('div');
  await expect(row).toHaveCSS('padding-top', '24px');
  await expect(row).toHaveCSS('padding-bottom', '90px');
  await expect(row).toHaveCSS('padding-left', '22px');
});

test('the skip link is the first tab stop and moves focus to the content', async ({ page }) => {
  await page.goto('/journey');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
});

for (const width of [320, 360, 390, 768, 1024, 1440, 1920]) {
  test(`no horizontal page scroll at ${width}px`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'widths are set explicitly, one project is enough');
    await page.setViewportSize({ width, height: 800 });
    for (const route of routes) {
      await page.goto(route);
      await page.evaluate(() => document.fonts.ready);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, route).toBeLessThanOrEqual(0);
    }
  });

  test(`no horizontal page scroll at ${width}px with the Ask panel open`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'widths are set explicitly, one project is enough');
    await page.setViewportSize({ width, height: 700 });
    for (const route of routes) {
      await page.goto(route);
      await page.getByRole('button', { name: site.ask.title }).click();
      await page.getByRole('dialog').getByRole('textbox').fill('regulator');
      await page.getByRole('button', { name: site.ask.submit, exact: true }).click();
      await expect(page.getByRole('dialog').getByText(site.ask.closestLabel)).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, route).toBeLessThanOrEqual(0);
    }
  });
}
