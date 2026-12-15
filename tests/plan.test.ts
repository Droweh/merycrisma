import { describe, expect, it } from 'vitest';
import type { BookData } from '../src/data/types';
import { planPages } from '../src/book/plan';

function bookWith(pageCounts: number[]): BookData {
  return {
    title: 'Libro',
    author: 'Autora',
    dedication: 'Para ti.',
    chapters: pageCounts.map((count, index) => ({
      title: `Capítulo ${index + 1}`,
      pages: Array.from({ length: count }, (_, page) => ({
        type: 'text' as const,
        content: `Texto ${page + 1}.`,
      })),
    })),
  };
}

describe('planPages', () => {
  it('el ejemplo de 2 capítulos y 4 páginas produce un libro par', () => {
    const plan = planPages(bookWith([2, 2]));
    expect(plan.contentCount).toBe(4);
    expect(plan.pages.length % 2).toBe(0);
    expect(plan.pages[0].kind).toBe('frontCover');
    expect(plan.pages[plan.pages.length - 1].kind).toBe('backCover');
    expect(plan.pages.filter((page) => page.kind === 'insideFront')).toHaveLength(1);
    expect(plan.pages.filter((page) => page.kind === 'insideBack')).toHaveLength(1);
  });

  it('cada capítulo empieza en una página recto (índice par)', () => {
    for (const counts of [[1], [2, 2], [3, 2, 4], [5, 1, 3]]) {
      const plan = planPages(bookWith(counts));
      plan.pages.forEach((page, index) => {
        if (page.kind === 'content' && page.chapterStart) {
          expect(index % 2).toBe(0);
        }
      });
    }
  });

  it('el primer contenido del ejemplo está después de la dedicatoria y el blanco', () => {
    const plan = planPages(bookWith([2, 2]));
    const firstContent = plan.pages.findIndex((page) => page.kind === 'content');
    expect(firstContent).toBe(4);
    expect(plan.pages[3].kind).toBe('blank');
  });

  it('la ilustración de apertura ocupa la página izquierda del primer capítulo', () => {
    const book = bookWith([2, 2]);
    book.chapters[0].openingImage = {
      type: 'image',
      src: '/images/retrato.jpg',
      alt: 'Retrato',
    };
    const plan = planPages(book);
    expect(plan.pages[3]).toEqual({ kind: 'openingImage', chapterIndex: 0 });
    expect(plan.pages[4].kind).toBe('content');
    expect(plan.pages.filter((page) => page.kind === 'content')[0]).toMatchObject({
      chapterIndex: 0,
      pageIndex: 0,
      chapterStart: true,
    });
    expect(plan.contentCount).toBe(4);
  });

  it('la contraportada siempre es la última página y el total es par', () => {
    for (const counts of [[1], [2, 2], [3, 2, 4], [5, 1, 3]]) {
      const plan = planPages(bookWith(counts));
      expect(plan.pages.length % 2).toBe(0);
      expect(plan.pages[plan.pages.length - 1]?.kind).toBe('backCover');
    }
  });
});
