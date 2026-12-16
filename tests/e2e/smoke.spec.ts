import { expect, test } from '@playwright/test';
import {
  chooseHombreAndWaitReady,
  collectErrors,
  expectNoHorizontalOverflow,
  expectTouchTargets,
  installAudioProbe,
  labelsKey,
  openPov,
  readAudioPlays,
  spreadLabels,
  useFlatTurnsOnHeadlessChromium,
  waitForReady,
  waitForSpreadChange,
} from './helpers';

test.describe('humo del libro', () => {
  test('de POV a lectura: carga, paso, audio y silencio persistente', async ({
    page,
  }, testInfo) => {
    test.setTimeout(150_000);
    const errors = collectErrors(page);
    await useFlatTurnsOnHeadlessChromium(page, testInfo.project.name);
    await installAudioProbe(page);
    const requests: string[] = [];
    page.on('request', (request) => requests.push(request.url()));

    await openPov(page);
    await expect(page.locator('[data-pov="hombre"]')).toBeVisible();
    await expect(page.locator('[data-pov="mujer"]')).toBeVisible();
    await expectNoHorizontalOverflow(page, 'elección de POV');
    await expectTouchTargets(page);

    expect(requests.filter((url) => /\/audio\//.test(url))).toEqual([]);
    expect(requests.filter((url) => /howler-/.test(url))).toEqual([]);
    expect(await readAudioPlays(page)).toEqual([]);

    await page.locator('[data-pov="hombre"]').click();
    await waitForReady(page);
    expect(
      requests.some((url) => url.endsWith('/images/hombre-retrato.webp')),
      'la ilustración de apertura se carga al elegir POV',
    ).toBe(true);
    const expectedCanvasWidth = testInfo.project.name.endsWith('-desktop') ? 1024 : 768;
    const canvasWidth = await page
      .locator('.postext-folio-page canvas')
      .first()
      .evaluate((canvas) => (canvas as HTMLCanvasElement).width);
    expect(canvasWidth, 'canvas móvil en tablets y teléfonos').toBe(expectedCanvasWidth);
    await expectNoHorizontalOverflow(page, 'libro listo');

    const marks = await page.evaluate(() =>
      Object.fromEntries(
        performance
          .getEntriesByType('mark')
          .map((mark) => [mark.name, mark.startTime]),
      ),
    );
    for (const name of [
      'book:pov-chosen',
      'book:book-built',
      'book:folio-loaded',
      'book:viewer-ready',
      'book:ready',
    ]) {
      expect(marks[name], `marca ${name}`).toBeGreaterThan(0);
    }
    expect(marks['book:book-built']).toBeGreaterThanOrEqual(marks['book:pov-chosen']);
    expect(marks['book:viewer-ready']).toBeGreaterThanOrEqual(marks['book:book-built']);
    expect(marks['book:viewer-ready']).toBeGreaterThanOrEqual(marks['book:folio-loaded']);
    expect(marks['book:ready']).toBeGreaterThanOrEqual(marks['book:viewer-ready']);

    const fonts = await page.evaluate(() => ({
      loaded: document.fonts.status === 'loaded',
      serif: document.fonts.check('32px "Cormorant Garamond"'),
    }));
    expect(fonts).toEqual({ loaded: true, serif: true });

    await expect
      .poll(() => requests.some((url) => /howler-/.test(url)), { timeout: 15_000 })
      .toBe(true);

    const ambientRequested = (): boolean =>
      requests.some((url) => url.endsWith('/audio/ambient.mp3'));
    const greenAmbientRequested = (): boolean =>
      requests.some((url) => url.endsWith('/audio/ambient-verde.mp3'));
    const turnRequested = (): boolean =>
      requests.some((url) => url.endsWith('/audio/page-turn.mp3'));
    if (testInfo.project.name.startsWith('chromium')) {
      await expect.poll(ambientRequested, { timeout: 15_000 }).toBe(true);
      await expect.poll(greenAmbientRequested, { timeout: 15_000 }).toBe(true);
      await expect.poll(turnRequested, { timeout: 15_000 }).toBe(true);
    } else {
      await expect
        .poll(
          async () =>
            ambientRequested() ||
            (await readAudioPlays(page)).some((url) => url.endsWith('/audio/ambient.mp3')),
          { timeout: 15_000 },
        )
        .toBe(true);
    }

    const width = page.viewportSize()?.width ?? 0;
    const single = width < 560;
    const classes = await page.evaluate(() => ({
      folio: document.querySelector('.postext-folio')?.className ?? '',
      spread: document.querySelector('.postext-folio-spread')?.className ?? '',
    }));
    expect(classes.folio.includes('is-single'), 'modo de página según ancho').toBe(single);
    expect(classes.spread).toContain('postext-folio-spread');

    const beforeOpenKey = labelsKey(await spreadLabels(page));
    await page.getByRole('button', { name: 'Comenzar a leer' }).click();
    await expect
      .poll(() =>
        page.evaluate(() =>
          performance.getEntriesByType('mark').some((mark) => mark.name === 'book:opened'),
        ),
      )
      .toBe(true);
    const afterOpenLabels = await waitForSpreadChange(page, beforeOpenKey);
    expect(afterOpenLabels.join(' ')).toContain('Guardas');
    await expect(page.locator('.hud-bottom')).toBeVisible();
    await expect(page.locator('body')).toHaveClass(/is-reading/);
    const surfaceCount = await page
      .locator('.postext-folio-spread > .postext-folio-page canvas')
      .count();
    expect(surfaceCount, 'página visible por pliego').toBe(single ? 1 : 2);
    await expect(page.locator('.intro-space')).toHaveCount(0, { timeout: 10_000 });
    await expectTouchTargets(page);

    const beforeNextKey = labelsKey(await spreadLabels(page));
    const beforeNextHud = await page.locator('.hud-label').textContent();
    await page
      .locator('.hud-bottom')
      .getByRole('button', { name: 'Página siguiente' })
      .click();
    const nextLabels = await waitForSpreadChange(page, beforeNextKey);
    expect(labelsKey(nextLabels)).not.toBe(beforeNextKey);
    await expect(page.locator('.hud-label')).not.toHaveText(beforeNextHud ?? '');

    await expect
      .poll(
        async () =>
          turnRequested() ||
          (await readAudioPlays(page)).some((url) => url.endsWith('/audio/page-turn.mp3')),
        { timeout: 15_000 },
      )
      .toBe(true);

    await page
      .locator('.hud-bottom')
      .getByRole('button', { name: 'Página anterior' })
      .click();
    const prevLabels = await waitForSpreadChange(page, labelsKey(nextLabels));
    expect(labelsKey(prevLabels)).toBe(beforeNextKey);
    await expect(page.locator('.hud-label')).toHaveText(beforeNextHud ?? '');

    const muteButton = page.locator('.hud-top button');
    await expect(muteButton).toHaveAttribute('aria-label', 'Silenciar sonido');
    await muteButton.click();
    await expect(muteButton).toHaveAttribute('aria-label', 'Activar sonido');
    expect(await page.evaluate(() => localStorage.getItem('merycrisma:muted'))).toBe('true');

    await page.reload();
    await expect(page.locator('[data-pov="hombre"]')).toBeVisible();
    await chooseHombreAndWaitReady(page);
    await expect(page.locator('.hud-top button')).toHaveAttribute('aria-label', 'Activar sonido');

    expect(errors).toEqual([]);
  });

  test('navegación por teclado: ilustración de apertura y cierre', async ({
    page,
  }, testInfo) => {
    test.setTimeout(150_000);
    const errors = collectErrors(page);
    await useFlatTurnsOnHeadlessChromium(page, testInfo.project.name);
    await openPov(page);
    await chooseHombreAndWaitReady(page);

    const coverKey = labelsKey(await spreadLabels(page));
    await page.locator('.intro-action').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.hud-bottom')).toBeVisible();
    const openedLabels = await waitForSpreadChange(page, coverKey);
    expect(labelsKey(openedLabels)).not.toBe(coverKey);

    await page.keyboard.press('Home');
    let current = await waitForSpreadChange(page, labelsKey(openedLabels));
    expect(current.join(' ')).toContain('Portada del libro');

    let foundOpening = false;
    for (let step = 0; step < 6; step += 1) {
      if (current.join(' ').includes('Retrato de Demetrio, el escriba')) {
        foundOpening = true;
        break;
      }
      const previousKey = labelsKey(current);
      await page.keyboard.press('ArrowRight');
      current = await waitForSpreadChange(page, previousKey);
    }
    if (!foundOpening) foundOpening = current.join(' ').includes('Retrato de Demetrio, el escriba');
    expect(foundOpening, 'la ilustración de apertura es alcanzable con el teclado').toBe(true);

    await page.keyboard.press('End');
    current = await waitForSpreadChange(page, labelsKey(current));
    expect(current.join(' ')).toContain('Contraportada');

    let foundClosing = false;
    for (let step = 0; step < 5; step += 1) {
      if (current.join(' ').includes('Página final.')) {
        foundClosing = true;
        break;
      }
      const previousKey = labelsKey(current);
      await page.keyboard.press('ArrowLeft');
      current = await waitForSpreadChange(page, previousKey);
    }
    if (!foundClosing) foundClosing = current.join(' ').includes('Página final.');
    expect(foundClosing, 'el cierre es alcanzable con el teclado').toBe(true);
    expect(errors).toEqual([]);
  });
});
