import type { ChapterData, ImagePageData, PageData } from './types';

class StoryMarkdownError extends Error {}

const CHAPTER = /^#\s+(.+?)\s*#*\s*$/;
const PART = /^##\s+(.+?)\s*#*\s*$/;
const ANY_HEADING = /^#{1,6}\s+/;
const IMAGE = /^!\[([^\]]*)\]\(([^)\s]+)(?:\s+(?:"([^"]*)"|'([^']*)'))?\)$/;
const ATTRIBUTION = /^(?:—|–|--)\s*(.+)$/;

function fail(file: string, line: number, message: string): never {
  throw new StoryMarkdownError(`${file} → línea ${line}: ${message}`);
}

/** Quita las marcas de énfasis que el canvas no sabe dibujar, para que no
 *  aparezcan asteriscos sueltos entre el texto. */
function plainText(value: string): string {
  return value
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/__(.+?)__/g, '$1')
    .replace(/\*(.+?)\*/g, '$1')
    .replace(/_(.+?)_/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Junta las líneas de un párrafo como hace Markdown y conserva los saltos
 *  entre párrafos con una línea en blanco. */
function paragraphs(lines: string[]): string {
  const blocks: string[] = [];
  let current: string[] = [];

  const close = (): void => {
    if (current.length === 0) return;
    blocks.push(current.join(' '));
    current = [];
  };

  for (const line of lines) {
    const text = plainText(line);
    if (text) current.push(text);
    else close();
  }
  close();
  return blocks.join('\n\n');
}

function imagePage(match: RegExpExecArray): ImagePageData {
  const alt = plainText(match[1]);
  const caption = plainText(match[3] ?? match[4] ?? '');
  return {
    type: 'image',
    src: match[2],
    alt: alt || undefined,
    caption: caption || undefined,
  };
}

function pageFromLines(
  lines: string[],
  file: string,
  lineNumber: number,
  chapterTitle: string,
): PageData {
  const trimmed = lines.map((line) => line.trim());
  const visible = trimmed.filter(Boolean);
  const where = `capítulo «${chapterTitle}»`;

  if (visible.every((line) => line.startsWith('>'))) {
    const quoteLines = trimmed.map((line) => line.replace(/^>\s?/, ''));
    const last = quoteLines.reduce(
      (found, line, index) => (line.trim() ? index : found),
      -1,
    );
    let attribution: string | undefined;
    if (last >= 0) {
      const match = ATTRIBUTION.exec(plainText(quoteLines[last]));
      if (match) {
        attribution = plainText(match[1]);
        quoteLines[last] = '';
      }
    }
    const content = paragraphs(quoteLines);
    if (!content) fail(file, lineNumber, `la cita del ${where} no tiene texto`);
    return { type: 'quote', content, attribution };
  }

  const first = visible[0] ?? '';
  if (first.startsWith('![')) {
    if (visible.length !== 1) {
      fail(file, lineNumber, `la imagen del ${where} debe ocupar sola su página`);
    }
    const match = IMAGE.exec(first);
    if (!match) {
      fail(
        file,
        lineNumber,
        'la imagen debe escribirse así: ![descripción](/images/foto.jpg "pie de foto")',
      );
    }
    return imagePage(match);
  }

  if (visible.some((line) => line.startsWith('>'))) {
    fail(file, lineNumber, `la cita del ${where} debe ocupar toda la página`);
  }
  if (visible.some((line) => line.startsWith('!['))) {
    fail(file, lineNumber, `la imagen del ${where} debe ocupar toda la página`);
  }
  if (visible.some((line) => ANY_HEADING.test(line))) {
    fail(file, lineNumber, 'usa # para capítulos y ## para partes, cada uno al empezar');
  }

  const content = paragraphs(lines);
  if (!content) fail(file, lineNumber, `la página del ${where} no tiene texto`);
  return { type: 'text', content };
}

/** Convierte el Markdown de una mirada en capítulos y páginas. El formato es
 *  deliberadamente pequeño: # para capítulos, ## para partes, --- para páginas,
 *  > para citas y ![alt](ruta "pie") para imágenes. */
export function parseStoryMarkdown(source: string, file: string): ChapterData[] {
  // Los comentarios HTML se ignoran sin desplazar los números de línea.
  const clean = source
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .replace(/<!--[\s\S]*?-->/g, (comment) => comment.replace(/[^\n]/g, ''));
  const lines = clean.split('\n');
  const chapters: ChapterData[] = [];

  let hasChapter = false;
  let chapterTitle = '';
  let chapterLine = 1;
  let currentPart: string | undefined;
  let pages: PageData[] = [];
  let pageLines: string[] = [];
  let pageStart = 1;
  let openingImage: ImagePageData | null = null;

  const finishPage = (lineNumber: number): void => {
    if (pageLines.every((line) => !line.trim())) {
      pageLines = [];
      return;
    }
    pages.push(pageFromLines(pageLines, file, pageStart || lineNumber, chapterTitle));
    pageLines = [];
  };

  const finishChapter = (lineNumber: number): void => {
    if (!hasChapter) return;
    finishPage(lineNumber);
    if (pages.length === 0) {
      fail(file, chapterLine, `el capítulo «${chapterTitle}» no tiene páginas`);
    }
    chapters.push(currentPart ? { title: chapterTitle, part: currentPart, pages } : { title: chapterTitle, pages });
    pages = [];
    hasChapter = false;
  };

  lines.forEach((line, index) => {
    const lineNumber = index + 1;
    const trimmed = line.trim();
    const part = PART.exec(trimmed);
    const chapter = CHAPTER.exec(trimmed);

    if (part) {
      finishChapter(lineNumber);
      const partTitle = plainText(part[1]);
      if (!partTitle) fail(file, lineNumber, 'la parte necesita un título');
      currentPart = partTitle;
      return;
    }

    if (chapter) {
      finishChapter(lineNumber);
      chapterTitle = plainText(chapter[1]);
      if (!chapterTitle) fail(file, lineNumber, 'el capítulo necesita un título');
      chapterLine = lineNumber;
      pages = [];
      pageLines = [];
      hasChapter = true;
      return;
    }

    if (trimmed === '---') {
      if (!hasChapter) return;
      finishPage(lineNumber);
      return;
    }

    if (!hasChapter) {
      if (!trimmed) return;
      if (trimmed.startsWith('![')) {
        if (openingImage) {
          fail(file, lineNumber, 'solo se admite una imagen antes del primer capítulo');
        }
        const match = IMAGE.exec(trimmed);
        if (!match) {
          fail(
            file,
            lineNumber,
            'la imagen de apertura debe escribirse así: ![descripción](/images/foto.jpg "pie de foto")',
          );
        }
        openingImage = imagePage(match);
        return;
      }
      fail(file, lineNumber, 'el texto debe empezar con un capítulo: usa # Título');
    }

    if (pageLines.length === 0) pageStart = lineNumber;
    pageLines.push(line);
  });

  finishChapter(lines.length);
  if (chapters.length === 0) {
    fail(file, 1, 'no hay capítulos: empieza con una línea como # El comienzo');
  }
  if (openingImage) chapters[0].openingImage = openingImage;
  return chapters;
}
