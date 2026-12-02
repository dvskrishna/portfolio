import { expect, test } from '@playwright/test';
import journey from '../content/journey.json' with { type: 'json' };
import principles from '../content/principles.json' with { type: 'json' };
import site from '../content/site.json' with { type: 'json' };

// The page reads in reverse: the opening block, then the chapters from the newest to the first.
const newestFirst = [...journey].reverse();

test('the page opens with what I bring now, then runs back from the newest chapter', async ({ page }) => {
  await page.goto('/journey');
  await expect(page.locator('h1')).toHaveText(site.pageHeadings.journey);
  // the order of the headings down the page
  const headings = await page.locator('main h2').allTextContents();
  expect(headings).toEqual([site.journeyNow.heading, site.journeyNow.pathHeading]);
  const years = await page.locator('main ol > li > span:first-child').allTextContents();
  expect(years).toEqual(newestFirst.map((chapter) => chapter.years));
  expect(years[0]).toBe('2024–now');
  expect(years.at(-1)).toBe('2016–18');
  // the block comes before the chapters
  const blockBox = (await page.getByRole('region', { name: site.journeyNow.heading }).boundingBox())!;
  const firstChapter = (await page.locator('main ol > li').first().boundingBox())!;
  expect(blockBox.y).toBeLessThan(firstChapter.y);
});

test('every chapter is shown with its parts, what was taken and how I came to it', async ({ page }) => {
  await page.goto('/journey');
  const rows = page.locator('main ol > li');
  expect(journey).toHaveLength(5);
  await expect(rows).toHaveCount(journey.length);
  for (const [index, chapter] of newestFirst.entries()) {
    const row = rows.nth(index);
    await expect(row.locator('span').first()).toHaveText(chapter.years);
    await expect(row.locator('h3')).toHaveText(chapter.role);
    await expect(row).toContainText(chapter.context);
    for (const part of chapter.parts) {
      await expect(row).toContainText(part.label);
      await expect(row).toContainText(part.text);
    }
    await expect(row).toContainText(`${chapter.took.label}${chapter.took.text}`);
    if (chapter.arrival) await expect(row).toContainText(`${chapter.arrival.label}${chapter.arrival.text}`);
  }
});

test('the wording agrees with the direction: nothing points forward in time', async ({ page }) => {
  await page.goto('/journey');
  const rows = page.locator('main ol > li');
  // the newest chapter is above the ones it sums up
  await expect(rows.first()).toContainText('Every seat below, in one.');
  await expect(page.locator('main')).not.toContainText('Every seat above');
  // the first chapter has no one before it, so no arrival line; the others each have one
  const last = rows.last();
  await expect(last.locator('h3')).toHaveText(journey[0]!.role);
  for (const chapter of journey.slice(1)) {
    await expect(page.locator('main')).toContainText(chapter.arrival!.text);
  }
  await expect(page.locator('main')).not.toContainText('Then ');
});

test('the carried bar counts in the order lived and is hidden from assistive technology', async ({ page }) => {
  await page.goto('/journey');
  const rows = page.locator('main ol > li');
  const segments = journey.length - 1;
  for (const [index, chapter] of newestFirst.entries()) {
    const lived = journey.indexOf(chapter);
    const bar = rows.nth(index).locator('[aria-hidden="true"]');
    await expect(bar.locator('i')).toHaveCount(segments);
    await expect(bar.locator('i[data-on]')).toHaveCount(Math.min(lived + 1, segments));
  }
  // so the newest chapter, first on the page, has it full, and the first chapter one segment
  await expect(rows.first().locator('i[data-on]')).toHaveCount(segments);
  await expect(rows.last().locator('i[data-on]')).toHaveCount(1);
});

test('the opening block names what the path adds up to, and links each principle it feeds', async ({
  page,
}) => {
  await page.goto('/journey');
  const now = site.journeyNow;
  const block = page.getByRole('region', { name: now.heading });
  await expect(block.getByRole('heading', { level: 2, name: now.heading })).toBeVisible();
  await expect(block).toContainText(now.summary);
  const seats = block.locator('ul > li').filter({ has: page.locator('h3') });
  await expect(seats).toHaveCount(now.rows.length);
  for (const [index, row] of now.rows.entries()) {
    const seat = seats.nth(index);
    await expect(seat.locator('h3')).toHaveText(row.from);
    await expect(seat).toContainText(row.text);
    await expect(seat).toContainText(now.principlesLabel);
    for (const id of row.principles) {
      const principle = principles.find((item) => item.id === id)!;
      await expect(
        seat.getByRole('link', { name: `${principle.n} ${principle.title}` }),
      ).toHaveAttribute('href', `/principles#${id}`);
    }
  }
});

test('the seats in the opening block run newest first, like the chapters', async ({ page }) => {
  await page.goto('/journey');
  const seats = await page
    .getByRole('region', { name: site.journeyNow.heading })
    .locator('h3')
    .allTextContents();
  expect(seats).toEqual(['Studying AI', 'Owning a regulated product', "The customer's seat", "The engineer's seat"]);
});

test('a link from the opening block opens that slide', async ({ page }) => {
  await page.goto('/journey');
  const first = site.journeyNow.rows[0]!;
  const principle = principles.find((item) => item.id === first.principles[0])!;
  await page
    .getByRole('region', { name: site.journeyNow.heading })
    .getByRole('link', { name: `${principle.n} ${principle.title}` })
    .click();
  await expect(page).toHaveURL(`/principles#${principle.id}`);
});

test('the stage line, on Home, is short sentences with no arrows', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the stage line is part of the pinned stage');
  await page.goto('/');
  for (const word of site.path) await expect(page.locator('#stage')).toContainText(`${word}.`);
  // only the line itself: the stage has arrows elsewhere, in a result and in a link
  const line = page.locator('#stage p', { hasText: `${site.path[0]}.` });
  await expect(line).toHaveCount(1);
  await expect(line).toHaveText(site.path.map((word) => `${word}.`).join(' '));
  await expect(line).not.toContainText('→');
});
