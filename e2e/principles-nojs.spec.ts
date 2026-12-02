import { expect, test } from '@playwright/test';
import { stripMarkers } from '../src/content/markers';
import { principles, slide } from './principles';

test.use({ javaScriptEnabled: false });

test('without script every story and every step can be read', async ({ page }) => {
  await page.goto('/principles');
  for (const [index, principle] of principles.entries()) {
    const article = slide(page, index);
    await expect(article.getByText(stripMarkers(principle.story))).toBeVisible();
    await expect(article.getByText(principle.outcome)).toBeVisible();
    for (const step of principle.steps) await expect(article.getByText(step)).toBeVisible();
  }
  // Controls that would do nothing are not shown.
  await expect(page.getByRole('tab')).toHaveCount(0);
  await expect(page.getByRole('button')).toHaveCount(0);
  await expect(page.getByRole('slider')).toHaveCount(0);
});

test('without script the numbers still reach their slides', async ({ page }) => {
  await page.goto('/principles');
  const fourth = principles[3]!;
  await page.getByRole('link', { name: `Principle ${fourth.n}: ${fourth.title}` }).click();
  await expect(slide(page, 3).getByRole('heading', { level: 2 })).toBeInViewport();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test('without script both are shown, the method first and then the story', async ({ page }) => {
  await page.goto('/principles');
  for (const [index, principle] of principles.entries()) {
    const article = slide(page, index);
    const steps = (await article.getByText(principle.steps[0]!).boundingBox())!;
    const outcome = (await article.getByText(principle.outcome).boundingBox())!;
    expect(steps.y, principle.title).toBeLessThan(outcome.y);
  }
});
