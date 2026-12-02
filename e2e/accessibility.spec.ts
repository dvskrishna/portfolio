import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { goToStop, openHome, withoutStops } from './helpers';
import { routes } from './routes';

/**
 * Serious and critical violations, as short lines. With `awayFromOpening`, the opening block is
 * left out: on a phone it has scrolled out of sight and is faded, and axe measures that fade.
 */
const serious = async (page: Page, awayFromOpening = false) => {
  const axe = new AxeBuilder({ page });
  if (awayFromOpening) axe.exclude('[class*="heroLayer"]');
  const { violations } = await axe.analyze();
  return violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .flatMap((v) => v.nodes.map((node) => `${v.id}: ${node.target.join(' ')} ${node.failureSummary?.split('\n')[1]?.trim() ?? ''}`));
};

test.describe('Home in each state', () => {
  test('at the opening and at each of the six stops', async ({ page }) => {
    await openHome(page);
    expect(await serious(page), 'opening').toEqual([]);
    const holding = await page.locator('[data-steps]').count();
    test.skip(!holding, 'no stops on this screen');
    for (let stop = 1; stop <= 6; stop++) {
      await goToStop(page, stop);
      await page.waitForTimeout(500);
      expect(await serious(page, true), `stop ${stop}`).toEqual([]);
    }
  });

  test('with the stops lifted, on the stage and below it', async ({ page }) => {
    await withoutStops(page);
    await openHome(page);
    const pinned = await page.locator('[data-pin]').count();
    if (pinned) {
      await page.getByRole('button', { name: /tour/i }).first().click();
      await page.waitForTimeout(2000);
    }
    expect(await serious(page, true), 'stage').toEqual([]);
    await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
    expect(await serious(page, true), 'bottom').toEqual([]);
  });
});

// A walk through each page with the Tab key. It must reach every control that Tab can reach,
// show a focus ring on each, and never get stuck. With WRITE_WALK=1 it writes the order down.
const walks: string[] = [];

for (const route of [...routes, '/no-such-page']) {
  test(`keyboard walk through ${route}`, async ({ page }, testInfo) => {
    await withoutStops(page);
    await page.goto(route);
    await expect(page.locator('main')).toBeAttached();
    await page.evaluate(() => document.fonts.ready);
    if (route === '/principles') await expect(page.locator('[data-ready]')).toHaveCount(1);
    await page.getByRole('button', { name: /ask about my work/i }).waitFor();

    const steps: string[] = [];
    const missing: string[] = [];
    for (let press = 0; press < 140; press++) {
      await page.keyboard.press('Tab');
      const stop = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement;
        if (!el || el === document.body) return null;
        el.setAttribute('data-walked', '');
        const style = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        const name =
          el.getAttribute('aria-label') ||
          (el as HTMLInputElement).placeholder ||
          el.textContent?.trim().replace(/\s+/g, ' ').slice(0, 40) ||
          el.tagName;
        return {
          label: `${el.tagName.toLowerCase()}${el.getAttribute('role') ? `[${el.getAttribute('role')}]` : ''} "${name}"`,
          ring: style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0,
          onScreen: r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight,
        };
      });
      if (!stop) break;
      steps.push(stop.label);
      if (!stop.ring) missing.push(`no focus ring: ${stop.label}`);
      if (!stop.onScreen) missing.push(`not on screen: ${stop.label}`);
    }
    expect(steps.length, 'Tab left the page').toBeGreaterThan(2);
    expect(steps.length, 'Tab never left the page').toBeLessThan(140);
    expect(missing).toEqual([]);

    // Every visible control that Tab can reach was reached.
    const skipped = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('a[href], button, input, select, textarea, [tabindex="0"]')]
        .filter((el) => {
          if (el.hasAttribute('data-walked') || el.closest('[inert], [hidden]')) return false;
          if ((el as HTMLButtonElement).disabled || el.getAttribute('tabindex') === '-1') return false;
          // Tab enters a radio group once; arrow keys move within it.
          if (el instanceof HTMLInputElement && el.type === 'radio') {
            const group = document.querySelectorAll(`input[type="radio"][name="${el.name}"]`);
            if ([...group].some((other) => other.hasAttribute('data-walked'))) return false;
          }
          const r = el.getBoundingClientRect();
          const style = getComputedStyle(el);
          return r.width > 0 && r.height > 0 && style.visibility !== 'hidden' && style.display !== 'none';
        })
        .map((el) => `${el.tagName.toLowerCase()} "${(el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 40)}"`),
    );
    expect(skipped, 'controls Tab did not reach').toEqual([]);

    if (process.env.WRITE_WALK) {
      walks.push(`### ${route} (${testInfo.project.name})\n\n${steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}\n`);
      writeFileSync(
        `docs/review/phase-5/keyboard-walk-${testInfo.project.name}.md`,
        `# Keyboard walk, ${testInfo.project.name}\n\nTab from the top of each page until focus leaves it. Each stop was checked for a visible focus ring and for being on screen.\n\n${walks.join('\n')}`,
      );
    }
  });
}
