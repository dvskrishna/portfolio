import { expect, test, type Page } from '@playwright/test';
import principles from '../content/principles.json' with { type: 'json' };
import site from '../content/site.json' with { type: 'json' };
import { currentStop, goToStop, openHome, stopPositions, withoutStops } from './helpers';

const title = (page: Page) => page.locator('#stage [aria-live] h2');
const number = (page: Page, n: number) =>
  page.getByRole('button', { name: new RegExp(`^Principle 0${n}:`) });
const snapping = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.documentElement).scrollSnapType);
const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY));
const skip = (page: Page) => page.getByRole('button', { name: site.ui.skipToJourney });
const counter = (page: Page, n: number) => page.getByText(`${n} ${site.ui.stepOf} 6`);
const tourLabel = site.heroButtons[1]!.label;

async function expectStop(page: Page, stop: number) {
  await expect.poll(() => currentStop(page)).toBe(stop);
}

/** Asks for a position and reports where the page comes to rest. */
async function restsAt(page: Page, top: number) {
  await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), top);
  await page.waitForTimeout(500);
  return scrollY(page);
}

/** To the stop after 06, which lifts the stops. */
async function passThrough(page: Page) {
  await goToStop(page, 6);
  await goToStop(page, 7);
  await expect(page.locator('html[data-snap]')).toHaveCount(0);
}

/** Positions past the stops: mid-way down what follows, and the very bottom. */
async function expectFreeBelow(page: Page) {
  const bottom = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
  const after = (await stopPositions(page))[7]!;
  for (const top of [after + 137, Math.round((after + bottom) / 2) + 11, bottom]) {
    expect(await restsAt(page, top)).toBe(top);
  }
}

test('while holding, the page cannot rest between stops', async ({ page }) => {
  await openHome(page);
  expect(await snapping(page)).toBe('y mandatory');
  const stops = await stopPositions(page);
  expect(stops).toHaveLength(8);
  for (const top of [90, stops[1]! + 130, stops[3]! - 160, stops[5]! + 70]) {
    await restsAt(page, top);
    expect(await currentStop(page), `asked for ${top}`).toBeGreaterThanOrEqual(0);
  }
});

test('the stops turn through 01 to 06 and back, with the counter and cue', async ({ page }) => {
  await openHome(page);
  const cue = (await page.locator('[data-pin]').count()) ? site.ui.scrollCue : site.ui.swipeCue;
  for (const [index, principle] of principles.entries()) {
    await goToStop(page, index + 1);
    await expect(title(page)).toHaveText(principle.title);
    await expect(counter(page, index + 1)).toBeVisible();
    await expect(page.getByText(index === 5 ? site.ui.continueCue : cue)).toBeVisible();
    await expect(skip(page)).toBeInViewport();
  }
  await goToStop(page, 2);
  await expect(title(page)).toHaveText(principles[1]!.title);
});

test('after passing 06 the page scrolls freely, to the footer too', async ({ page }) => {
  await openHome(page);
  await passThrough(page);
  expect(await snapping(page)).toBe('none');
  await expectFreeBelow(page);
});

test('choosing 06 by button does not lift the stops', async ({ page }) => {
  await openHome(page);
  await goToStop(page, 1);
  await number(page, 6).click();
  await expectStop(page, 6);
  await page.waitForTimeout(600);
  await expect(page.locator('html[data-snap]')).toHaveCount(1);
});

test('a chosen principle moves the page to its stop without passing through the others', async ({ page }) => {
  await openHome(page);
  await goToStop(page, 6);
  await expect(title(page)).toHaveText(principles[5]!.title);
  await page.evaluate(() => {
    const heading = document.querySelector('#stage [aria-live] h2')!;
    const seen: string[] = ((window as unknown as { seen: string[] }).seen = []);
    new MutationObserver(() => seen.push(heading.textContent!)).observe(heading.parentElement!, {
      subtree: true,
      childList: true,
      characterData: true,
    });
  });
  await number(page, 1).click();
  await expectStop(page, 1);
  await page.waitForTimeout(500);
  const seen = await page.evaluate(() => (window as unknown as { seen: string[] }).seen);
  expect([...new Set(seen)]).toEqual([principles[0]!.title]);

  await page.keyboard.press('ArrowRight');
  await expectStop(page, 2);
});

test('the tour moves the page with it, and scrolling by hand stops it', async ({ page }) => {
  // without the scene: the fake clock would otherwise draw hundreds of frames
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest) {
      return type === 'webgl2' ? null : original.call(this, type, ...rest);
    } as typeof original;
  });
  await page.clock.install();
  await openHome(page);
  await goToStop(page, 1);
  await page.getByRole('button', { name: tourLabel }).click();
  await page.clock.runFor(10_100);
  await expect(title(page)).toHaveText(principles[1]!.title);
  await page.clock.runFor(300);
  await expectStop(page, 2);
  await expect(page.getByRole('button', { name: site.ui.tourStop })).toBeVisible();

  await goToStop(page, 4);
  await page.clock.runFor(100);
  await expect(page.getByRole('button', { name: tourLabel })).toBeVisible();
});

test('the hero tour button arrives at 01 with the tour running', async ({ page }) => {
  await openHome(page);
  await page.getByRole('link', { name: tourLabel }).click();
  await expect(page.getByRole('button', { name: site.ui.tourStop })).toBeVisible();
  await expectStop(page, 1);
  await expect(title(page)).toHaveText(principles[0]!.title);
});

test('"Skip to Journey" goes there, lifts the stops, and a later visit has none', async ({ page }) => {
  await openHome(page);
  await goToStop(page, 2);
  await skip(page).click();
  const heading = page.getByRole('heading', { name: site.pageHeadings.journey });
  await expect(heading).toBeFocused();
  await expect(heading).toBeInViewport();
  await expect(page.locator('html[data-snap]')).toHaveCount(0);
  await expect(skip(page)).toHaveCount(0);
  await expectFreeBelow(page);

  const nav = page.getByRole('navigation', { name: 'Pages' });
  await nav.getByRole('link', { name: 'About' }).click();
  await expect(page).toHaveURL('/about');
  await nav.getByRole('link', { name: 'Home' }).click();
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('link', { name: tourLabel })).toBeInViewport();
  await expect(page.locator('[data-steps], html[data-snap]')).toHaveCount(0);
  await page.reload();
  await openHome(page);
  await expect(page.locator('[data-steps], html[data-snap]')).toHaveCount(0);
});

test('no other page snaps', async ({ page }) => {
  await openHome(page);
  await goToStop(page, 2);
  const nav = page.getByRole('navigation', { name: 'Pages' });
  for (const name of ['Journey', 'Writing']) {
    await nav.getByRole('link', { name }).click();
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('html[data-snap]')).toHaveCount(0);
    expect(await snapping(page)).toBe('none');
  }
});

test('reduced motion has no stops, snapping or cue', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openHome(page);
  await expect(page.locator('[data-steps], html[data-snap]')).toHaveCount(0);
  await expect(skip(page)).toHaveCount(0);
});

test('without stops, a visitor who has finished still gets the two states', async ({ page, isMobile }) => {
  test.skip(isMobile, 'pinned layout');
  await withoutStops(page);
  await openHome(page);
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('[data-stage-live]')).toHaveCount(1);
  await expect(page.locator('[data-steps]')).toHaveCount(0);
});

test.describe('keyboard on desktop', () => {
  test.skip(({ isMobile }) => isMobile, 'a keyboard');

  test('each down key goes one stop, through to free scrolling', async ({ page }) => {
    await openHome(page);
    for (let stop = 1; stop <= 7; stop++) {
      await page.keyboard.press(stop % 2 ? 'PageDown' : 'ArrowDown');
      await expectStop(page, stop);
      await page.waitForTimeout(400); // the browser's scroll must finish before the next key
    }
    await expect(page.locator('html[data-snap]')).toHaveCount(0);
  });

  test('the pitch keeps its line breaks all through the change', async ({ page }) => {
    for (const viewport of [
      { width: 1440, height: 860 },
      { width: 1280, height: 720 },
      { width: 1000, height: 620 },
    ]) {
      await page.setViewportSize(viewport);
      await openHome(page);
      await page.evaluate(() => {
        const pitch = [...document.querySelectorAll('main p')].find((p) =>
          p.textContent!.startsWith('I lead AI products'),
        )!;
        const counts: number[] = ((window as unknown as { counts: number[] }).counts = []);
        const record = () => {
          const range = document.createRange();
          range.selectNodeContents(pitch);
          counts.push(new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size);
          if (counts.length < 110) requestAnimationFrame(record);
        };
        record();
      });
      await page.keyboard.press('PageDown');
      await page.waitForTimeout(2_000);
      const counts = await page.evaluate(() => (window as unknown as { counts: number[] }).counts);
      expect(new Set(counts).size, `${viewport.width}: ${[...new Set(counts)]}`).toBe(1);
    }
  });
});

test.describe('phone', () => {
  test.skip(({ isMobile }) => !isMobile, 'phone layout');

  /** A swipe as a finger makes it, with momentum. */
  async function swipeUp(page: Page) {
    const { width, height } = page.viewportSize()!;
    const session = await page.context().newCDPSession(page);
    await session.send('Input.synthesizeScrollGesture', {
      x: width / 2,
      y: height * 0.7,
      xDistance: 0,
      yDistance: -Math.round(height * 0.35),
      gestureSourceType: 'touch',
      speed: 1400,
      preventFling: false,
    });
    await session.detach();
  }

  for (const viewport of [
    { width: 390, height: 750 },
    { width: 390, height: 844 },
    { width: 412, height: 780 },
    { width: 390, height: 664 },
    { width: 360, height: 640 },
    { width: 320, height: 640 },
  ]) {
    test(`the opening fits one screen at ${viewport.width}x${viewport.height}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await openHome(page);
      const bottoms = await page.evaluate(() =>
        [...document.querySelector('[data-steps] > div > div')!.querySelectorAll('p, h1, a, li, img')].map(
          (element) => element.getBoundingClientRect().bottom,
        ),
      );
      expect(Math.max(...bottoms)).toBeLessThanOrEqual(viewport.height + 0.5);
      expect((await stopPositions(page))[1]).toBe(viewport.height - 57);
    });
  }

  for (const viewport of [
    { width: 390, height: 750 },
    { width: 360, height: 640 },
    { width: 320, height: 640 },
  ]) {
    test(`each stop fits ${viewport.width}x${viewport.height} for every principle`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await openHome(page);
      for (let stop = 1; stop <= 6; stop++) {
        await goToStop(page, stop);
        await expect(title(page)).toHaveText(principles[stop - 1]!.title);
        const outside = await page.evaluate(() =>
          [
            ...document.querySelectorAll(
              '#stage p, #stage h2, #stage button, [data-testid="prism-viewport"]',
            ),
          ]
            .filter((element) => !element.closest('[data-testid="prism-fallback"]'))
            .map((element) => ({ text: element.textContent?.slice(0, 30), box: element.getBoundingClientRect() }))
            .filter(({ box }) => box.height > 0 && (box.top < 56.5 || box.bottom > window.innerHeight + 0.5))
            .map(({ text, box }) => `${text} ${Math.round(box.top)}..${Math.round(box.bottom)}`),
        );
        expect(outside, `stop ${stop}`).toEqual([]);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow).toBeLessThanOrEqual(0);
      }
    });
  }

  test('every stop has a link to its own story, reached by swiping', async ({ page }) => {
    await openHome(page);
    for (const principle of principles) {
      await swipeUp(page);
      await expect(
        page.locator('#stage [aria-live]').getByRole('link', { name: site.ui.storyLink }),
      ).toHaveAttribute('href', `/principles#${principle.id}`);
      await page.waitForTimeout(500);
    }
  });

  test('each swipe goes one stop, then the longer text scrolls freely', async ({ page }) => {
    await openHome(page);
    for (let stop = 1; stop <= 7; stop++) {
      await swipeUp(page);
      await expectStop(page, stop);
    }
    await expect(page.locator('html[data-snap]')).toHaveCount(0);
    const more = page.getByTestId('phone-more');
    await expect(more).toContainText(principles[5]!.belief);
    await expect(more).toContainText(site.factsLine);
    await expect(more.getByRole('link', { name: site.ui.storyLink })).toHaveAttribute(
      'href',
      `/principles#${principles[5]!.id}`,
    );
    await expectFreeBelow(page);
  });

  test('a very short phone window keeps the stacked page without stops', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 620 });
    await openHome(page);
    await expect(page.locator('[data-steps], html[data-snap]')).toHaveCount(0);
  });
});

test('the keyword zoom and the announcement wait until the page rests', async ({ page }) => {
  await openHome(page);
  await goToStop(page, 1);
  await page.waitForTimeout(2_000); // past the transition and the first principle's zoom
  await page.evaluate(() => {
    const panel = document.querySelector('#stage [aria-live]')!;
    const log: string[] = ((window as unknown as { log: string[] }).log = []);
    new MutationObserver((records) => {
      for (const record of records) {
        const element = record.target as Element;
        if (record.attributeName === 'aria-busy') log.push(`busy ${element.getAttribute('aria-busy')}`);
        if (record.attributeName === 'class' && element.classList.contains('kw-play')) log.push('play');
      }
    }).observe(panel, { subtree: true, attributes: true });
  });
  // a visitor's scroll that crosses three principles without stopping
  const stops = await stopPositions(page);
  await page.evaluate(async (positions) => {
    document.documentElement.removeAttribute('data-snap');
    for (let y = positions[1]!; y <= positions[4]!; y += 90) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 30));
    }
    window.scrollTo(0, positions[4]!);
  }, stops);
  await expect(title(page)).toHaveText(principles[3]!.title);
  await page.waitForTimeout(600);
  const log = await page.evaluate(() => (window as unknown as { log: string[] }).log);
  expect(log.filter((entry) => entry === 'busy true')).toHaveLength(1);
  expect(log.filter((entry) => entry === 'busy false')).toHaveLength(1);
  expect(log.filter((entry) => entry === 'play').length).toBeLessThanOrEqual(1);
  expect(log.indexOf('busy false')).toBeGreaterThan(log.indexOf('busy true'));
});

test('the peek turn starts only when the prism is fully in view', async ({ page }) => {
  await openHome(page);
  const scene = page.getByTestId('prism-viewport');
  await expect(page.locator('#stage canvas')).toHaveCount(1);
  await page.waitForTimeout(500);
  await expect(scene).not.toHaveAttribute('data-peeked');
  const pinned = (await page.locator('[data-pin]').count()) > 0;
  await goToStop(page, 1);
  if (pinned) {
    await page.waitForTimeout(500); // part-way through the change: still fading in
    await expect(scene).not.toHaveAttribute('data-peeked');
  }
  await expect(scene).toHaveAttribute('data-peeked', '');
});

test('tabbing past the last stop keeps the focused element in view', async ({ page }) => {
  await openHome(page);
  await goToStop(page, 6);
  await page.locator('#stage [data-tour="stage"]').focus();
  const journey = page.getByRole('link', { name: site.ui.fullJourney });
  for (let i = 0; i < 4 && !(await journey.evaluate((e) => e === document.activeElement)); i++) {
    await page.keyboard.press('Tab');
    await page.waitForTimeout(700);
    await expect(page.locator(':focus')).toBeInViewport();
  }
  await expect(journey).toBeFocused();
});

for (const how of ['Back', 'the Home link', 'reload'] as const) {
  test(`returning by ${how} from between the stops starts at the opening`, async ({ page }) => {
    await openHome(page);
    await goToStop(page, 3);
    const nav = page.getByRole('navigation', { name: 'Pages' });
    if (how === 'reload') {
      await page.reload({ waitUntil: 'load' });
    } else {
      await nav.getByRole('link', { name: 'Journey' }).click();
      await expect(page).toHaveURL('/journey');
      if (how === 'Back') await page.goBack();
      else await nav.getByRole('link', { name: 'Home' }).click();
    }
    await expect(page).toHaveURL('/');
    await openHomeReady(page);
    await page.waitForTimeout(600);
    expect(await scrollY(page)).toBe(0);
  });
}

async function openHomeReady(page: Page) {
  await expect(page.locator('[data-steps]')).toHaveCount(1);
}
