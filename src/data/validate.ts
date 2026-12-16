import type { BookData, BookMeta, ChapterData, ImagePageData, PageData } from './types';

class BookDataError extends Error {}

function fail(source: string, path: string, expected: string): never {
  throw new BookDataError(`${source} → ${path}: ${expected}`);
}

function stringAt(
  value: unknown,
  path: string,
  source: string,
  optional = false,
): string | undefined {
  if (value === undefined && optional) return undefined;
  if (typeof value !== 'string') fail(source, path, 'debe ser un texto');
  return value;
}

function pageAt(value: unknown, path: string, source: string): PageData {
  if (!value || typeof value !== 'object') fail(source, path, 'debe ser un objeto de página');
  const raw = value as Record<string, unknown>;
  switch (raw.type) {
    case 'text': {
      const content = stringAt(raw.content, `${path}.content`, source)!;
      if (!content.trim()) fail(source, `${path}.content`, 'no puede estar vacío');
      return { type: 'text', content };
    }
    case 'quote': {
      const content = stringAt(raw.content, `${path}.content`, source)!;
      if (!content.trim()) fail(source, `${path}.content`, 'no puede estar vacío');
      return {
        type: 'quote',
        content,
        attribution: stringAt(raw.attribution, `${path}.attribution`, source, true),
      };
    }
    case 'image': {
      const src = stringAt(raw.src, `${path}.src`, source)!;
      if (!src.trim()) fail(source, `${path}.src`, 'no puede estar vacío');
      return {
        type: 'image',
        src,
        caption: stringAt(raw.caption, `${path}.caption`, source, true),
        alt: stringAt(raw.alt, `${path}.alt`, source, true),
      };
    }
    default:
      fail(source, `${path}.type`, 'debe ser "text", "image" o "quote"');
  }
}

/** Valida la ficha que comparten las dos versiones del libro. */
export function parseBookMeta(input: unknown, source = 'src/data/book.json'): BookMeta {
  if (!input || typeof input !== 'object') fail(source, 'raíz', 'debe ser un objeto');
  const raw = input as Record<string, unknown>;
  const title = stringAt(raw.title, 'title', source)!;
  const author = stringAt(raw.author, 'author', source)!;
  const dedication = stringAt(raw.dedication, 'dedication', source)!;
  if (!title.trim()) fail(source, 'title', 'no puede estar vacío');
  if (!author.trim()) fail(source, 'author', 'no puede estar vacío');

  return {
    title,
    author,
    dedication,
    backCoverQuote: stringAt(raw.backCoverQuote, 'backCoverQuote', source, true),
    signature: stringAt(raw.signature, 'signature', source, true),
  };
}

/** Valida el libro completo en tiempo de ejecución. Sin esto, un error
 *  tipográfico dejaría una pantalla en blanco en vez de un aviso claro. */
export function parseBookData(input: unknown, source = 'src/data/book.json'): BookData {
  const meta = parseBookMeta(input, source);
  const raw = input as Record<string, unknown>;

  if (!Array.isArray(raw.chapters) || raw.chapters.length === 0) {
    fail(source, 'chapters', 'debe ser una lista con al menos un capítulo');
  }

  const chapters = raw.chapters.map((chapter, chapterIndex): ChapterData => {
    const path = `chapters[${chapterIndex}]`;
    if (!chapter || typeof chapter !== 'object') fail(source, path, 'debe ser un objeto');
    const c = chapter as Record<string, unknown>;
    const chapterTitle = stringAt(c.title, `${path}.title`, source)!;
    if (!chapterTitle.trim()) fail(source, `${path}.title`, 'no puede estar vacío');
    if (!Array.isArray(c.pages) || c.pages.length === 0) {
      fail(source, `${path}.pages`, 'debe ser una lista con al menos una página');
    }
    let openingImage: ImagePageData | undefined;
    let part: string | undefined;
    if (c.part !== undefined) {
      const partValue = stringAt(c.part, `${path}.part`, source);
      if (!partValue?.trim()) fail(source, `${path}.part`, 'no puede estar vacío');
      part = partValue;
    }
    if (c.openingImage !== undefined) {
      const page = pageAt(c.openingImage, `${path}.openingImage`, source);
      if (page.type !== 'image') {
        fail(source, `${path}.openingImage`, 'debe ser una imagen');
      }
      openingImage = page;
    }
    return {
      title: chapterTitle,
      ...(part ? { part } : {}),
      pages: c.pages.map((page, pageIndex) =>
        pageAt(page, `${path}.pages[${pageIndex}]`, source),
      ),
      openingImage,
    };
  });

  return { ...meta, chapters };
}
