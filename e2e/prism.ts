import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, type Page } from '@playwright/test';
import { goToStop, openHome, scrollToProgress } from './helpers';

/** The built script files that contain three. */
export function threeChunks(): string[] {
  const directory = join('.next', 'static', 'chunks');
  return (readdirSync(directory, { recursive: true }) as string[])
    .filter((name) => name.endsWith('.js'))
    .filter((name) => readFileSync(join(directory, name), 'utf8').includes('WebGLRenderer'))
    .map((name) => name.split('/').pop()!);
}

export const canvas = (page: Page) => page.locator('#stage canvas');

/** Opens Home, brings State 2 on screen and waits for the prism. */
export async function openPrism(page: Page) {
  await openHome(page);
  if (await page.locator('[data-steps]').count()) await goToStop(page, 1);
  else if (await page.locator('[data-pin]').count()) await scrollToProgress(page, 1);
  else await page.getByTestId('prism-viewport').evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await expect(canvas(page)).toBeVisible();
  await expect(page.getByTestId('prism-fallback')).toHaveCount(0);
}

/** What the scene looks like now. A WebGL canvas cannot be read back, so this is a screenshot. */
export const picture = (page: Page) => page.getByTestId('prism-viewport').screenshot();

/**
 * Every console warning and error, with one exception: the missing site icon. Task 5.4 adds it;
 * remove the exception then.
 */
// Chromium logs this on software-rendered WebGL (SwiftShader), as on a CI runner with no graphics
// chip, even for a page that only clears a canvas. It is ignored only there: with CI set, or with
// SOFTWARE_GL=1. On a real graphics chip nothing is filtered.
const SOFTWARE_RENDERER_NOISE =
  /^\[\.WebGL-[0-9a-fx]+\]GL Driver Message \(OpenGL, Performance, GL_CLOSE_PATH_NV, High\): GPU stall due to ReadPixels/;

export const isRendererNoise = (text: string): boolean =>
  !!(process.env.CI || process.env.SOFTWARE_GL) && SOFTWARE_RENDERER_NOISE.test(text);

export function watchConsole(page: Page): string[] {
  const messages: string[] = [];
  page.on('console', (message) => {
    const text = message.text();
    if ((message.type() === 'error' || message.type() === 'warning') && !isRendererNoise(text)) messages.push(text);
  });
  page.on('pageerror', (error) => messages.push(error.message));
  return messages;
}

/** Counts WebGL draw calls and keeps every WebGL context, without any hook in the app. */
export const spyOnWebGL = (page: Page) =>
  page.addInitScript(() => {
    const state = window as unknown as { draws: number; contexts: WebGL2RenderingContext[] };
    state.draws = 0;
    state.contexts = [];
    const proto = WebGL2RenderingContext.prototype as unknown as Record<string, (...a: unknown[]) => unknown>;
    for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
      const original = proto[name]!;
      proto[name] = function (this: unknown, ...args: unknown[]) {
        state.draws++;
        return original.apply(this, args);
      };
    }
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args: unknown[]) {
      const context = (getContext as (...a: unknown[]) => unknown).apply(this, args);
      if (args[0] === 'webgl2' && context && !state.contexts.includes(context as WebGL2RenderingContext)) {
        state.contexts.push(context as WebGL2RenderingContext);
      }
      return context;
    } as typeof getContext;
  });

export const draws = (page: Page) =>
  page.evaluate(() => (window as unknown as { draws: number }).draws);

/** Draw calls made over the next `ms` milliseconds. */
export async function drawsDuring(page: Page, ms = 500): Promise<number> {
  const before = await draws(page);
  await page.waitForTimeout(ms);
  return (await draws(page)) - before;
}
