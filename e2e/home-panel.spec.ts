import { expect, test } from '@playwright/test';
import principles from '../content/principles.json' with { type: 'json' };
import site from '../content/site.json' with { type: 'json' };
import { stripMarkers } from '../src/content/markers';
import { present } from './principles';

const label = (p: (typeof principles)[number]) => `Principle ${p.n}: ${p.title}`;

test('clicking 03 shows its title and result', async ({ page }) => {
  const third = principles[2]!;
  await page.goto('/');
  await page.getByRole('button', { name: label(third) }).click();
  const panel = page.locator('#stage [aria-live]');
  await expect(panel.locator('h2')).toHaveText(third.title);
  await expect(panel).toContainText(third.stat!);
  await expect(panel).toContainText(third.statCaption!);
  // in the panel, or after the stops on phones
  await expect(page.getByText(stripMarkers(third.brief))).toBeAttached();
  await expect(page.getByRole('button', { name: label(third) })).toHaveAttribute('aria-current', 'true');
});

test('a principle with no result shows its title and no result block', async ({ page, isMobile }) => {
  const none = principles.find((principle) => principle.stat === null)!;
  await page.goto('/');
  await page.getByRole('button', { name: label(none) }).click();
  const panel = page.locator('#stage [aria-live]');
  await expect(panel.locator('h2')).toHaveText(none.title);
  await expect(panel.locator('.big')).toHaveCount(0);
  // a phone's stop is compact and leaves the belief for after the stops
  if (!isMobile) await expect(panel).toContainText(none.belief);
});

test('left and right arrow keys change the principle and wrap round', async ({ page }) => {
  await page.goto('/');
  const title = page.locator('#stage [aria-live] h2');
  await expect(page.getByRole('button', { name: label(principles[0]!) })).toBeAttached();
  await page.keyboard.press('ArrowLeft');
  await expect(title).toHaveText(principles[5]!.title);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(title).toHaveText(principles[1]!.title);
  await page.keyboard.press('Alt+ArrowRight');
  await expect(title).toHaveText(principles[1]!.title);
});

test('no principle makes the page scroll sideways at 320px', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'width is set explicitly, one project is enough');
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  for (const principle of principles) {
    await page.getByRole('button', { name: label(principle) }).click();
    const overflow = await page.evaluate(() => {
      const width = document.documentElement.clientWidth;
      const wide = [...document.querySelectorAll('main *')].filter((element) => {
        const box = element.getBoundingClientRect();
        return box.width > 0 && box.right > width + 0.5;
      });
      return {
        page: document.documentElement.scrollWidth - width,
        elements: wide.map((element) => element.textContent?.slice(0, 40)),
      };
    });
    expect(overflow, principle.id).toEqual({ page: 0, elements: [] });
  }
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('principle 01 is in the HTML and 01 to 06 link to the Principles page', async ({ page }) => {
    await page.goto('/');
    const first = principles[0]!;
    const panel = page.locator('#stage [aria-live]');
    for (const text of present(first.title, first.stat, first.statCaption, first.belief, stripMarkers(first.brief))) {
      await expect(panel).toContainText(text);
    }
    await expect(panel.locator('.kw').first()).toBeVisible();
    await expect(page.getByText(site.ui.chooseHint)).toBeVisible();
    for (const principle of principles) {
      await expect(page.getByRole('link', { name: label(principle) })).toHaveAttribute(
        'href',
        `/principles#${principle.id}`,
      );
    }
  });
});
