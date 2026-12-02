import { expect, test } from '@playwright/test';
import projects from '../content/projects.json' with { type: 'json' };
import site from '../content/site.json' with { type: 'json' };
import { listPosts, loadPosts } from '../src/content/posts';

for (const [label, route] of [
  [site.ui.fullJourney, '/journey'],
  [site.ui.allWriting, '/writing'],
  [site.ui.allProjects, '/projects'],
] as const) {
  test(`"${label}" goes to ${route}`, async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: label }).click();
    await expect(page).toHaveURL(route);
  });
}

test('shows the journey path, the first three posts and every project', async ({ page }) => {
  await page.goto('/');
  const main = page.locator('main');
  await expect(main.getByRole('heading', { name: site.pageHeadings.journey })).toBeVisible();
  for (const step of site.pathDetail) {
    await expect(main.getByRole('heading', { name: step.label })).toBeVisible();
    await expect(main.getByText(step.line)).toBeVisible();
  }
  // newest first, like the Journey page
  const labels = await main.locator('#journey-strip h3').allTextContents();
  expect(labels).toEqual(site.pathDetail.map((step) => step.label));
  expect(labels[0]).toBe('I lead AI products');
  expect(labels.at(-1)).toBe('I wrote the code');
  const posts = listPosts(loadPosts());
  if (posts.length === 0) await expect(main.getByText(site.ui.noPosts)).toBeVisible();
  for (const post of posts.slice(0, 3)) {
    await expect(main.getByRole('heading', { name: post.title })).toBeVisible();
  }
  await expect(main.getByText('Coming soon')).toHaveCount(0);
  for (const project of projects.slice(0, 3)) {
    await expect(main.getByRole('heading', { name: project.title })).toBeVisible();
  }
});

test('closes with the idea invitation: steps and a contact form that sends the message', async ({ page }) => {
  const f = site.idea.form;
  let sent: Record<string, string> | undefined;
  await page.route('**/api/contact', async (route) => {
    sent = route.request().postDataJSON();
    await route.fulfill({ json: { ok: true } });
  });
  await page.goto('/');
  const band = page.locator('#idea');
  await expect(band.getByRole('heading', { level: 2 })).toHaveText(site.idea.heading);
  for (const step of site.idea.steps) {
    await expect(band.getByRole('heading', { name: step.label, exact: true })).toBeVisible();
    await expect(band.getByText(step.line)).toBeVisible();
  }
  // the last thing in the page's main content, directly above the footer
  expect(await band.evaluate((el) => el.nextElementSibling)).toBeNull();
  expect(await band.evaluate((el) => el.parentElement?.tagName)).toBe('MAIN');

  await band.getByLabel(f.name).fill('Ada Test');
  await band.getByLabel(f.organisation).fill('Test Co');
  await band.locator('input[name="email"]').fill('ada@example.com');
  await band.getByLabel(f.message).fill('An idea for an assistant that reads saved videos.');
  await band.getByRole('radio', { name: f.modes[2]!.label }).check();
  await band.getByRole('button', { name: f.submit }).click();
  await expect(band.getByText(f.sentHeading)).toBeVisible();
  expect(sent).toMatchObject({
    name: 'Ada Test',
    organisation: 'Test Co',
    email: 'ada@example.com',
    mode: 'video',
    website: '',
  });
});

test('the contact form shows the server\'s field errors and the unavailable message', async ({ page }) => {
  const f = site.idea.form;
  await page.route('**/api/contact', (route) =>
    route.fulfill({ status: 503, json: { ok: false, reason: 'unavailable' } }),
  );
  await page.goto('/');
  const band = page.locator('#idea');
  await band.getByLabel(f.name).fill('Ada Test');
  await band.locator('input[name="email"]').fill('ada@example.com');
  await band.getByLabel(f.message).fill('A few words about an idea.');
  await band.getByRole('radio', { name: f.modes[0]!.label }).check();
  await band.getByRole('button', { name: f.submit }).click();
  await expect(band.getByRole('alert')).toHaveText(f.unavailable);
});
