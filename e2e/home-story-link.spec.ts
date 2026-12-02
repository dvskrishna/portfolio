import { expect, test } from '@playwright/test';
import principles from '../content/principles.json' with { type: 'json' };
import site from '../content/site.json' with { type: 'json' };

test('from principle 03, the link to the slide lands on it', async ({ page }) => {
  const third = principles[2]!;
  await page.goto('/');
  await page.getByRole('button', { name: `Principle ${third.n}: ${third.title}` }).click();
  // phones with stops show a second copy after 06; this is the one in the principle panel
  await page.locator('#stage').getByRole('link', { name: site.ui.storyLink }).click();
  await expect(page).toHaveURL(`/principles#${third.id}`);
  const target = page.locator(`#${third.id}`);
  await expect(target).toBeInViewport();
  await expect(target.locator('h2')).toHaveText(third.title);
  await expect.poll(async () => (await target.boundingBox())!.y).toBeGreaterThanOrEqual(57);
});
