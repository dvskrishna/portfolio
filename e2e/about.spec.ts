import { existsSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import site from '../content/site.json' with { type: 'json' };

const hasResume = existsSync('public/resume.pdf');

test('about shows the prose, credentials and contact links', async ({ page }) => {
  await page.goto('/about');
  const main = page.locator('main');
  await expect(page.locator('h1')).toHaveText(site.pageHeadings.about);
  for (const text of [...site.about, ...site.credentials]) {
    await expect(main.getByText(text, { exact: true })).toBeVisible();
  }
  await expect(main.getByRole('link', { name: site.email })).toHaveAttribute(
    'href',
    `mailto:${site.email}`,
  );
  await expect(main.getByRole('link', { name: site.linkedinLabel })).toHaveAttribute(
    'href',
    site.linkedin,
  );
  await expect(page.locator('a[href="/resume.pdf"]')).toHaveCount(hasResume ? 1 : 0);
});

test('/about#contact lands on the contact block below the top bar', async ({ page }) => {
  await page.goto('/about#contact');
  const contact = page.locator('#contact');
  await expect(contact).toBeInViewport();
  const box = await contact.boundingBox();
  expect(box!.y).toBeGreaterThanOrEqual(57);
});
