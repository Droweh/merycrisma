import type { BookData } from '../data/types';

/** Las páginas que forman el libro, antes de dibujarlas. Este cálculo es puro
 *  y se puede probar sin navegador: decide el orden, los blancos necesarios
 *  y la paridad final para que la contraportada sea una tapa. */
export type MatterKind =
  | 'frontCover'
  | 'insideFront'
  | 'dedication'
  | 'blank'
  | 'closing'
  | 'insideBack'
  | 'backCover';

export interface MatterPage {
  kind: MatterKind;
  /** En los blancos, por qué están ahí (para el alt y las pruebas). */
  blankFor?: 'chapter' | 'parity';
  /** Parte a la que pertenece la página, si el libro está dividido en partes. */
  part?: string;
}

export interface ContentPage {
  kind: 'content';
  chapterIndex: number;
  pageIndex: number;
  chapterNumber: number;
  chapterTitle: string;
  chapterStart: boolean;
  firstTextOfChapter: boolean;
  contentNumber: number;
  part?: string;
}

/** Portadilla que abre una parte nueva. */
export interface PartPage {
  kind: 'part';
  title: string;
}

/** La ilustración que ocupa la página izquierda frente a la apertura. */
export interface OpeningImagePage {
  kind: 'openingImage';
  chapterIndex: number;
  part?: string;
}

export type PlannedPage = MatterPage | PartPage | OpeningImagePage | ContentPage;

export interface PagePlan {
  pages: PlannedPage[];
  contentCount: number;
}

const matter = (
  kind: MatterKind,
  blankFor?: MatterPage['blankFor'],
  part?: string,
): MatterPage => ({
  kind,
  ...(blankFor ? { blankFor } : {}),
  ...(part ? { part } : {}),
});

/** Los capítulos empiezan siempre en página recto (índice par), como en un
 *  libro impreso; la app inserta un blanco cuando hace falta. */
export function planPages(data: BookData): PagePlan {
  const pages: PlannedPage[] = [
    matter('frontCover'),
    matter('insideFront'),
    matter('dedication'),
  ];
  let contentCount = 0;
  let currentPart: string | undefined;

  for (let chapterIndex = 0; chapterIndex < data.chapters.length; chapterIndex += 1) {
    const chapter = data.chapters[chapterIndex];
    if (chapter.part && chapter.part !== currentPart) {
      if (pages.length % 2 === 1) pages.push(matter('blank', 'chapter', currentPart));
      pages.push({ kind: 'part', title: chapter.part });
      currentPart = chapter.part;
    }
    // La ilustración de apertura ocupa el blanco de separación. El primer
    // capítulo siempre lo necesita; en los demás no hay hueco para ella.
    if (pages.length % 2 === 1) {
      pages.push(
        chapter.openingImage
          ? {
              kind: 'openingImage',
              chapterIndex,
              ...(chapter.part ? { part: chapter.part } : {}),
            }
          : matter('blank', 'chapter', currentPart),
      );
    }

    for (let pageIndex = 0; pageIndex < chapter.pages.length; pageIndex += 1) {
      const page = chapter.pages[pageIndex];
      contentCount += 1;
      pages.push({
        kind: 'content',
        chapterIndex,
        pageIndex,
        chapterNumber: chapterIndex + 1,
        chapterTitle: chapter.title,
        chapterStart: pageIndex === 0,
        firstTextOfChapter: pageIndex === 0 && page.type === 'text',
        contentNumber: contentCount,
        ...(chapter.part ? { part: chapter.part } : {}),
      });
    }
  }

  // La página de cierre va en recto; después se añade un blanco si hace falta
  // para que, con las dos tapas finales, el total quede par.
  if (pages.length % 2 === 1) pages.push(matter('blank', 'parity'));
  pages.push(matter('closing'));
  if ((pages.length + 2) % 2 === 1) pages.push(matter('blank', 'parity'));
  pages.push(matter('insideBack'), matter('backCover'));

  return { pages, contentCount };
}
