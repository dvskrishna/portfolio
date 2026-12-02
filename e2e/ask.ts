import { expect, type Page } from '@playwright/test';
import faq from '../content/faq.json' with { type: 'json' };
import principles from '../content/principles.json' with { type: 'json' };
import site from '../content/site.json' with { type: 'json' };

export { faq, principles, site };

export const launcher = (page: Page) => page.getByRole('button', { name: site.ask.title });
export const panel = (page: Page) => page.getByRole('dialog', { name: site.ask.title });
export const bubble = (page: Page, text: string) => page.getByRole('button', { name: text, exact: true });
export const answer = (page: Page) => panel(page).locator('[aria-live]');

/** Waits for script, so that the launcher is there. */
export async function openPage(page: Page, route: string) {
  await page.goto(route);
  await expect(launcher(page)).toBeVisible();
}

export async function openPanel(page: Page) {
  await launcher(page).click();
  await expect(panel(page)).toBeVisible();
}

export async function ask(page: Page, question: string) {
  await panel(page).getByRole('textbox').fill(question);
  await panel(page).getByRole('button', { name: site.ask.submit, exact: true }).click();
}
