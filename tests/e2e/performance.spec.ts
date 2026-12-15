import { expect, test, type Page } from '@playwright/test';
import { collectErrors, labelsKey, openPov, spreadLabels, waitForReady } from './helpers';

// Umbrales holgados a propósito: en CI sin GPU el render es por software y
// solo deben fallar bloqueos o regresiones claras, no variaciones de la máquina.
const LOAD_MS_BUDGET = 60_000;
const REQUEST_BUDGET = 14;
const LONG_TASK_COUNT_BUDGET = 80;
const LONG_TASK_TOTAL_BUDGET = 150_000;
const LONG_TASK_MAX_BUDGET = 25_000;
const INTERACTION_MS_BUDGET = 35_000;
const FRAME_GAP_MAX_BUDGET = 30_000;

interface PerfWindow extends Window {
  __longTasks: Array<{ startTime: number; duration: number }>;
  __frames: number[];
  __recording: boolean;
  __recStart: number;
  __beforeLabels: string;
  __actionStart: number;
  __actionEnd: number;
}

async function measureInteraction(page: Page, action: 'open' | 'next') {
  await page.evaluate((which) => {
    const w = window as unknown as PerfWindow;
    w.__frames = [];
    w.__recording = true;
    w.__recStart = performance.now();
    w.__beforeLabels = [...document.querySelectorAll('.postext-folio-spread > .postext-folio-page')]
      .map(
        (pageEl) =>
          pageEl.querySelector('canvas[aria-label], img[aria-label]')?.getAttribute('aria-label') ??
          '',
      )
      .join('|');
    const tick = (now: number): void => {
      if (!w.__recording) return;
      w.__frames.push(now);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    w.__actionStart = performance.now();
    if (which === 'open') {
      (document.querySelector('.intro-action') as HTMLElement).click();
    } else {
      (document.querySelectorAll('.hud-bottom button')[1] as HTMLElement).click();
    }
  }, action);
  await page.waitForFunction(
    () => {
      const w = window as unknown as PerfWindow;
      const now = [...document.querySelectorAll('.postext-folio-spread > .postext-folio-page')]
        .map(
          (pageEl) =>
            pageEl.querySelector('canvas[aria-label], img[aria-label]')?.getAttribute(
              'aria-label',
            ) ?? '',
        )
        .join('|');
      if (now !== w.__beforeLabels) {
        w.__actionEnd = performance.now();
        return true;
      }
      return false;
    },
    undefined,
    { timeout: 90_000, polling: 100 },
  );
  await page.waitForTimeout(1200);
  return page.evaluate(() => {
    const w = window as unknown as PerfWindow;
    w.__recording = false;
    const gaps: number[] = [];
    let previous = w.__recStart;
    for (const frame of w.__frames) {
      gaps.push(frame - previous);
      previous = frame;
    }
    gaps.sort((a, b) => a - b);
    const quantile = (ratio: number): number =>
      gaps[Math.min(gaps.length - 1, Math.floor(gaps.length * ratio))] ?? 0;
    return {
      ms: w.__actionEnd - w.__actionStart,
      frames: w.__frames.length,
      p95Gap: quantile(0.95),
      maxGap: gaps[gaps.length - 1] ?? 0,
    };
  });
}

test.describe('rendimiento en Chromium', () => {
  test('carga y giro con CPU 4× y red lenta', async ({ page, context }) => {
    test.setTimeout(300_000);
    const errors = collectErrors(page);
    const client = await context.newCDPSession(page);
    await client.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await client.send('Network.enable');
    await client.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 120,
      downloadThroughput: 400 * 1024,
      uploadThroughput: 200 * 1024,
      connectionType: 'cellular4g',
    });
    await page.addInitScript(() => {
      const w = window as unknown as PerfWindow;
      w.__longTasks = [];
      try {
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            w.__longTasks.push({ startTime: entry.startTime, duration: entry.duration });
          }
        }).observe({ entryTypes: ['longtask'] });
      } catch {
        // El navegador puede no ofrecer longtask; el resto de presupuestos sigue valiendo.
      }
    });

    const requests: string[] = [];
    page.on('request', (request) => requests.push(request.url()));

    await openPov(page);
    const beforePov = requests.slice();
    expect(beforePov.some((url) => /\/audio\//.test(url)), 'audio antes del gesto').toBe(false);
    expect(beforePov.some((url) => /howler-/.test(url)), 'Howler antes del gesto').toBe(false);
    expect(
      beforePov.some((url) => /hombre-retrato\.webp/.test(url)),
      'imagen antes del gesto',
    ).toBe(false);
    expect(
      beforePov.filter((url) => /\.js(?:\?|$)/.test(url)),
      'solo el JS inicial antes de elegir POV',
    ).toHaveLength(1);

    await page.locator('[data-pov="hombre"]').click();
    await waitForReady(page, 150_000);
    await page.waitForTimeout(100);
    const load = await page.evaluate(() => {
      const w = window as unknown as PerfWindow;
      const marks: Record<string, number> = {};
      for (const mark of performance.getEntriesByType('mark')) marks[mark.name] = mark.startTime;
      return {
        marks,
        longTaskCount: w.__longTasks.length,
        longTaskTotal: w.__longTasks.reduce((sum, task) => sum + task.duration, 0),
        longTaskMax: Math.max(0, ...w.__longTasks.map((task) => task.duration)),
      };
    });

    for (const name of [
      'book:pov-chosen',
      'book:book-built',
      'book:folio-loaded',
      'book:viewer-ready',
      'book:ready',
    ]) {
      expect(load.marks[name], `marca ${name}`).toBeGreaterThan(0);
    }
    expect(load.marks['book:book-built']).toBeGreaterThanOrEqual(load.marks['book:pov-chosen']);
    expect(load.marks['book:folio-loaded']).toBeGreaterThanOrEqual(load.marks['book:pov-chosen']);
    expect(load.marks['book:viewer-ready']).toBeGreaterThanOrEqual(load.marks['book:book-built']);
    expect(load.marks['book:viewer-ready']).toBeGreaterThanOrEqual(
      load.marks['book:folio-loaded'],
    );
    expect(load.marks['book:ready']).toBeGreaterThanOrEqual(load.marks['book:viewer-ready']);

    const povToReady = load.marks['book:ready'] - load.marks['book:pov-chosen'];
    expect(
      povToReady,
      `book:pov-chosen→book:ready (${Math.round(povToReady)} ms)`,
    ).toBeLessThanOrEqual(LOAD_MS_BUDGET);

    expect(requests.length, `peticiones totales (${requests.length})`).toBeLessThanOrEqual(
      REQUEST_BUDGET,
    );
    for (const asset of ['/audio/ambient.mp3', '/audio/ambient-verde.mp3', '/audio/page-turn.mp3']) {
      expect(
        requests.some((url) => url.includes(asset)),
        `recurso ${asset}`,
      ).toBe(true);
    }

    expect(
      load.longTaskCount,
      `tareas largas de carga (${load.longTaskCount})`,
    ).toBeLessThanOrEqual(LONG_TASK_COUNT_BUDGET);
    expect(
      load.longTaskTotal,
      `bloqueo total de carga (${Math.round(load.longTaskTotal)} ms)`,
    ).toBeLessThanOrEqual(LONG_TASK_TOTAL_BUDGET);
    expect(
      load.longTaskMax,
      `tarea larga máxima (${Math.round(load.longTaskMax)} ms)`,
    ).toBeLessThanOrEqual(LONG_TASK_MAX_BUDGET);

    const open = await measureInteraction(page, 'open');
    expect(open.frames, 'frames durante la apertura').toBeGreaterThanOrEqual(1);
    expect(open.ms, `apertura hasta cambiar de pliego (${Math.round(open.ms)} ms)`).toBeLessThanOrEqual(
      INTERACTION_MS_BUDGET,
    );
    expect(
      open.maxGap,
      `hueco máximo entre frames al abrir (${Math.round(open.maxGap)} ms)`,
    ).toBeLessThanOrEqual(FRAME_GAP_MAX_BUDGET);
    await expect(page.locator('.hud-bottom')).toBeVisible();
    await expect(page.locator('.hud-bottom button')).toHaveCount(2);

    const beforeTurnKey = labelsKey(await spreadLabels(page));
    const turn = await measureInteraction(page, 'next');
    expect(labelsKey(await spreadLabels(page))).not.toBe(beforeTurnKey);
    expect(turn.frames, 'frames durante el giro').toBeGreaterThanOrEqual(1);
    expect(
      turn.ms,
      `giro hasta cambiar de pliego (${Math.round(turn.ms)} ms)`,
    ).toBeLessThanOrEqual(INTERACTION_MS_BUDGET);
    expect(
      turn.maxGap,
      `hueco máximo entre frames al girar (${Math.round(turn.maxGap)} ms)`,
    ).toBeLessThanOrEqual(FRAME_GAP_MAX_BUDGET);
    expect(errors).toEqual([]);
  });
});
