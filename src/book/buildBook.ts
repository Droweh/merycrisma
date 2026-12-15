import type { FolioPage } from 'postext-folio';
import type { BookData, PageData } from '../data/types';
import { createPageCanvas, romanNumeral } from './paper';
import {
  altForPage,
  paintBlankPage,
  paintContentPage,
  paintOpeningImage,
  paintPartPage,
  type PagePaintingContext,
} from './paintPage';
import {
  createSpineCanvas,
  paintBackCover,
  paintClosing,
  paintDedication,
  paintEndpaper,
  paintFrontCover,
} from './paintMatter';
import { planPages, type PlannedPage } from './plan';

export interface PageMeta {
  label?: string;
  chapterNumber?: number;
  chapterTitle?: string;
  part?: string;
}

export interface BuiltBook {
  data: BookData;
  pages: FolioPage[];
  meta: Array<PageMeta | undefined>;
  totalSpreads: number;
  mobile: boolean;
  dedicationPageIndex: number;
  closingPageIndex: number;
  dedicationCanvas: HTMLCanvasElement;
  closingCanvas: HTMLCanvasElement;
  spineCanvas: HTMLCanvasElement;
}

function metaFor(page: PlannedPage): PageMeta | undefined {
  switch (page.kind) {
    case 'frontCover':
      return { label: 'Portada' };
    case 'insideFront':
    case 'insideBack':
      return { label: 'Guardas' };
    case 'dedication':
      return { label: 'Dedicatoria' };
    case 'closing':
      return { label: 'El final' };
    case 'backCover':
      return { label: 'Contraportada' };
    case 'openingImage':
      return {
        label: 'Ilustración',
        ...(page.part ? { part: page.part } : {}),
      };
    case 'part':
      return { label: page.title, part: page.title };
    case 'blank':
      return page.part ? { part: page.part } : undefined;
    case 'content':
      return {
        label: `Capítulo ${romanNumeral(page.chapterNumber)} · ${page.chapterTitle}`,
        chapterNumber: page.chapterNumber,
        chapterTitle: page.chapterTitle,
        ...(page.part ? { part: page.part } : {}),
      };
  }
}

function matterAlt(page: PlannedPage, data: BookData): string {
  switch (page.kind) {
    case 'frontCover':
      return `Portada del libro «${data.title}», de ${data.author}.`;
    case 'insideFront':
    case 'insideBack':
      return 'Guardas interiores de color vino con un corazón y un marco dorado.';
    case 'dedication':
      return `Dedicatoria: ${data.dedication}`;
    case 'closing':
      return `Página final. ${
        data.signature ? data.signature.replace(/\n+/g, ' ') : 'Un corazón dorado cierra el libro.'
      }`;
    case 'backCover':
      return `Contraportada. ${data.backCoverQuote ?? ''} ${
        data.signature ? data.signature.replace(/\n+/g, ' ') : ''
      }`.trim();
    case 'blank':
      return 'Página en blanco.';
    case 'openingImage': {
      const image = data.chapters[page.chapterIndex]?.openingImage;
      return image?.alt ?? image?.caption ?? 'Ilustración de apertura.';
    }
    case 'part':
      return `Portadilla de la parte: ${page.title}.`;
    case 'content':
      return '';
  }
}

/** Monta todas las páginas del libro en canvases. Se hace de una vez porque el
 *  ejemplo es corto; para un libro de muchas decenas de páginas habría que
 *  paginar por demanda.
 *  shortcut: todo se pinta al abrir; con las dos partes son ~100 páginas
 *  (~336 MiB de canvas en móvil), así que si crece conviene paginar por demanda. */
export function buildBook(
  data: BookData,
  images: Map<string, HTMLImageElement | null>,
  mobile: boolean,
): BuiltBook {
  const plan = planPages(data);
  const pages: FolioPage[] = [];
  const meta: Array<PageMeta | undefined> = [];
  let dedicationIndex = -1;
  let closingIndex = -1;
  let dedicationCanvas: HTMLCanvasElement | null = null;
  let closingCanvas: HTMLCanvasElement | null = null;

  plan.pages.forEach((planned, index) => {
    const canvas = createPageCanvas(mobile);
    let alt = matterAlt(planned, data);

    if (planned.kind === 'content') {
      const chapter = data.chapters[planned.chapterIndex];
      const page = chapter.pages[planned.pageIndex] as PageData;
      const context: PagePaintingContext = {
        chapterTitle: planned.chapterTitle,
        chapterNumber: planned.chapterNumber,
        chapterStart: planned.chapterStart,
        firstTextOfChapter: planned.firstTextOfChapter,
        pageNumber: planned.contentNumber,
        green: planned.part !== undefined,
      };
      const image = page.type === 'image' ? images.get(page.src) ?? null : null;
      paintContentPage(canvas, page, context, image);
      alt = altForPage(page, context);
    } else if (planned.kind === 'openingImage') {
      const page = data.chapters[planned.chapterIndex].openingImage;
      if (!page) throw new Error('El capítulo no tiene ilustración de apertura.');
      paintOpeningImage(canvas, page, images.get(page.src) ?? null);
    } else if (planned.kind === 'part') {
      paintPartPage(canvas, planned.title);
    } else {
      switch (planned.kind) {
        case 'frontCover':
          paintFrontCover(canvas, data);
          break;
        case 'insideFront':
        case 'insideBack':
          paintEndpaper(canvas);
          break;
        case 'dedication':
          // Se pinta completa como respaldo; al abrir se reinicia y se escribe.
          paintDedication(canvas, data, 1);
          dedicationIndex = index;
          dedicationCanvas = canvas;
          break;
        case 'closing':
          paintClosing(canvas, data.signature ?? data.author, 1);
          closingIndex = index;
          closingCanvas = canvas;
          break;
        case 'blank':
          paintBlankPage(canvas);
          break;
        case 'backCover':
          paintBackCover(canvas, data);
          break;
      }
    }

    pages.push({ src: canvas, alt });
    meta.push(metaFor(planned));
  });

  if (!dedicationCanvas || !closingCanvas) {
    throw new Error('El plan del libro no incluye la dedicatoria o el cierre.');
  }

  return {
    data,
    pages,
    meta,
    totalSpreads: Math.floor(pages.length / 2) + 1,
    mobile,
    dedicationPageIndex: dedicationIndex,
    closingPageIndex: closingIndex,
    dedicationCanvas,
    closingCanvas,
    spineCanvas: createSpineCanvas(data),
  };
}

/** Texto del HUD para el pliego que se está viendo. En un pliego manda la
 *  página derecha, que es la que se está leyendo; si no tiene etiqueta, se
 *  busca en el resto del pliego. */
export function spreadLabel(book: BuiltBook, pageIndexes: readonly number[]): string {
  const right = pageIndexes[pageIndexes.length - 1];
  const rightMeta = right === undefined ? undefined : book.meta[right];
  if (rightMeta?.label) return rightMeta.label;
  for (const index of pageIndexes) {
    const entry = book.meta[index];
    if (entry?.chapterTitle) {
      return `Capítulo ${romanNumeral(entry.chapterNumber ?? 1)} · ${entry.chapterTitle}`;
    }
  }
  for (const index of pageIndexes) {
    const entry = book.meta[index];
    if (entry?.label) return entry.label;
  }
  return 'El libro';
}

/** Parte visible en el pliego: manda la página derecha (la de lectura); si es
 *  un blanco sin metadatos, se mira el resto del pliego. Las tapas, guardas,
 *  dedicatoria y cierre no pertenecen a ninguna parte. */
export function spreadPart(book: BuiltBook, pageIndexes: readonly number[]): string | undefined {
  const right = pageIndexes[pageIndexes.length - 1];
  const rightMeta = right === undefined ? undefined : book.meta[right];
  if (rightMeta) return rightMeta.part;
  for (const index of pageIndexes) {
    const part = book.meta[index]?.part;
    if (part) return part;
  }
  return undefined;
}
