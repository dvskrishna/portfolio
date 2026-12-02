import { expect, test, type Page } from '@playwright/test';
import principles from '../content/principles.json' with { type: 'json' };
import site from '../content/site.json' with { type: 'json' };

const tourLabel = site.heroButtons.find((button) => button.action === 'tour')!.label;
const title = (page: Page) => page.locator('#stage [aria-live] h2');
const startButton = (page: Page) => page.getByRole('button', { name: tourLabel });
const stopButton = (page: Page) => page.getByRole('button', { name: site.ui.tourStop });
const number = (page: Page, index: number) =>
  page.getByRole('button', { name: `Principle ${principles[index]!.n}: ${principles[index]!.title}` });

// The timer tests run without the 3D scene: the fake clock also drives animation frames, so each
// ten-second jump would draw hundreds of software-rendered frames. The prism has its own tests.
test.beforeEach(({ page }) =>
  page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest) {
      return type === 'webgl2' ? null : original.call(this, type, ...rest);
    } as typeof original;
  }),
);

async function startTour(page: Page) {
  await page.clock.install();
  await page.goto('/');
  await number(page, 2).click(); // so that starting visibly returns to 01
  await startButton(page).click();
  await expect(title(page)).toHaveText(principles[0]!.title);
  await expect(stopButton(page)).toBeVisible();
}

test('advances every 10 seconds through 06, then stops at 60 seconds', async ({ page }) => {
  await startTour(page);
  await page.clock.runFor(9_000);
  await expect(title(page)).toHaveText(principles[0]!.title);
  await page.clock.runFor(1_100);
  await expect(title(page)).toHaveText(principles[1]!.title);
  for (const principle of principles.slice(2)) {
    await page.clock.runFor(10_000);
    await expect(title(page)).toHaveText(principle.title);
  }
  await expect(stopButton(page)).toBeVisible();
  await page.clock.runFor(10_000);
  await expect(startButton(page)).toBeVisible();
  await expect(title(page)).toHaveText(principles[5]!.title);
});

for (const [how, act] of [
  ['a number button', (page: Page) => number(page, 3).click()],
  ['an arrow key', (page: Page) => page.keyboard.press('ArrowRight')],
  ['the stop button', (page: Page) => stopButton(page).click()],
] as const) {
  test(`${how} stops the tour`, async ({ page }) => {
    await startTour(page);
    await act(page);
    await expect(startButton(page)).toBeVisible();
    const stoppedOn = await title(page).textContent();
    await page.clock.runFor(30_000);
    await expect(title(page)).toHaveText(stoppedOn!);
  });
}

test('leaving the page stops the tour', async ({ page }) => {
  await startTour(page);
  const nav = page.getByRole('navigation', { name: 'Pages' });
  await nav.getByRole('link', { name: 'Journey' }).click();
  await expect(page).toHaveURL('/journey');
  await page.clock.runFor(30_000);
  await nav.getByRole('link', { name: 'Home' }).click();
  await expect(startButton(page)).toBeVisible();
  await expect(title(page)).toHaveText(principles[0]!.title);
});

test('the hero button goes to State 2 and starts the tour there', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: tourLabel }).click();
  await expect(stopButton(page)).toBeVisible();
  await expect(stopButton(page)).toBeInViewport();
  await expect(page).toHaveURL('/');
});
