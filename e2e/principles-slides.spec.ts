import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import site from '../content/site.json' with { type: 'json' };
import { arrow, expectSlide, numberLink, openDeck, present, principles, slide, tab, toolIndex } from './principles';

const { ui } = site;

test('each slide shows its own content, with a tool tab only where there is a tool', async ({
  page,
}) => {
  await openDeck(page);
  for (const [index, principle] of principles.entries()) {
    const names = [ui.methodTab, ui.storyTab, ...(principle.toolName ? [principle.toolName] : [])];
    await expect(slide(page, index).getByRole('tab', { includeHidden: true })).toHaveText(names);
    for (const text of present(principle.title, principle.belief, principle.stat, principle.statCaption)) {
      await expect(slide(page, index)).toContainText(text);
    }
    await expect(slide(page, index)).toContainText(principle.outcome);
  }
});

test('every tab fits its slide on the narrowest screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await openDeck(page);
  for (const index of principles.keys()) {
    const spill = await slide(page, index).evaluate((element) => {
      const edge = element.querySelector('[role="tablist"]')!.getBoundingClientRect().right;
      return Math.max(
        ...[...element.querySelectorAll('[role="tab"]')].map(
          (button) => button.getBoundingClientRect().right - edge,
        ),
      );
    });
    expect(spill, principles[index]!.title).toBeLessThanOrEqual(0.5);
  }
});

test('tabs show one panel at a time', async ({ page }) => {
  await openDeck(page);
  const first = slide(page, 0);
  const panel = first.getByRole('tabpanel');
  // The method is open when the page opens, and the story is not shown.
  await expect(panel).toHaveCount(1);
  await expect(panel.getByRole('listitem')).toHaveText(principles[0]!.steps);
  await expect(tab(page, 0, ui.methodTab)).toHaveAttribute('aria-selected', 'true');
  await expect(tab(page, 0, ui.storyTab)).toHaveAttribute('aria-selected', 'false');
  await expect(first.getByText(principles[0]!.outcome)).toBeHidden();
  // The tabs run Method, then Story.
  await expect(first.getByRole('tab')).toHaveText([ui.methodTab, ui.storyTab]);

  await tab(page, 0, ui.storyTab).click();
  await expect(panel).toHaveCount(1);
  await expect(panel).toContainText(principles[0]!.outcome);
  await expect(tab(page, 0, ui.storyTab)).toHaveAttribute('aria-selected', 'true');
  await expect(tab(page, 0, ui.methodTab)).toHaveAttribute('aria-selected', 'false');
  // The other slides keep their own tab: method.
  await expect(tab(page, 1, ui.methodTab)).toHaveAttribute('aria-selected', 'true');
});

test('ids are unique and every tab controls a panel', async ({ page }) => {
  await openDeck(page);
  const result = await page.evaluate(() => {
    const ids = [...document.querySelectorAll('[id]')].map((element) => element.id);
    const dangling = [...document.querySelectorAll('[role="tab"]')].filter(
      (element) => !document.getElementById(element.getAttribute('aria-controls')!),
    );
    return { repeated: ids.filter((id, i) => ids.indexOf(id) !== i), dangling: dangling.length };
  });
  expect(result).toEqual({ repeated: [], dangling: 0 });
});

const SCORER = toolIndex('tradeoff');

test('by keyboard alone: the arrows move between tabs, not slides', async ({ page }) => {
  await openDeck(page, `#${principles[SCORER]!.id}`);
  const tool = principles[SCORER]!.toolName!;

  // From the last control above the deck: the deck, then the tabs of the slide on screen.
  const method = tab(page, SCORER, ui.methodTab);
  await arrow(page, 'Next').focus();
  await page.keyboard.press('Tab');
  await expect(page.getByTestId('deck')).toBeFocused();
  await page.keyboard.press('Tab');
  // the first tab is Method, and it is the one that is open
  await expect(method).toBeFocused();
  await expect(method).toHaveAttribute('aria-selected', 'true');
  await page.waitForTimeout(300);
  await expectSlide(page, SCORER);

  await page.keyboard.press('ArrowRight');
  await expect(tab(page, SCORER, ui.storyTab)).toBeFocused();
  await expect(tab(page, SCORER, ui.storyTab)).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('ArrowRight');
  await expect(tab(page, SCORER, tool)).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(method).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(tab(page, SCORER, tool)).toBeFocused();
  await page.keyboard.press('Home');
  await expect(method).toBeFocused();
  await page.keyboard.press('End');
  await expect(tab(page, SCORER, tool)).toBeFocused();
  await expectSlide(page, SCORER);

  // Only the selected tab is in the Tab order, so the next stop is the panel's first control.
  await page.keyboard.press('Tab');
  await expect(slide(page, SCORER).getByRole('slider').first()).toBeFocused();

  await tab(page, SCORER, tool).focus();
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Tab');
  await expect(slide(page, SCORER).getByRole('tabpanel')).toBeFocused();
});

for (const { index, name } of [
  { index: 0, name: ui.storyTab },
  { index: 0, name: ui.methodTab },
  { index: 2, name: principles[2]!.toolName! },
  { index: 3, name: principles[3]!.toolName! },
]) {
  test(`axe finds nothing on slide ${principles[index]!.n} with ${name} open`, async ({ page }) => {
    await openDeck(page, `#${principles[index]!.id}`);
    await tab(page, index, name).click();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations).toEqual([]);
  });
}

test('Tab leaves the deck from the slide on screen, without moving it', async ({ page }) => {
  await openDeck(page, `#${principles[1]!.id}`);
  await tab(page, 1, ui.methodTab).focus();
  await page.keyboard.press('Tab');
  await expect(slide(page, 1).getByRole('tabpanel')).toBeFocused();
  await page.keyboard.press('Tab');
  const stillInDeck = await page.evaluate(() => !!document.activeElement?.closest('article'));
  expect(stillInDeck).toBe(false);
  await page.waitForTimeout(300);
  await expectSlide(page, 1);
});

test('an arrow key from inside a slide keeps focus, and the next one still works', async ({
  page,
}) => {
  await openDeck(page);
  await tab(page, 0, ui.methodTab).focus();
  await page.keyboard.press('Tab');
  await page.keyboard.press('ArrowRight');
  await expectSlide(page, 1);
  await expect(page.getByTestId('deck')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expectSlide(page, 2);
  await page.keyboard.press('Tab');
  await expect(tab(page, 2, ui.methodTab)).toBeFocused();
});

test.describe('keyword zoom', () => {
  const story = (page: Page, index: number) => slide(page, index).locator('p:has(.kw)');
  const running = (page: Page, index: number) =>
    story(page, index).evaluate((element) => element.getAnimations({ subtree: true }).length);
  /** The method is open at first, so the story is chosen. The phone's slide is taller than the screen, so it is scrolled to. */
  const showStory = async (page: Page, index: number) => {
    await tab(page, index, ui.storyTab).click();
    await story(page, index).evaluate((element) => element.scrollIntoView({ block: 'center' }));
  };

  test('does not play while the story is hidden', async ({ page }) => {
    await openDeck(page);
    await page.waitForTimeout(800);
    await expect(story(page, 0)).toBeHidden();
    await expect(story(page, 0)).not.toHaveClass(/kw-play/);
    expect(await running(page, 0)).toBe(0);
  });

  test('plays the first time the story is shown, and never again', async ({ page }) => {
    await openDeck(page);
    await showStory(page, 0);
    await expect(story(page, 0)).toHaveClass(/kw-play/);
    expect(await running(page, 0)).toBeGreaterThan(0);
    // Taken off once the last word has finished.
    await expect(story(page, 0)).not.toHaveClass(/kw-play/, { timeout: 8000 });

    await tab(page, 0, ui.methodTab).click();
    await tab(page, 0, ui.storyTab).click();
    await page.waitForTimeout(300);
    expect(await running(page, 0)).toBe(0);

    await numberLink(page, 1).click();
    await expectSlide(page, 1);
    await numberLink(page, 0).click();
    await expectSlide(page, 0);
    await showStory(page, 0);
    await page.waitForTimeout(300);
    await expect(story(page, 0)).not.toHaveClass(/kw-play/);
    expect(await running(page, 0)).toBe(0);
  });

  test('does not restart when its tab is left during the zoom', async ({ page }) => {
    await openDeck(page);
    await showStory(page, 0);
    await expect(story(page, 0)).toHaveClass(/kw-play/);
    await tab(page, 0, ui.methodTab).click();
    await tab(page, 0, ui.storyTab).click();
    await expect(story(page, 0)).not.toHaveClass(/kw-play/);
    expect(await running(page, 0)).toBe(0);
  });

  test('waits for each slide to be the one on screen', async ({ page }) => {
    await openDeck(page);
    // Watches every story for the whole journey from the first slide to the last.
    await page.evaluate(() => {
      const seen = new Set<string>();
      (window as Window & { played?: Set<string> }).played = seen;
      new MutationObserver((records) => {
        for (const record of records) {
          const element = record.target as Element;
          if (element.classList.contains('kw-play')) seen.add(element.closest('article')!.id);
        }
      }).observe(document.body, { subtree: true, attributeFilter: ['class'] });
    });
    await numberLink(page, 5).click();
    await expectSlide(page, 5);
    await showStory(page, 5);
    await expect(story(page, 5)).toHaveClass(/kw-play/);
    const played = await page.evaluate(() => [
      ...(window as Window & { played?: Set<string> }).played!,
    ]);
    // only the slide whose story was opened, and none of the others on the way
    expect(played).toEqual([principles[5]!.id]);
  });

  test('is still with reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openDeck(page);
    await showStory(page, 0);
    await expect(story(page, 0)).toHaveClass(/kw-play/);
    expect(await running(page, 0)).toBe(0);
  });
});
