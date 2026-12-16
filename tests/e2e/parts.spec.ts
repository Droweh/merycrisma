import { expect, test, type Page } from '@playwright/test';
import {
  collectErrors,
  installAudioProbe,
  labelsKey,
  openPov,
  readAudioPlays,
  spreadLabels,
  useFlatTurnsOnHeadlessChromium,
  waitForReady,
  waitForSpreadChange,
} from './helpers';

async function goToNext(page: Page): Promise<string[]> {
  const before = labelsKey(await spreadLabels(page));
  await page.locator('.hud-bottom').getByRole('button', { name: 'Página siguiente' }).click();
  return waitForSpreadChange(page, before);
}

async function goToPartTwo(page: Page, maxSteps: number): Promise<void> {
  for (let step = 0; step < maxSteps; step += 1) {
    if ((await page.locator('.hud-label').textContent())?.trim() === 'Parte II') return;
    await goToNext(page);
  }
  throw new Error('No se llegó a la portadilla de la Parte II.');
}

test.describe('Parte II', () => {
  test.use({ reducedMotion: 'reduce' });

  test('portadilla en recto, HUD verde, vuelta al vino y POV mujer', async ({
    page,
  }, testInfo) => {
    test.skip(
      !['chromium-desktop', 'webkit-iphone'].includes(testInfo.project.name),
      'Cobertura en pliego de escritorio y en página suelta de iPhone',
    );
    test.setTimeout(150_000);
    const errors = collectErrors(page);
    await useFlatTurnsOnHeadlessChromium(page, testInfo.project.name);
    await installAudioProbe(page);
    const requests: string[] = [];
    page.on('request', (request) => requests.push(request.url()));

    await openPov(page);
    await page.locator('[data-pov="hombre"]').click();
    await waitForReady(page);
    const coverKey = labelsKey(await spreadLabels(page));
    await page.locator('.intro-action').click();
    await waitForSpreadChange(page, coverKey);
    await expect(page.locator('.hud-top')).toHaveAttribute('data-hud', 'vino');

    await goToPartTwo(page, 50);
    const labels = await spreadLabels(page);
    expect(labels[labels.length - 1]).toContain('Portadilla de la parte: Parte II.');
    const partTopInk = await page.evaluate(() => {
      const pages = [...document.querySelectorAll('.postext-folio-spread > .postext-folio-page')];
      const canvas = pages[pages.length - 1]?.querySelector('canvas');
      if (!(canvas instanceof HTMLCanvasElement)) return -1;
      const height = Math.round(canvas.height * 0.4);
      const data = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, height).data;
      let count = 0;
      for (let index = 0; index < data.length; index += 4) {
        if (data[index] < 120 && data[index + 1] < 120 && data[index + 2] < 120) count += 1;
      }
      return count;
    });
    expect(partTopInk, 'título de la portadilla en la zona alta').toBeGreaterThan(150);
    await expect(page.locator('.hud-top')).toHaveAttribute('data-hud', 'verde');
    await expect(page.locator('.hud-bottom')).toHaveAttribute('data-hud', 'verde');
    await expect(page.locator('.hud-top')).toHaveClass(/hud-verde/);
    await expect(page.locator('.hud-bottom')).toHaveClass(/hud-verde/);
    await expect(page.locator('body')).toHaveClass(/is-parte-verde/);

    const scene = await page.evaluate(() => {
      const layer = getComputedStyle(document.body, '::before');
      return { opacity: layer.opacity, background: layer.backgroundImage };
    });
    expect(scene.opacity).toBe('1');
    expect(scene.background).toContain('18, 53, 31');

    const colors = await page.evaluate(() => {
      const top = document.querySelector('.hud-top')!;
      const bottom = document.querySelector('.hud-bottom')!;
      const band = (element: Element, pseudo: string) =>
        getComputedStyle(element, pseudo).backgroundImage;
      return {
        label: getComputedStyle(top.querySelector('.hud-label')!).color,
        bands: [
          band(top, '::before'),
          band(top, '::after'),
          band(bottom, '::before'),
          band(bottom, '::after'),
        ],
      };
    });
    expect(colors.label).toContain('201, 226, 152');
    expect(colors.bands).toEqual(['none', 'none', 'none', 'none']);

    await expect
      .poll(
        async () =>
          requests.some((url) => url.endsWith('/audio/ambient-verde.mp3')) ||
          (await readAudioPlays(page)).some((url) => url.endsWith('/audio/ambient-verde.mp3')),
        { timeout: 30_000 },
      )
      .toBe(true);

    const beforePrev = labelsKey(await spreadLabels(page));
    await page.locator('.hud-bottom').getByRole('button', { name: 'Página anterior' }).click();
    await waitForSpreadChange(page, beforePrev);
    await expect(page.locator('.hud-top')).toHaveAttribute('data-hud', 'vino');
    await expect(page.locator('.hud-bottom')).toHaveAttribute('data-hud', 'vino');
    await expect(page.locator('body')).not.toHaveClass(/is-parte-verde/);

    const beforeEnd = labelsKey(await spreadLabels(page));
    await page.keyboard.press('End');
    await waitForSpreadChange(page, beforeEnd);
    for (let step = 0; step < 6; step += 1) {
      if ((await page.locator('.hud-label').textContent())?.trim() === 'El final') break;
      const before = labelsKey(await spreadLabels(page));
      await page.keyboard.press('ArrowLeft');
      await waitForSpreadChange(page, before);
    }
    await expect(page.locator('.hud-label')).toHaveText('El final');
    await expect(page.locator('.hud-top')).toHaveAttribute('data-hud', 'vino');

    await openPov(page);
    await page.locator('[data-pov="mujer"]').click();
    await waitForReady(page);
    const mujerCover = labelsKey(await spreadLabels(page));
    await page.locator('.intro-action').click();
    await waitForSpreadChange(page, mujerCover);
    await goToPartTwo(page, 60);
    const mujerLabels = await spreadLabels(page);
    expect(mujerLabels[mujerLabels.length - 1]).toContain('Portadilla de la parte: Parte II.');
    await expect(page.locator('.hud-top')).toHaveAttribute('data-hud', 'verde');
    expect(errors).toEqual([]);
  });
});
