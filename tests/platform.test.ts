import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import book from '../src/data/book.json';
import hombre from '../src/data/historias/hombre.md?raw';
import mujer from '../src/data/historias/mujer.md?raw';
import { parseStoryMarkdown } from '../src/data/markdown';
import { parseBookData, parseBookMeta } from '../src/data/validate';
import { isMobileViewport } from '../src/book/assets';
import { planPages } from '../src/book/plan';
import {
  MOBILE_PAGE_HEIGHT,
  MOBILE_PAGE_WIDTH,
  PAGE_HEIGHT,
  PAGE_WIDTH,
} from '../src/book/paper';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (relativePath: string): string => fs.readFileSync(path.join(root, relativePath), 'utf8');

const stories = [
  ['hombre', hombre, 'hombre.md'],
  ['mujer', mujer, 'mujer.md'],
] as const;

describe('compatibilidad iOS Safari', () => {
  it('ofrece 100vh como respaldo antes de 100dvh', () => {
    const css = read('src/index.css');
    expect(css).toMatch(/\.min-h-viewport\s*{\s*min-height:\s*100vh;\s*min-height:\s*100dvh;\s*}/);
    expect(read('src/App.tsx')).toContain('min-h-viewport');
    expect(read('src/components/PovChoice.tsx')).toContain('min-h-viewport');
    expect(read('src/App.tsx')).not.toContain('100dvh');
    expect(read('src/components/PovChoice.tsx')).not.toContain('100dvh');
  });

  it('respeta las zonas seguras y evita el zoom de texto automático', () => {
    const css = read('src/index.css');
    expect(css).toContain('-webkit-text-size-adjust: 100%');
    expect(css).toMatch(
      /\.hud-top\s*{[^}]*padding:\s*env\(safe-area-inset-top\)\s+env\(safe-area-inset-right\)\s+0\s+env\(safe-area-inset-left\);/,
    );
    expect(css).toMatch(
      /\.hud-bottom\s*{[^}]*padding:\s*0\s+env\(safe-area-inset-right\)\s+env\(safe-area-inset-bottom\)\s+env\(safe-area-inset-left\);/,
    );
    expect(css).toMatch(/\.pov-content\s*{[^}]*env\(safe-area-inset-top\)/);
    expect(css).toContain('env(safe-area-inset-bottom)');
    expect(read('index.html')).toContain('viewport-fit=cover');
  });

  it('todas las imágenes de las historias existen en public/', () => {
    const missing: string[] = [];
    for (const [, source, file] of stories) {
      for (const chapter of parseStoryMarkdown(source, file)) {
        const sources = [
          ...(chapter.openingImage ? [chapter.openingImage.src] : []),
          ...chapter.pages.flatMap((page) => (page.type === 'image' ? [page.src] : [])),
        ];
        for (const src of sources) {
          if (!src.startsWith('/images/')) {
            missing.push(`${file}: ruta fuera de /images/ (${src || '(vacía)'})`);
            continue;
          }
          const publicPath = path.join(root, 'public', src.replace(/^\/+/, ''));
          if (!fs.existsSync(publicPath)) missing.push(`${file}: ${src}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });
});

describe('dispositivos táctiles', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('trata tablets y teléfonos apaisados como móviles', () => {
    const matchMedia = vi.fn().mockReturnValue({ matches: true });
    vi.stubGlobal('window', { matchMedia });
    expect(isMobileViewport()).toBe(true);
    expect(matchMedia).toHaveBeenCalledWith('(max-width: 1023px), (pointer: coarse)');
  });
});

describe('presupuesto de memoria de los canvas', () => {
  function canvasBudget(source: string, file: string) {
    const meta = parseBookMeta(book);
    const data = parseBookData({ ...meta, chapters: parseStoryMarkdown(source, file) });
    const pages = planPages(data).pages.length;
    const extra = 320 * 1600 + MOBILE_PAGE_WIDTH * MOBILE_PAGE_HEIGHT + PAGE_WIDTH * PAGE_HEIGHT;
    const mobileBytes = (pages * MOBILE_PAGE_WIDTH * MOBILE_PAGE_HEIGHT + extra) * 4;
    const desktopBytes = (pages * PAGE_WIDTH * PAGE_HEIGHT + extra) * 4;
    return { pages, mobileMiB: mobileBytes / 1024 ** 2, desktopMiB: desktopBytes / 1024 ** 2 };
  }

  it('cada historia cabe en el presupuesto móvil y de escritorio', () => {
    const results = stories.map(([, source, file]) => ({
      file,
      ...canvasBudget(source, file),
    }));
    for (const result of results) {
      expect(result.mobileMiB, `${result.file}: ${result.mobileMiB.toFixed(1)} MiB`).toBeLessThanOrEqual(360);
      expect(result.desktopMiB, `${result.file}: ${result.desktopMiB.toFixed(1)} MiB`).toBeLessThanOrEqual(620);
    }
  });
});
