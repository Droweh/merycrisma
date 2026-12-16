import { expect, test, type Page } from '@playwright/test';
import {
  chooseHombreAndWaitReady,
  collectErrors,
  expectNoHorizontalOverflow,
  expectTouchTargets,
  forceNoWebgl,
  labelsKey,
  openPov,
  spreadLabels,
  TOUCH_PROJECTS,
  waitForSpreadChange,
} from './helpers';

async function touchTarget(page: Page) {
  const locator = page.locator('.postext-folio-spread > .postext-folio-page').last();
  const box = await locator.boundingBox();
  if (!box) throw new Error('No hay una página visible para el gesto táctil.');
  return { locator, box };
}

async function tapPage(page: Page): Promise<void> {
  const { locator, box } = await touchTarget(page);
  const x = box.x + box.width * 0.75;
  const y = box.y + box.height / 2;
  await locator.dispatchEvent('pointerdown', {
    pointerType: 'touch',
    pointerId: 21,
    isPrimary: true,
    button: 0,
    buttons: 1,
    clientX: x,
    clientY: y,
  });
  await locator.dispatchEvent('pointerup', {
    pointerType: 'touch',
    pointerId: 21,
    isPrimary: true,
    button: 0,
    buttons: 0,
    clientX: x,
    clientY: y,
  });
}

async function swipePage(page: Page, direction: 'left' | 'right', pointerId: number): Promise<void> {
  const { locator, box } = await touchTarget(page);
  const y = box.y + box.height / 2;
  const startX = box.x + box.width * (direction === 'left' ? 0.75 : 0.25);
  const endX = startX + (direction === 'left' ? -100 : 100);
  await locator.dispatchEvent('pointerdown', {
    pointerType: 'touch',
    pointerId,
    isPrimary: true,
    button: 0,
    buttons: 1,
    clientX: startX,
    clientY: y,
  });
  await locator.dispatchEvent('pointerup', {
    pointerType: 'touch',
    pointerId,
    isPrimary: true,
    button: 0,
    buttons: 0,
    clientX: endX,
    clientY: y,
  });
}

test.describe('compatibilidad', () => {
  test('sin WebGL2: giro plano, limpieza y giros rápidos', async ({ page }) => {
    test.setTimeout(120_000);
    const errors = collectErrors(page);
    await forceNoWebgl(page);
    await openPov(page);
    await expect(page.locator('[data-view="3d"]')).toBeDisabled();
    await expect(page.locator('[data-view="2d"]')).toHaveAttribute('aria-pressed', 'true');
    await chooseHombreAndWaitReady(page);

    const width = page.viewportSize()?.width ?? 0;
    const single = width < 560;
    const classes = await page.evaluate(() => ({
      spread: document.querySelector('.postext-folio-spread')?.className ?? '',
    }));
    expect(classes.spread).not.toContain('is-gl');
    await expect(page.locator('.postext-folio-flip')).toHaveCount(0);

    const beforeOpenKey = labelsKey(await spreadLabels(page));
    await page.locator('.intro-action').click();
    const overlay = page.locator('.folio-2d-turn');
    await expect(overlay).toHaveCount(1);
    const overlayClass = await overlay.getAttribute('class');
    expect(overlayClass).toContain('folio-2d-turn');
    expect(overlayClass?.includes('is-single')).toBe(single);
    await expect(page.locator('.folio-2d-turn .folio-2d-leaf')).toHaveCount(1);
    expect(
      await page.locator('.folio-2d-turn .folio-2d-base > .postext-folio-page').count(),
    ).toBe(single ? 1 : 2);
    expect(labelsKey(await spreadLabels(page))).not.toBe(beforeOpenKey);
    await expect(overlay).toHaveCount(0, { timeout: 5000 });
    expect(await page.locator('.is-flat-turn-hide-left').count()).toBe(0);

    const beforeRapidKey = labelsKey(await spreadLabels(page));
    for (let step = 0; step < 3; step += 1) {
      await page.keyboard.press('ArrowRight');
    }
    await expect(overlay).toHaveCount(1);
    expect(labelsKey(await spreadLabels(page))).not.toBe(beforeRapidKey);
    await expect(overlay).toHaveCount(0, { timeout: 5000 });
    const leftovers = await page.evaluate(() => ({
      hideLeft: document.querySelectorAll('.is-flat-turn-hide-left').length,
      overlayNodes: document.querySelectorAll('.folio-2d-turn, .folio-2d-leaf, .folio-2d-base')
        .length,
      outsideCanvases: [...document.querySelectorAll('canvas')].filter(
        (canvas) => !canvas.closest('.postext-folio-spread'),
      ).length,
    }));
    expect(leftovers).toEqual({ hideLeft: 0, overlayNodes: 0, outsideCanvases: 0 });
    expect(errors).toEqual([]);
  });

  test('teléfono apaisado usa canvas móvil', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'webkit-iphone', 'Solo en el proyecto iPhone');
    test.setTimeout(120_000);
    const errors = collectErrors(page);
    await page.setViewportSize({ width: 844, height: 390 });
    await forceNoWebgl(page);
    await openPov(page);
    await chooseHombreAndWaitReady(page);
    const canvasWidth = await page
      .locator('.postext-folio-page canvas')
      .first()
      .evaluate((canvas) => (canvas as HTMLCanvasElement).width);
    expect(canvasWidth, 'canvas móvil en teléfono apaisado').toBe(768);
    expect(errors).toEqual([]);
  });

  test('elige la vista 2D sin usar WebGL', async ({ page }) => {
    test.setTimeout(120_000);
    const errors = collectErrors(page);
    await openPov(page);
    await expectTouchTargets(page);
    const choice2d = page.locator('[data-view="2d"]');
    const choice3d = page.locator('[data-view="3d"]');
    await choice2d.click();
    await expect(choice2d).toHaveAttribute('aria-pressed', 'true');
    await expect(choice3d).toHaveAttribute('aria-pressed', 'false');
    await chooseHombreAndWaitReady(page);

    const gl = await page.evaluate(() => ({
      spread: document.querySelector('.postext-folio-spread')?.className ?? '',
      flipCanvas: document.querySelectorAll('.postext-folio-flip').length,
    }));
    expect(gl.spread).not.toContain('is-gl');
    expect(gl.flipCanvas).toBe(0);

    const beforeOpenKey = labelsKey(await spreadLabels(page));
    await page.locator('.intro-action').click();
    await expect(page.locator('.folio-2d-turn')).toHaveCount(1);
    expect(labelsKey(await spreadLabels(page))).not.toBe(beforeOpenKey);
    await expect(page.locator('.folio-2d-turn')).toHaveCount(0, { timeout: 5000 });
    expect(errors).toEqual([]);
  });

  test.describe('movimiento reducido', () => {
    test.use({ reducedMotion: 'reduce' });

    test('desactiva el giro 3D y las animaciones', async ({ page }) => {
      const errors = collectErrors(page);
      await openPov(page);
      expect(
        await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches),
      ).toBe(true);
      const povAnimation = await page
        .locator('.pov-option')
        .first()
        .evaluate((element) => getComputedStyle(element).animationName);
      expect(povAnimation).toBe('none');

      await chooseHombreAndWaitReady(page);
      const styles = await page.evaluate(() => ({
        introTransition: getComputedStyle(document.querySelector('.intro-space')!).transitionDuration,
        hudAnimation: getComputedStyle(document.querySelector('.hud-label')!).animationName,
        spread: document.querySelector('.postext-folio-spread')?.className ?? '',
        flipCanvas: document.querySelectorAll('.postext-folio-flip').length,
      }));
      expect(styles.introTransition).toBe('0s');
      expect(styles.hudAnimation).toBe('none');
      expect(styles.spread).not.toContain('is-gl');
      expect(styles.flipCanvas).toBe(0);

      const beforeOpenKey = labelsKey(await spreadLabels(page));
      await page.locator('.intro-action').click();
      const opened = await waitForSpreadChange(page, beforeOpenKey);
      expect(labelsKey(opened)).not.toBe(beforeOpenKey);
      await expect(page.locator('.folio-2d-turn')).toHaveCount(0);
      await expect(page.locator('.postext-folio-flip')).toHaveCount(0);
      await page.waitForTimeout(250);
      await expect(page.locator('.folio-2d-turn')).toHaveCount(0);
      await expect(page.locator('.postext-folio-flip')).toHaveCount(0);

      const beforeNextKey = labelsKey(await spreadLabels(page));
      await page.keyboard.press('ArrowRight');
      const next = await waitForSpreadChange(page, beforeNextKey);
      expect(labelsKey(next)).not.toBe(beforeNextKey);
      await expect(page.locator('.folio-2d-turn')).toHaveCount(0);
      await expect(page.locator('.postext-folio-flip')).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  });

  test('toque y deslizamiento pasan página (sin WebGL2)', async ({ page }, testInfo) => {
    test.skip(!TOUCH_PROJECTS.has(testInfo.project.name), 'Solo en proyectos táctiles');
    test.setTimeout(120_000);
    const errors = collectErrors(page);
    await forceNoWebgl(page);
    await openPov(page);
    await chooseHombreAndWaitReady(page);

    const beforeOpenKey = labelsKey(await spreadLabels(page));
    await page.locator('.intro-action').click();
    expect(labelsKey(await spreadLabels(page))).not.toBe(beforeOpenKey);
    await expect(page.locator('.folio-2d-turn')).toHaveCount(0, { timeout: 5000 });

    const beforeTapKey = labelsKey(await spreadLabels(page));
    await tapPage(page);
    const afterTapKey = labelsKey(await spreadLabels(page));
    expect(afterTapKey).not.toBe(beforeTapKey);
    await expect(page.locator('.folio-2d-turn')).toHaveCount(1);
    await expect(page.locator('.folio-2d-turn')).toHaveCount(0, { timeout: 5000 });

    await swipePage(page, 'left', 31);
    const afterSwipeKey = labelsKey(await spreadLabels(page));
    expect(afterSwipeKey).not.toBe(afterTapKey);
    await expect(page.locator('.folio-2d-turn')).toHaveCount(1);
    await expect(page.locator('.folio-2d-turn')).toHaveCount(0, { timeout: 5000 });

    await swipePage(page, 'right', 32);
    expect(labelsKey(await spreadLabels(page))).toBe(afterTapKey);
    await expect(page.locator('.folio-2d-turn')).toHaveCount(1);
    await expect(page.locator('.folio-2d-turn')).toHaveCount(0, { timeout: 5000 });
    expect(errors).toEqual([]);
  });

  test('viewport-fit=cover, zonas seguras y estilos iOS', async ({ page }) => {
    const errors = collectErrors(page);
    await openPov(page);
    const info = await page.evaluate(() => {
      const meta = document.querySelector('meta[name="viewport"]')?.getAttribute('content') ?? '';
      const html = getComputedStyle(document.documentElement);
      const povStyle = getComputedStyle(document.querySelector('.pov-content')!);
      const rules = [...document.styleSheets].flatMap((sheet) => {
        try {
          return [...sheet.cssRules];
        } catch {
          return [];
        }
      });
      const css = rules.map((rule) => rule.cssText).join('\n');
      const viewportEl = document.querySelector('.min-h-viewport');
      return {
        meta,
        cssSafeTop: css.includes('safe-area-inset-top'),
        cssSafeBottom: css.includes('safe-area-inset-bottom'),
        cssDvh: css.includes('100dvh'),
        povPaddingTop: parseFloat(povStyle.paddingTop),
        povPaddingBottom: parseFloat(povStyle.paddingBottom),
        minHeight: viewportEl ? parseFloat(getComputedStyle(viewportEl).minHeight) : 0,
        innerHeight: window.innerHeight,
        textAdjust:
          (html as unknown as { webkitTextSizeAdjust?: string }).webkitTextSizeAdjust ?? null,
      };
    });
    expect(info.meta).toContain('width=device-width');
    expect(info.meta).toContain('viewport-fit=cover');
    expect(info.cssSafeTop).toBe(true);
    expect(info.cssSafeBottom).toBe(true);
    expect(info.cssDvh).toBe(true);
    expect(info.povPaddingTop).toBeGreaterThanOrEqual(48);
    expect(info.povPaddingBottom).toBeGreaterThanOrEqual(48);
    expect(info.minHeight).toBeGreaterThanOrEqual(info.innerHeight - 1);
    if (info.textAdjust !== null) expect(info.textAdjust).toBe('100%');
    await expectNoHorizontalOverflow(page, 'elección de POV');
    expect(errors).toEqual([]);
  });
});
