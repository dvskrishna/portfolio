import { expect, test, type Page } from '@playwright/test';
import site from '../content/site.json' with { type: 'json' };
import { expectSlide, openDeck, principles, slide, tab, toolIndex } from './principles';

const { tradeoff, qualityCost } = site.tools;
// The slides that carry each tool, wherever the principles put them.
const SCORER = toolIndex('tradeoff');
const CALC = toolIndex('quality-cost');

test.describe('scorer', () => {
  async function open(page: Page) {
    await openDeck(page, `#${principles[SCORER]!.id}`);
    await tab(page, SCORER, principles[SCORER]!.toolName!).click();
    return slide(page, SCORER).getByRole('tabpanel');
  }

  test('starts at the default verdict and updates with the sliders', async ({ page }) => {
    const panel = await open(page);
    const slider = (name: string) => panel.getByRole('slider', { name });
    for (const [name, value] of [
      [tradeoff.sliders.value, '3'],
      [tradeoff.sliders.build, '3'],
      [tradeoff.sliders.run, '2'],
      [tradeoff.sliders.wrong, '4'],
    ] as const) {
      await expect(slider(name)).toHaveValue(value);
    }
    await expect(panel).toContainText(tradeoff.verdicts.scaleBack.heading);
    await expect(panel).toContainText(tradeoff.verdicts.scaleBack.sentence);

    await slider(tradeoff.sliders.value).fill('5');
    await expect(panel).toContainText(tradeoff.verdicts.personInLoop.heading);
    await slider(tradeoff.sliders.wrong).fill('1');
    await expect(panel).toContainText(tradeoff.verdicts.build.sentence);
  });

  test('the arrow keys move a slider, not the slide', async ({ page }) => {
    const panel = await open(page);
    const value = panel.getByRole('slider', { name: tradeoff.sliders.value });
    await value.focus();
    await page.keyboard.press('ArrowRight');
    await expect(value).toHaveValue('4');
    await page.keyboard.press('ArrowLeft');
    await expect(value).toHaveValue('3');
    await page.waitForTimeout(200);
    await expectSlide(page, SCORER);
  });

  test('the arrow keys do nothing to the deck at either end of a slider', async ({ page }) => {
    const panel = await open(page);
    const value = panel.getByRole('slider', { name: tradeoff.sliders.value });
    for (const [end, key] of [
      ['5', 'ArrowRight'],
      ['1', 'ArrowLeft'],
    ] as const) {
      await value.fill(end);
      await value.focus();
      await page.keyboard.press(key);
      await page.waitForTimeout(300);
      await expectSlide(page, SCORER);
    }
  });

  test('a reload starts again from the defaults', async ({ page }) => {
    const panel = await open(page);
    await panel.getByRole('slider', { name: tradeoff.sliders.value }).fill('5');
    await page.reload();
    await expect(page.locator('[data-ready]')).toHaveCount(1);
    await tab(page, SCORER, principles[SCORER]!.toolName!).click();
    await expect(panel.getByRole('slider', { name: tradeoff.sliders.value })).toHaveValue('3');
    await expect(panel).toContainText(tradeoff.verdicts.scaleBack.heading);
  });
});

test.describe('calculator', () => {
  async function open(page: Page) {
    await openDeck(page, `#${principles[CALC]!.id}`);
    await tab(page, CALC, principles[CALC]!.toolName!).click();
    return slide(page, CALC).getByRole('tabpanel');
  }
  const figures = (page: Page) => slide(page, CALC).locator('dd');

  test('starts at $4,500, $1,200 and $3,300', async ({ page }) => {
    const panel = await open(page);
    await expect(figures(page)).toHaveText(['$4,500', '$1,200', '$3,300']);
    await expect(slide(page, CALC).locator('dt')).toHaveText([
      qualityCost.nowLabel,
      qualityCost.cutLabel,
      qualityCost.savedLabel,
    ]);
    await expect(panel).toContainText(qualityCost.options.fix.heading);
  });

  test('updates live, and treats empty or negative input as zero', async ({ page }) => {
    const panel = await open(page);
    const tasks = panel.getByRole('spinbutton', { name: qualityCost.tasksLabel });
    await tasks.fill('20000');
    await expect(figures(page)).toHaveText(['$9,000', '$2,400', '$6,600']);
    await tasks.fill('');
    await expect(figures(page)).toHaveText(['$0', '$0', '$0']);
    await tasks.fill('-5');
    await expect(figures(page)).toHaveText(['$0', '$0', '$0']);
    // The field can be cleared and typed in again.
    await tasks.fill('');
    await tasks.pressSequentially('10000');
    await expect(figures(page)).toHaveText(['$4,500', '$1,200', '$3,300']);
  });

  test('the choice sets the starting design', async ({ page }) => {
    const panel = await open(page);
    const choice = panel.getByRole('combobox', { name: qualityCost.questionLabel });
    for (const key of ['retry', 'harm', 'fix'] as const) {
      await choice.selectOption({ label: qualityCost.options[key].label });
      await expect(panel).toContainText(qualityCost.options[key].heading);
      await expect(panel).toContainText(qualityCost.options[key].sentence);
    }
  });

  test('very large figures stay inside the page', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    const panel = await open(page);
    await panel.getByRole('spinbutton', { name: qualityCost.tasksLabel }).fill('999999999999');
    const outside = await slide(page, CALC).evaluate((element) => {
      const edge = element.getBoundingClientRect().right;
      return [...element.querySelectorAll('dd, input, select')].filter(
        (child) => child.getBoundingClientRect().right > edge + 0.5,
      ).length;
    });
    expect(outside).toBe(0);
  });

  test('the arrow keys in a field do not change the slide', async ({ page }) => {
    const panel = await open(page);
    for (const field of [
      panel.getByRole('spinbutton', { name: qualityCost.tasksLabel }),
      panel.getByRole('combobox'),
    ]) {
      await field.focus();
      for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowRight']) {
        await page.keyboard.press(key);
        await page.waitForTimeout(250);
        await expectSlide(page, CALC);
      }
    }
  });
});
