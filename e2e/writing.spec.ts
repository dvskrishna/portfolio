import { expect, test } from '@playwright/test';
import site from '../content/site.json' with { type: 'json' };
import { listPosts, loadPosts } from '../src/content/posts';

const rows = listPosts(loadPosts());

test('writing lists published posts only, newest first, each a link', async ({ page }) => {
  await page.goto('/writing');
  await expect(page.locator('h1')).toHaveText(site.pageHeadings.writing);
  if (rows.length === 0) {
    await expect(page.getByText(site.ui.noPosts)).toBeVisible();
    await expect(page.locator('main ul > li')).toHaveCount(0);
    return;
  }
  const items = page.locator('main ul > li');
  await expect(items).toHaveCount(rows.length);
  for (const [index, row] of rows.entries()) {
    await expect(items.nth(index).getByRole('link', { name: row.title })).toHaveAttribute(
      'href',
      `/writing/${row.slug}`,
    );
  }
});

test('a draft is not reachable by URL', async ({ request }) => {
  const response = await request.get('/writing/sample-post');
  expect(response.status()).toBe(404);
});
