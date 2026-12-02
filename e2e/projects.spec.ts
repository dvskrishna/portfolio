import { expect, test } from '@playwright/test';
import projects from '../content/projects.json' with { type: 'json' };
import site from '../content/site.json' with { type: 'json' };

test('project rows match the content', async ({ page }) => {
  await page.goto('/projects');
  await expect(page.locator('h1')).toHaveText(site.pageHeadings.projects);
  const rows = page.locator('main ul > li');
  await expect(rows).toHaveCount(projects.length);
  for (const [index, project] of projects.entries()) {
    const row = rows.nth(index);
    await expect(row.locator('.tag')).toHaveText(project.status);
    await expect(row.locator('h2')).toHaveText(project.title);
    await expect(row.locator('p')).toHaveText(project.summary);
  }
});
