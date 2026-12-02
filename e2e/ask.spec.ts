import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { ask, answer, bubble, faq, launcher, openPage, openPanel, panel, principles, site } from './ask';
import { expectHash, expectSlide, openDeck } from './principles';

const prepared = (id: string) => faq.find((entry) => entry.id === id)!;

test.describe('the button and its bubble', () => {
  test('the bubble follows the page', async ({ page, isMobile }) => {
    test.skip(isMobile, 'the bubble is hidden on phones');
    await openPage(page, '/journey');
    await expect(bubble(page, site.ask.pagePrompts.journey)).toBeVisible();
    for (const [route, key] of [
      ['/writing', 'writing'],
      ['/projects', 'projects'],
      ['/about', 'about'],
    ] as const) {
      await openPage(page, route);
      await expect(bubble(page, site.ask.pagePrompts[key])).toBeVisible();
    }
    await openPage(page, '/no-such-page');
    await expect(bubble(page, site.ask.defaultPrompt)).toBeVisible();
  });

  test('on Home it follows the principle on show, and is the page prompt after leaving', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'the bubble is hidden on phones');
    await openPage(page, '/');
    await expect(bubble(page, principles[0]!.askPrompt)).toBeVisible();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (let press = 0; press < 3; press++) await page.keyboard.press('ArrowRight');
    await expect(bubble(page, principles[3]!.askPrompt)).toBeVisible();

    await page.getByRole('navigation', { name: 'Pages' }).getByRole('link', { name: 'Journey' }).click();
    await expect(bubble(page, site.ask.pagePrompts.journey)).toBeVisible();
    await expect(page.getByRole('button', { name: principles[3]!.askPrompt })).toHaveCount(0);
  });

  test('on Principles it follows the slide', async ({ page, isMobile }) => {
    test.skip(isMobile, 'the bubble is hidden on phones');
    await openDeck(page);
    await expect(bubble(page, principles[0]!.askPrompt)).toBeVisible();
    await page.getByRole('button', { name: 'Next principle' }).click();
    await page.getByRole('button', { name: 'Next principle' }).click();
    await expect(bubble(page, principles[2]!.askPrompt)).toBeVisible();
  });

  test('the bubble is hidden on a phone and the button is not', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'phone only');
    await openPage(page, '/about');
    await expect(launcher(page)).toBeVisible();
    await expect(page.getByRole('button', { name: site.ask.pagePrompts.about })).toBeHidden();
  });

  test('without script nothing is shown', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
    const page = await context.newPage();
    await page.goto('/about');
    await expect(page.getByRole('button', { name: site.ask.title })).toHaveCount(0);
    await expect(page.getByRole('dialog', { includeHidden: true })).toHaveCount(0);
    await context.close();
  });
});

test.describe('the panel', () => {
  test('a prepared question shows its answer and its source', async ({ page }) => {
    await openPage(page, '/about');
    await openPanel(page);
    await panel(page).getByRole('button', { name: prepared('teams-led').question }).click();
    await expect(answer(page)).toContainText(prepared('teams-led').answer);
    // This answer's source is a page, not a principle, so it is shown as text.
    await expect(answer(page)).toContainText(`${site.ask.fromLabel} ${prepared('teams-led').source}`);
    // A principle's answer links to its slide.
    await panel(page).getByRole('button', { name: prepared(principles[1]!.faqId).question }).click();
    await expect(answer(page).getByRole('link', { name: prepared(principles[1]!.faqId).source })).toHaveAttribute(
      'href',
      `/principles#${principles[1]!.id}`,
    );
  });

  test('the chip for the principle on show comes first', async ({ page }) => {
    await openDeck(page, `#${principles[4]!.id}`);
    await openPanel(page);
    const first = panel(page).getByRole('button').nth(1);
    await expect(first).toHaveText(prepared(principles[4]!.faqId).question);
  });

  test('a typed question is answered from the prepared answers first', async ({ page }) => {
    await openPage(page, '/projects');
    await openPanel(page);
    await ask(page, 'what teams did you lead');
    await expect(answer(page)).toContainText(prepared('teams-led').answer);
  });

  test('then from the site, with a link to where it is', async ({ page }) => {
    await openPage(page, '/projects');
    await openPanel(page);
    await ask(page, 'triage');
    await expect(answer(page)).toContainText(site.ask.closestLabel);
    await expect(answer(page).getByRole('link')).toHaveAttribute('href', `/principles#${principles[0]!.id}`);
    await expect(answer(page).getByRole('link')).toContainText(principles[0]!.title);
  });

  test('and otherwise says so, with the email address', async ({ page }) => {
    await openPage(page, '/projects');
    await openPanel(page);
    await ask(page, 'What is your salary expectation?');
    await expect(answer(page)).toContainText(site.ask.noAnswer);
    await expect(answer(page).getByRole('link', { name: site.email })).toHaveAttribute('href', `mailto:${site.email}`);
  });

  test('an empty question does nothing', async ({ page }) => {
    await openPage(page, '/projects');
    await openPanel(page);
    await ask(page, '   ');
    await expect(answer(page)).toBeEmpty();
  });

  test('the bubble opens the answer for the principle on show', async ({ page, isMobile }) => {
    test.skip(isMobile, 'the bubble is hidden on phones');
    await openDeck(page, `#${principles[3]!.id}`);
    await bubble(page, principles[3]!.askPrompt).click();
    await expect(panel(page)).toBeVisible();
    await expect(answer(page)).toContainText(prepared(principles[3]!.faqId).answer);
  });

  test('the bubble on another page just opens the panel', async ({ page, isMobile }) => {
    test.skip(isMobile, 'the bubble is hidden on phones');
    await openPage(page, '/about');
    await bubble(page, site.ask.pagePrompts.about).click();
    await expect(panel(page)).toBeVisible();
    await expect(answer(page)).toBeEmpty();
  });

  test('the button toggles it', async ({ page }) => {
    await openPage(page, '/about');
    await openPanel(page);
    await launcher(page).click();
    await expect(panel(page)).toBeHidden();
  });

  test('is labelled, takes focus on opening and returns it on closing', async ({ page }) => {
    await openPage(page, '/about');
    await launcher(page).focus();
    await page.keyboard.press('Enter');
    await expect(panel(page)).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(panel(page)).toBeHidden();
    await expect(launcher(page)).toBeFocused();

    await page.keyboard.press('Enter');
    await panel(page).getByRole('button', { name: 'Close' }).click();
    await expect(launcher(page)).toBeFocused();
  });

  test('closes with Escape from the field, and from a bubble returns to the bubble', async ({
    page,
    isMobile,
  }) => {
    await openPage(page, '/about');
    await openPanel(page);
    await panel(page).getByRole('textbox').focus();
    await page.keyboard.press('Escape');
    await expect(panel(page)).toBeHidden();
    if (isMobile) return;
    const text = site.ask.pagePrompts.about;
    await bubble(page, text).focus();
    await page.keyboard.press('Enter');
    await expect(panel(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(bubble(page, text)).toBeFocused();
  });

  test('keeps the keys it is typed with to itself on Home', async ({ page }) => {
    await openPage(page, '/');
    await openPanel(page);
    const field = panel(page).getByRole('textbox');
    await field.focus();
    await page.keyboard.type('a b c');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowLeft');
    await page.waitForTimeout(400);
    await expect(field).toHaveValue('a b c');
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    // the principle on show did not change either
    await expect(page.getByRole('button', { name: `Principle ${principles[0]!.n}: ${principles[0]!.title}` }).first()).toHaveAttribute('aria-current', 'true');
  });

  test('a link to another slide, from Principles, moves the deck and closes the panel', async ({ page }) => {
    await openDeck(page);
    await openPanel(page);
    await ask(page, 'weekly dashboard');
    await answer(page).getByRole('link').click();
    await expect(panel(page)).toBeHidden();
    await expectHash(page, 1);
    await expectSlide(page, 1);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });

  test('a link to another page goes there', async ({ page }) => {
    await openPage(page, '/about');
    await openPanel(page);
    await ask(page, 'weekly dashboard');
    await answer(page).getByRole('link').click();
    await expect(page).toHaveURL(`/principles#${principles[1]!.id}`);
    await expect(panel(page)).toBeHidden();
    await expectSlide(page, 1);
  });

  test('is not covered by the page and fits the screen', async ({ page }) => {
    await openPage(page, '/about');
    await openPanel(page);
    const box = (await panel(page).boundingBox())!;
    const { width, height } = page.viewportSize()!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    expect(box.y + box.height).toBeLessThanOrEqual(height);
  });
});

test.describe('what is loaded', () => {
  test('nothing for search before the panel opens, and nothing more when asking', async ({ page }) => {
    const requests: string[] = [];
    const reads: Array<Promise<string>> = [];
    const scripts = async () => Promise.all(reads);
    page.on('request', (request) => requests.push(request.url()));
    page.on('response', (response) => {
      if (response.url().endsWith('.js')) reads.push(response.text().catch(() => ''));
    });
    await openPage(page, '/about');
    await page.waitForLoadState('networkidle');
    expect(requests.filter((url) => url.includes('ask-index'))).toEqual([]);
    // a phrase from the search code
    const marker = 'about tell please much many any some';
    expect((await scripts()).filter((text) => text.includes(marker))).toEqual([]);

    await openPanel(page);
    await expect.poll(() => requests.filter((url) => url.includes('ask-index')).length).toBe(1);
    await expect
      .poll(async () => (await scripts()).filter((text) => text.includes(marker)).length)
      .toBe(1);
    await page.waitForLoadState('networkidle');
    const settled = requests.length;

    await ask(page, 'triage');
    await expect(answer(page)).toContainText(site.ask.closestLabel);
    await ask(page, 'zxcvbn qwerty');
    await expect(answer(page)).toContainText(site.ask.noAnswer);
    await page.waitForLoadState('networkidle');
    expect(requests.length).toBe(settled);
  });

  test('the index holds no unpublished post', async ({ request }) => {
    const records = (await (await request.get('/ask-index.json')).json()) as Array<{ id: string; url: string }>;
    expect(records.filter((record) => record.id.startsWith('post-'))).toEqual([]);
    expect(records.filter((record) => record.id.startsWith('principle-'))).toHaveLength(6);
    expect(JSON.stringify(records)).not.toContain('[[');
  });
});

test.describe('the page with the panel open', () => {
  for (const route of ['/', '/principles', '/about', '/journey']) {
    test(`${route} has no serious or critical axe violations`, async ({ page }) => {
      await openPage(page, route);
      await openPanel(page);
      await ask(page, 'triage');
      await expect(answer(page)).toContainText(site.ask.closestLabel);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
    });
  }
});

test.describe('the button covers no control', () => {
  const covered = (page: import('@playwright/test').Page) =>
    page.evaluate(() => {
      const asker = document.querySelector('[class*="asker"]')!;
      const boxes = [...asker.querySelectorAll('button')]
        .filter((element) => element.getClientRects().length > 0 && !element.closest('[role="dialog"]'))
        .map((element) => element.getBoundingClientRect());
      const hits: string[] = [];
      for (const element of document.querySelectorAll('a[href], button, input, select, [role="tab"]')) {
        if (asker.contains(element) || element.closest('footer, [inert]')) continue;
        const style = getComputedStyle(element);
        if (style.visibility === 'hidden') continue;
        // an element on a layer that is faded out is not on show
        let layer: Element | null = element;
        let faded = false;
        while (layer && !faded) {
          faded = getComputedStyle(layer).opacity === '0' || getComputedStyle(layer).display === 'none';
          layer = layer.parentElement;
        }
        if (faded) continue;
        const r = element.getBoundingClientRect();
        if (!r.width || !r.height || r.bottom < 0 || r.top > innerHeight) continue;
        for (const a of boxes) {
          const w = Math.min(r.right, a.right) - Math.max(r.left, a.left);
          const h = Math.min(r.bottom, a.bottom) - Math.max(r.top, a.top);
          if (w > 4 && h > 4) hits.push(`${element.tagName} ${(element.getAttribute('aria-label') ?? element.textContent ?? '').trim().slice(0, 30)}`);
        }
      }
      return hits;
    });

  for (const size of [
    { width: 390, height: 664 },
    { width: 360, height: 640 },
    { width: 320, height: 640 },
    { width: 1440, height: 860 },
    { width: 1280, height: 720 },
    { width: 1000, height: 620 },
  ]) {
    test(`on Home and the deck at ${size.width}x${size.height}`, async ({ page }, testInfo) => {
      test.skip((size.width < 500) !== testInfo.project.name.startsWith('phone'), 'one project per size');
      await page.setViewportSize(size);
      await openPage(page, '/');
      await page.waitForTimeout(500);
      expect(await covered(page), 'opening').toEqual([]);
      // each stop of Home, on a phone and in a window wide enough for the pinned stage
      const stops = await page.locator('[class*="stops"] i').count();
      expect(stops, 'the stops are there').toBeGreaterThan(6);
      for (let stop = 1; stop < stops; stop++) {
        await page.evaluate((index) => {
          const marker = document.querySelectorAll('[class*="stops"] i')[index]!;
          window.scrollTo({ top: marker.getBoundingClientRect().top + window.scrollY - 57, behavior: 'instant' });
        }, stop);
        await page.waitForTimeout(size.width >= 1000 ? 1500 : 400);
        expect(await covered(page), `stop ${stop}`).toEqual([]);
      }
      await openDeck(page);
      for (const name of [site.ui.storyTab, site.ui.methodTab]) {
        await page.getByRole('tab', { name }).first().click();
        expect(await covered(page), `deck ${name}`).toEqual([]);
      }
    });
  }
});
