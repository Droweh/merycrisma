import { expect, type Page } from '@playwright/test';

export const TOUCH_PROJECTS = new Set([
  'webkit-iphone',
  'webkit-iphone-se',
  'webkit-ipad',
  'chromium-pixel',
]);

interface TestWindow {
  __audioPlays?: string[];
}

export function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  return errors;
}

/** En WebKit de Playwright las peticiones de audio no aparecen en
 *  page.on('request'); este probe confirma que Howler intentó reproducirlas. */
export async function installAudioProbe(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const plays: string[] = [];
    (window as unknown as TestWindow).__audioPlays = plays;
    const original = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
      const src = this.currentSrc || this.src || '';
      if (src) plays.push(src);
      return original.call(this);
    };
  });
}

export async function readAudioPlays(page: Page): Promise<string[]> {
  return page.evaluate(() => (window as unknown as TestWindow).__audioPlays ?? []);
}

export async function openPov(page: Page): Promise<void> {
  await page.goto('./');
  await expect(page.locator('[data-pov="hombre"]')).toBeVisible();
}

export async function waitForReady(page: Page, timeout = 90_000): Promise<void> {
  await expect(page.locator('.intro-action')).toBeVisible({ timeout });
  await page.waitForFunction(
    () => performance.getEntriesByType('mark').some((mark) => mark.name === 'book:ready'),
    undefined,
    { timeout },
  );
  await expect(page.locator('.postext-folio')).toBeVisible();
}

export async function chooseHombreAndWaitReady(page: Page): Promise<void> {
  await page.locator('[data-pov="hombre"]').click();
  await waitForReady(page);
}

export async function spreadLabels(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    [...document.querySelectorAll('.postext-folio-spread > .postext-folio-page')].map((pageEl) => {
      const surface = pageEl.querySelector('canvas[aria-label], img[aria-label]');
      return surface?.getAttribute('aria-label') ?? '';
    }),
  );
}

export function labelsKey(labels: readonly string[]): string {
  return labels.join('|');
}

export async function waitForSpreadChange(
  page: Page,
  beforeKey: string,
  timeout = 60_000,
): Promise<string[]> {
  await page.waitForFunction(
    (key) => {
      const now = [...document.querySelectorAll('.postext-folio-spread > .postext-folio-page')]
        .map(
          (pageEl) =>
            pageEl.querySelector('canvas[aria-label], img[aria-label]')?.getAttribute('aria-label') ??
            '',
        )
        .join('|');
      return now !== key && now.length > 0;
    },
    beforeKey,
    { timeout },
  );
  return spreadLabels(page);
}

export async function expectNoHorizontalOverflow(page: Page, context: string): Promise<void> {
  const sizes = await page.evaluate(() => ({
    documentWidth: document.documentElement.scrollWidth,
    viewportWidth: window.innerWidth,
  }));
  expect(sizes.documentWidth, `${context}: scrollWidth del documento`).toBeLessThanOrEqual(
    sizes.viewportWidth,
  );
}

export async function expectTouchTargets(page: Page): Promise<void> {
  const targets = await page.evaluate(() =>
    [...document.querySelectorAll('button')]
      .filter((button) => {
        if (button.hidden) return false;
        const style = getComputedStyle(button);
        const rect = button.getBoundingClientRect();
        return (
          rect.width > 0 &&
          rect.height > 0 &&
          style.display !== 'none' &&
          style.visibility !== 'hidden'
        );
      })
      .map((button) => {
        const rect = button.getBoundingClientRect();
        return {
          label: button.getAttribute('aria-label') ?? button.textContent?.trim().slice(0, 24) ?? '',
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        };
      }),
  );
  expect(targets.length).toBeGreaterThan(0);
  for (const target of targets) {
    expect(target.width, `${target.label}: ancho táctil`).toBeGreaterThanOrEqual(44);
    expect(target.height, `${target.label}: alto táctil`).toBeGreaterThanOrEqual(44);
  }
}

/** En Chromium headless no hay GPU: WebGL por software a DPR móvil tarda
 *  segundos por fotograma y vuelve frágiles los tests funcionales. El flujo
 *  WebGL se cubre en WebKit (objetivo iOS) y en performance.spec.ts. */
export async function useFlatTurnsOnHeadlessChromium(
  page: Page,
  projectName: string,
): Promise<void> {
  if (projectName.startsWith('chromium')) await forceNoWebgl(page);
}

export async function forceNoWebgl(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const proto = HTMLCanvasElement.prototype as unknown as {
      getContext: (this: HTMLCanvasElement, type: string, ...args: unknown[]) => unknown;
    };
    const original = proto.getContext;
    proto.getContext = function (type, ...args) {
      if (type === 'webgl2' || type === 'webgl') return null;
      return original.call(this, type, ...args);
    };
  });
}
