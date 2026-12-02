import { expect, test } from '@playwright/test';
import { routes } from './routes';
import { isRendererNoise, watchConsole } from './prism';

// Full Chromium, as in prism-console.spec.ts. The warning about a preloaded but unused file comes a
// few seconds after the page has loaded, so each page is watched for longer than that.
test.use({ channel: 'chromium' });

for (const route of [...routes, '/no-such-page']) {
  test(`${route} logs nothing to the console`, async ({ page }) => {
    const messages: string[] = [];
    page.on('console', (message) => {
      if (message.type() !== 'error' && message.type() !== 'warning') return;
      // Chrome logs a page served with status 404 as an error. That one message, for the address
      // itself, is expected; a 404 for anything else on the page is not.
      const ownStatus = route === '/no-such-page' && message.location().url.endsWith(route) && /status of 404/.test(message.text());
      if (!ownStatus && !isRendererNoise(message.text())) messages.push(message.text());
    });
    page.on('pageerror', (error) => messages.push(error.message));
    await page.goto(route);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(4_000);
    expect(messages).toEqual([]);
  });
}

test('moving between the pages logs nothing', async ({ page }) => {
  test.setTimeout(60_000);
  const messages = watchConsole(page);
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Pages' });
  for (const name of ['Principles', 'Journey', 'Writing', 'Projects', 'About', 'Home']) {
    await nav.getByRole('link', { name, exact: true }).click();
    await expect(nav.getByRole('link', { name, exact: true })).toHaveAttribute('aria-current', 'page');
  }
  await page.waitForTimeout(4_000);
  expect(messages).toEqual([]);
});
