import { expect, test, type Page, type TestInfo } from '@playwright/test';
import {
  chooseHombreAndWaitReady,
  collectErrors,
  expectNoHorizontalOverflow,
  expectTouchTargets,
  forceNoWebgl,
  labelsKey,
  openPov,
  spreadLabels,
  waitForSpreadChange,
} from './helpers';

const PHONE_PROJECTS = new Set(['webkit-iphone', 'chromium-pixel']);

function skipNonPhone(testInfo: TestInfo): void {
  test.skip(!PHONE_PROJECTS.has(testInfo.project.name), 'Solo en proyectos de teléfono');
}

interface PageRect {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
}

async function hudOutsideBook(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const folio = document.querySelector('.postext-folio');
    if (!folio) return ['sin folio'];
    const book = folio.getBoundingClientRect();
    const selectors = [
      '.hud-top .hud-title',
      '.hud-top .hud-label',
      '.hud-top button',
      '.hud-bottom button',
      '.hud-bottom .hud-track',
      '.hud-bottom .hud-accent',
    ].join(',');
    const visible = [...document.querySelectorAll(selectors)].filter((element) => {
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      return (
        style.display !== 'none' &&
        style.visibility !== 'hidden' &&
        rect.width > 0 &&
        rect.height > 0
      );
    });
    if (visible.length === 0) return ['HUD sin elementos visibles'];
    const collisions: string[] = [];
    for (const element of visible) {
      const rect = element.getBoundingClientRect();
      if (
        rect.left < book.right - 1 &&
        rect.right > book.left + 1 &&
        rect.top < book.bottom - 1 &&
        rect.bottom > book.top + 1
      ) {
        collisions.push(element.textContent?.trim() || element.getAttribute('aria-label') || '');
      }
    }
    return collisions;
  });
}

async function expectHudOutsideBook(page: Page, context: string): Promise<void> {
  await expect
    .poll(() => hudOutsideBook(page), { message: `HUD sobre el libro en ${context}` })
    .toEqual([]);
}

async function layoutInfo(
  page: Page,
): Promise<{ folio: PageRect; pages: PageRect[]; single: boolean }> {
  return page.evaluate(() => {
    const rectOf = (element: Element): PageRect => {
      const rect = element.getBoundingClientRect();
      return {
        left: rect.left,
        right: rect.right,
        top: rect.top,
        bottom: rect.bottom,
        width: rect.width,
        height: rect.height,
      };
    };
    const folio = document.querySelector('.postext-folio')!;
    return {
      folio: rectOf(folio),
      pages: [...document.querySelectorAll('.postext-folio-spread > .postext-folio-page')].map(
        rectOf,
      ),
      single: folio.classList.contains('is-single'),
    };
  });
}

async function nextSpread(page: Page): Promise<void> {
  const before = labelsKey(await spreadLabels(page));
  await page.locator('.hud-bottom button').nth(1).click();
  await waitForSpreadChange(page, before);
}

async function goToLabel(page: Page, prefix: string): Promise<void> {
  for (let step = 0; step < 10; step += 1) {
    const label = (await page.locator('.hud-label').textContent()) ?? '';
    if (label.startsWith(prefix)) return;
    await nextSpread(page);
  }
  throw new Error(`No se llegó a la página «${prefix}».`);
}

async function inkPixels(page: Page, fraction = 1): Promise<number> {
  return page
    .locator('.postext-folio-spread > .postext-folio-page canvas')
    .first()
    .evaluate((canvas, part) => {
      const surface = canvas as HTMLCanvasElement;
      const height = Math.max(1, Math.round(surface.height * part));
      const data = surface.getContext('2d')!.getImageData(0, 0, surface.width, height).data;
      let count = 0;
      for (let index = 0; index < data.length; index += 4) {
        if (data[index] < 120 && data[index + 1] < 120 && data[index + 2] < 120) count += 1;
      }
      return count;
    }, fraction);
}

test.describe('móvil', () => {
  test('POV: etiquetas 3D/2D, sin scroll automático y título visible', async ({
    page,
  }, testInfo) => {
    skipNonPhone(testInfo);
    test.setTimeout(60_000);
    const errors = collectErrors(page);

    for (const [width, height] of [
      [320, 568],
      [844, 390],
    ] as const) {
      await page.setViewportSize({ width, height });
      await openPov(page);
      await expect(page.locator('[data-view="3d"]')).toHaveText('3D');
      await expect(page.locator('[data-view="2d"]')).toHaveText('2D');
      await expectNoHorizontalOverflow(page, `POV ${width}x${height}`);
      await expectTouchTargets(page);

      const pov = await page.evaluate(() => {
        const space = document.querySelector('.pov-space')!;
        const title = document.querySelector('#pov-title')!.getBoundingClientRect();
        return {
          scrollTop: space.scrollTop,
          titleTop: title.top,
          titleBottom: title.bottom,
          innerHeight: window.innerHeight,
          focusedPov: document.activeElement?.getAttribute('data-pov') ?? null,
        };
      });
      expect(pov.scrollTop, `scroll del POV ${width}x${height}`).toBe(0);
      expect(pov.titleTop, `título del POV ${width}x${height}`).toBeGreaterThanOrEqual(0);
      expect(pov.titleBottom, `título visible ${width}x${height}`).toBeLessThanOrEqual(
        pov.innerHeight,
      );
      expect(pov.focusedPov).toBe('hombre');
      if (await page.locator('[data-view="3d"]').isDisabled()) {
        await expect(page.getByText('Este dispositivo no tiene WebGL2 disponible')).toBeVisible();
      }
    }
    expect(errors).toEqual([]);
  });

  test('2D: HUD fuera de la página en vertical corto, apaisado y giro', async ({
    page,
  }, testInfo) => {
    skipNonPhone(testInfo);
    test.setTimeout(150_000);
    const errors = collectErrors(page);
    if (testInfo.project.name.startsWith('chromium')) await forceNoWebgl(page);

    await page.setViewportSize({ width: 375, height: 553 });
    await openPov(page);
    await page.locator('[data-view="2d"]').click();
    await chooseHombreAndWaitReady(page);
    await page.locator('.intro-action').click();
    await expect(page.locator('.hud-bottom')).toBeVisible();
    await expect(page.locator('.intro-space')).toHaveCount(0, { timeout: 3000 });

    await goToLabel(page, 'Capítulo I');
    expect(await inkPixels(page, 0.4), 'título y primeras líneas impresas arriba').toBeGreaterThan(
      500,
    );

    const sizes = [
      [375, 553],
      [320, 460],
      [667, 320],
      [844, 390],
      [390, 844],
      [810, 1080],
    ] as const;
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(250);
      const context = `${width}x${height}`;
      await expectHudOutsideBook(page, context);
      await expectNoHorizontalOverflow(page, context);
      await expectTouchTargets(page);

      const info = await layoutInfo(page);
      expect(info.pages.length, `páginas visibles en ${context}`).toBeGreaterThan(0);
      for (const rect of info.pages) {
        expect(rect.width, `ancho de página en ${context}`).toBeGreaterThanOrEqual(180);
        expect(rect.height, `alto de página en ${context}`).toBeGreaterThanOrEqual(240);
        expect(rect.left, `borde izquierdo en ${context}`).toBeGreaterThanOrEqual(-1);
        expect(rect.right, `borde derecho en ${context}`).toBeLessThanOrEqual(width + 1);
        expect(rect.top, `borde superior en ${context}`).toBeGreaterThanOrEqual(-1);
        expect(rect.bottom, `borde inferior en ${context}`).toBeLessThanOrEqual(height + 1);
      }
    }
    expect(errors).toEqual([]);
  });

  test('3D: HUD fuera del libro en vertical corto y apaisado', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'webkit-iphone', 'Solo WebKit iPhone con WebGL');
    test.setTimeout(180_000);
    const errors = collectErrors(page);
    await page.setViewportSize({ width: 375, height: 553 });
    await openPov(page);
    await expect(page.locator('[data-view="3d"]')).toHaveAttribute('aria-pressed', 'true');
    await chooseHombreAndWaitReady(page);
    await page.locator('.intro-action').click();
    await expect(page.locator('.hud-bottom')).toBeVisible();
    await expect.poll(() => page.locator('.postext-folio-flip').count()).toBe(1);

    for (const [width, height] of [
      [375, 553],
      [667, 320],
      [844, 390],
      [390, 844],
    ] as const) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(500);
      const context = `${width}x${height}`;
      await expectHudOutsideBook(page, context);
      await expectNoHorizontalOverflow(page, context);
      await expectTouchTargets(page);
      const info = await layoutInfo(page);
      expect(info.folio.width, `ancho del visor en ${context}`).toBeGreaterThanOrEqual(300);
      expect(info.folio.height, `alto del visor en ${context}`).toBeGreaterThanOrEqual(250);
    }
    expect(errors).toEqual([]);
  });

  test('apertura: la intro se va rápido y la dedicatoria se completa pronto', async ({
    page,
  }, testInfo) => {
    skipNonPhone(testInfo);
    test.setTimeout(150_000);
    const errors = collectErrors(page);
    if (testInfo.project.name.startsWith('chromium')) await forceNoWebgl(page);

    await page.setViewportSize({ width: 375, height: 553 });
    await openPov(page);
    await page.locator('[data-view="2d"]').click();
    await chooseHombreAndWaitReady(page);

    const started = Date.now();
    await page.locator('.intro-action').click();
    await expect(page.locator('.intro-space')).toHaveCount(0, { timeout: 2000 });
    expect(Date.now() - started, 'la intro deja de tapar la página').toBeLessThan(800);
    await expect(page.locator('.hud-bottom')).toBeVisible();

    await goToLabel(page, 'Dedicatoria');
    await page.waitForTimeout(1500);
    const early = await inkPixels(page);
    await page.waitForTimeout(1300);
    const late = await inkPixels(page);
    expect(early, 'dedicatoria con tinta').toBeGreaterThan(800);
    expect(
      Math.abs(late - early),
      'la dedicatoria ya está completa a los 1,5 s',
    ).toBeLessThanOrEqual(Math.max(5, late * 0.01));
    expect(errors).toEqual([]);
  });
});
