import type { BookData, ChapterData, PageData } from './types';

class BookDataError extends Error {}

function fail(path: string, expected: string): never {
  throw new BookDataError(`book.json → ${path}: ${expected}`);
}

function stringAt(value: unknown, path: string, optional = false): string | undefined {
  if (value === undefined && optional) return undefined;
  if (typeof value !== 'string') fail(path, 'debe ser un texto');
  return value;
}

function pageAt(value: unknown, path: string): PageData {
  if (!value || typeof value !== 'object') fail(path, 'debe ser un objeto de página');
  const raw = value as Record<string, unknown>;
  switch (raw.type) {
    case 'text': {
      const content = stringAt(raw.content, `${path}.content`)!;
      if (!content.trim()) fail(`${path}.content`, 'no puede estar vacío');
      return { type: 'text', content };
    }
    case 'quote': {
      const content = stringAt(raw.content, `${path}.content`)!;
      if (!content.trim()) fail(`${path}.content`, 'no puede estar vacío');
      return {
        type: 'quote',
        content,
        attribution: stringAt(raw.attribution, `${path}.attribution`, true),
      };
    }
    case 'image': {
      const src = stringAt(raw.src, `${path}.src`)!;
      if (!src.trim()) fail(`${path}.src`, 'no puede estar vacío');
      return {
        type: 'image',
        src,
        caption: stringAt(raw.caption, `${path}.caption`, true),
        alt: stringAt(raw.alt, `${path}.alt`, true),
      };
    }
    default:
      fail(`${path}.type`, 'debe ser "text", "image" o "quote"');
  }
}

/** Valida el JSON en tiempo de ejecución y devuelve una copia normalizada.
 *  Sin esto, un error tipográfico en book.json dejaría una pantalla en blanco. */
export function parseBookData(input: unknown): BookData {
  if (!input || typeof input !== 'object') fail('raíz', 'debe ser un objeto');
  const raw = input as Record<string, unknown>;
  const title = stringAt(raw.title, 'title')!;
  const author = stringAt(raw.author, 'author')!;
  const dedication = stringAt(raw.dedication, 'dedication')!;
  if (!title.trim()) fail('title', 'no puede estar vacío');
  if (!author.trim()) fail('author', 'no puede estar vacío');

  if (!Array.isArray(raw.chapters) || raw.chapters.length === 0) {
    fail('chapters', 'debe ser una lista con al menos un capítulo');
  }

  const chapters = raw.chapters.map((chapter, chapterIndex): ChapterData => {
    const path = `chapters[${chapterIndex}]`;
    if (!chapter || typeof chapter !== 'object') fail(path, 'debe ser un objeto');
    const c = chapter as Record<string, unknown>;
    const chapterTitle = stringAt(c.title, `${path}.title`)!;
    if (!chapterTitle.trim()) fail(`${path}.title`, 'no puede estar vacío');
    if (!Array.isArray(c.pages) || c.pages.length === 0) {
      fail(`${path}.pages`, 'debe ser una lista con al menos una página');
    }
    return {
      title: chapterTitle,
      pages: c.pages.map((page, pageIndex) =>
        pageAt(page, `${path}.pages[${pageIndex}]`),
      ),
    };
  });

  return {
    title,
    author,
    dedication,
    backCoverQuote: stringAt(raw.backCoverQuote, 'backCoverQuote', true),
    signature: stringAt(raw.signature, 'signature', true),
    chapters,
  };
}
