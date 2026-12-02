import { expect, test } from '@playwright/test';
import journey from '../content/journey.json' with { type: 'json' };
import principles from '../content/principles.json' with { type: 'json' };
import projects from '../content/projects.json' with { type: 'json' };
import { listPosts, loadPosts } from '../src/content/posts';
import site from '../content/site.json' with { type: 'json' };
import { stripMarkers } from '../src/content/markers';
import { present } from './principles';

// Every page must be readable with script off. Home's and the Principles page's own tests are in
// home-static.spec.ts and principles-nojs.spec.ts.
test.use({ javaScriptEnabled: false });

const text = (page: import('@playwright/test').Page, value: string) =>
  page.locator('main').getByText(value, { exact: true }).first();

test('Home shows principle 01 in full, and a link to each of the six', async ({ page }) => {
  await page.goto('/');
  const first = principles[0]!;
  for (const value of present(first.title, first.stat, first.statCaption, first.belief)) {
    await expect(text(page, value)).toBeVisible();
  }
  await expect(page.locator('main')).toContainText(stripMarkers(first.brief));
  for (const principle of principles) {
    await expect(
      page.locator(`main a[href="/principles#${principle.id}"]`).first(),
      `${principle.n}`,
    ).toBeAttached();
    await expect(
      page.getByRole('link', { name: `Principle ${principle.n}: ${principle.title}` }),
    ).toHaveAttribute('href', `/principles#${principle.id}`);
  }
  // below the opening: the journey strip, writing and projects
  for (const value of [site.pageHeadings.journey, ...site.pathDetail.map((item) => item.line)]) {
    await expect(text(page, value)).toBeVisible();
  }
  for (const project of projects.slice(0, 3)) await expect(text(page, project.title)).toBeVisible();
  const posts = listPosts(loadPosts());
  for (const post of posts.slice(0, 3)) await expect(text(page, post.title)).toBeVisible();
  if (posts.length === 0) await expect(text(page, site.ui.noPosts)).toBeVisible();
});

test('About shows its text, credentials and contact links', async ({ page }) => {
  await page.goto('/about');
  await expect(page.locator('h1')).toHaveText(site.pageHeadings.about);
  for (const value of [...site.about, ...site.credentials]) await expect(text(page, value)).toBeVisible();
  await expect(page.locator('main').getByRole('link', { name: site.email })).toHaveAttribute('href', `mailto:${site.email}`);
  await expect(page.locator('main').getByRole('link', { name: site.linkedinLabel })).toHaveAttribute('href', site.linkedin);
});

test('Journey shows every chapter and the closing block', async ({ page }) => {
  await page.goto('/journey');
  await expect(page.locator('h1')).toHaveText(site.pageHeadings.journey);
  for (const chapter of journey) {
    const values = [
      chapter.years,
      chapter.role,
      chapter.context,
      ...chapter.parts.map((part) => part.text),
      chapter.took.text,
      ...(chapter.arrival ? [chapter.arrival.text] : []),
    ];
    // a chapter's last lines share a paragraph with their small label, so these match a part
    for (const value of values) await expect(page.locator('main').getByText(value).first()).toBeVisible();
  }
  const now = site.journeyNow;
  for (const value of [now.heading, now.pathHeading, now.summary, ...now.rows.map((row) => row.text)]) {
    await expect(page.locator('main').getByText(value).first()).toBeVisible();
  }
});

test('Writing lists the published posts, or says the first is on its way', async ({ page }) => {
  await page.goto('/writing');
  await expect(page.locator('h1')).toHaveText(site.pageHeadings.writing);
  const posts = listPosts(loadPosts());
  if (posts.length === 0) await expect(text(page, site.ui.noPosts)).toBeVisible();
  for (const post of posts) {
    await expect(text(page, post.title)).toBeVisible();
    await expect(text(page, post.summary)).toBeVisible();
  }
});

test('Projects lists every project', async ({ page }) => {
  await page.goto('/projects');
  await expect(page.locator('h1')).toHaveText(site.pageHeadings.projects);
  for (const project of projects) {
    for (const value of [project.title, project.summary]) await expect(text(page, value)).toBeVisible();
    await expect(page.locator('main').getByText(project.status, { exact: true }).first()).toBeVisible();
  }
});

test('the 404 page links to Home and Principles', async ({ page }) => {
  const response = await page.goto('/no-such-page');
  expect(response?.status()).toBe(404);
  await expect(page.locator('h1')).toHaveText(site.ui.notFoundHeading);
  await expect(page.locator('main').getByRole('link', { name: /Home/ })).toHaveAttribute('href', '/');
  await expect(page.locator('main').getByRole('link', { name: /Principles/ })).toHaveAttribute('href', '/principles');
});

test('every page has its top bar and footer, and no Ask button', async ({ page }) => {
  for (const route of ['/', '/principles', '/journey', '/writing', '/projects', '/about']) {
    await page.goto(route);
    const nav = page.getByRole('navigation', { name: 'Pages' });
    for (const item of site.nav) await expect(nav.getByRole('link', { name: item.label, exact: true })).toBeVisible();
    await expect(page.getByRole('contentinfo').getByRole('link', { name: site.email })).toBeVisible();
    await expect(page.getByRole('button', { name: site.ask.title })).toHaveCount(0);
  }
});
