import { describe, expect, it } from 'vitest';
import book from '../src/data/book.json';
import hombre from '../src/data/historias/hombre.md?raw';
import { parseStoryMarkdown } from '../src/data/markdown';
import { parseBookData, parseBookMeta } from '../src/data/validate';

const valid = {
  title: 'Un libro',
  author: 'Alguien',
  dedication: 'Para ti.',
  chapters: [
    {
      title: 'Uno',
      pages: [{ type: 'text', content: 'Una página.' }],
    },
  ],
};

describe('parseBookData', () => {
  it('acepta la ficha y la historia del proyecto', () => {
    const meta = parseBookMeta(book);
    const parsed = parseBookData({
      ...meta,
      chapters: parseStoryMarkdown(hombre, 'hombre.md'),
    });
    expect(parsed.chapters.length).toBeGreaterThan(0);
    expect(parsed.chapters[0].openingImage?.src).toBe('/images/hombre-retrato.webp');
    for (const chapter of parsed.chapters) {
      expect(chapter.pages.length).toBeGreaterThan(0);
    }
  });

  it('rechaza un libro sin capítulos', () => {
    expect(() => parseBookData({ ...valid, chapters: [] })).toThrow(/chapters/);
  });

  it('rechaza una página de texto vacía', () => {
    expect(() =>
      parseBookData({
        ...valid,
        chapters: [{ title: 'Uno', pages: [{ type: 'text', content: '   ' }] }],
      }),
    ).toThrow(/content/);
  });

  it('conserva los campos opcionales de la contraportada', () => {
    const parsed = parseBookData({
      ...valid,
      backCoverQuote: 'Una cita',
      signature: 'Con cariño',
    });
    expect(parsed.backCoverQuote).toBe('Una cita');
    expect(parsed.signature).toBe('Con cariño');
  });

  it('rechaza un tipo de página desconocido', () => {
    expect(() =>
      parseBookData({
        ...valid,
        chapters: [{ title: 'Uno', pages: [{ type: 'video', content: 'x' }] }],
      }),
    ).toThrow(/type/);
  });
});

describe('parseBookMeta', () => {
  it('exige título, autoría y dedicatoria', () => {
    expect(() => parseBookMeta({ ...book, author: '  ' })).toThrow(/author/);
    expect(() => parseBookMeta({ ...book, dedication: 3 })).toThrow(/dedication/);
  });
});
