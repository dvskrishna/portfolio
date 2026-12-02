import { expect, test } from '@playwright/test';
import { threeChunks } from './prism';
import { routes } from './routes';

test.skip(!!process.env.BASE_URL, 'reads the local build output');
test.skip(({ isMobile }) => isMobile, 'the bundle is the same for both sizes');

test('three is not in the initial JavaScript of any page', async ({ request }) => {
  const chunks = threeChunks();
  expect(chunks.length).toBeGreaterThan(0);
  for (const route of routes) {
    const html = await (await request.get(route)).text();
    for (const chunk of chunks) expect(html, `${route} ${chunk}`).not.toContain(chunk);
  }
});

for (const route of routes) {
  test(`${route} ${route === '/' ? 'loads three after first paint' : 'never loads three'}`, async ({ page }) => {
    const chunks = threeChunks();
    await page.goto(route, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1500); // time for link prefetches and the scene
    const result = await page.evaluate((names) => {
      const paint = performance.getEntriesByName('first-contentful-paint')[0]?.startTime;
      const loaded = performance
        .getEntriesByType('resource')
        .filter((entry) => names.some((name) => entry.name.endsWith(name)));
      return { paint, starts: loaded.map((entry) => entry.startTime) };
    }, chunks);
    if (route !== '/') {
      expect(result.starts).toEqual([]);
      return;
    }
    expect(result.starts.length).toBeGreaterThan(0);
    for (const start of result.starts) expect(start).toBeGreaterThan(result.paint!);
  });
}
