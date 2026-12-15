import type { BuiltBook } from './buildBook';

const TURN_MS = 900;
const SLIDE_MS = 620;
const SETTLE_MS = 80;

export interface FlatTurnSides {
  baseLeft: number | null;
  baseRight: number | null;
  front: number | null;
  back: number | null;
}

export interface FlatTurn {
  run(fromSpread: number, toSpread: number): void;
  cancel(): void;
  dispose(): void;
}

/**
 * Las cuatro páginas que se ven en un giro entre pliegos consecutivos:
 * las exteriores quedan de base y las interiores forman la hoja.
 */
export function flatTurnSides(
  firstSpread: number,
  secondSpread: number,
  pageCount: number,
): FlatTurnSides {
  const earlier = Math.min(firstSpread, secondSpread);
  const later = Math.max(firstSpread, secondSpread);
  const leftOf = (spread: number): number | null => (spread === 0 ? null : spread * 2 - 1);
  const rightOf = (spread: number): number | null => (spread === 0 ? 0 : spread * 2);
  const valid = (page: number | null): number | null =>
    page !== null && page >= 0 && page < pageCount ? page : null;

  return {
    baseLeft: valid(leftOf(earlier)),
    baseRight: valid(rightOf(later)),
    front: valid(rightOf(earlier)),
    back: valid(leftOf(later)),
  };
}

function sourceCanvas(book: BuiltBook, pageIndex: number | null): HTMLCanvasElement | null {
  if (pageIndex === null) return null;
  const page = book.pages[pageIndex];
  if (page === null || page === undefined) return null;
  const source = typeof page === 'object' && 'src' in page ? page.src : page;
  return source instanceof HTMLCanvasElement ? source : null;
}

function copyPage(
  source: HTMLCanvasElement | null,
  side: 'verso' | 'recto' | null,
  width: number,
  height: number,
  dpr: number,
): HTMLDivElement {
  const page = document.createElement('div');
  page.className = 'postext-folio-page';
  if (side) page.classList.add(`is-${side}`);
  if (!source) {
    page.classList.add('is-empty');
    return page;
  }

  const canvas = document.createElement('canvas');
  canvas.className = 'postext-folio-surface';
  canvas.width = Math.max(1, Math.round(width * dpr));
  canvas.height = Math.max(1, Math.round(height * dpr));
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  }
  page.append(canvas);
  return page;
}

function spreadPages(
  book: BuiltBook,
  fromSpread: number,
  toSpread: number,
): FlatTurnSides | null {
  const sides = flatTurnSides(fromSpread, toSpread, book.pages.length);
  if (sides.front === null || sides.back === null) return null;
  return sides;
}

/**
 * Volteo plano para cuando no hay WebGL2 o la GPU solo ofrece software.
 * Se monta encima del pliego antes de que la librería lo sustituya y se
 * retira cuando termina la animación.
 * shortcut: giro con scaleX, sin perspectiva; para un rizo real hace falta WebGL.
 */
export function createFlatTurn(host: HTMLElement, book: BuiltBook): FlatTurn {
  let overlay: HTMLDivElement | null = null;
  let hideLeftSpread: HTMLElement | null = null;
  let halfTimer = 0;
  let endTimer = 0;

  const clear = (): void => {
    if (halfTimer) window.clearTimeout(halfTimer);
    if (endTimer) window.clearTimeout(endTimer);
    halfTimer = 0;
    endTimer = 0;
    hideLeftSpread?.classList.remove('is-flat-turn-hide-left');
    hideLeftSpread = null;
    overlay?.remove();
    overlay = null;
  };

  const runSingle = (
    folio: HTMLElement,
    spread: HTMLElement,
    fromSpread: number,
    toSpread: number,
    backward: boolean,
  ): void => {
    const from = sourceCanvas(book, fromSpread);
    const to = sourceCanvas(book, toSpread);
    if (!from || !to) return;

    const folioRect = folio.getBoundingClientRect();
    const spreadRect = spread.getBoundingClientRect();
    if (spreadRect.width < 2 || spreadRect.height < 2) return;

    const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    const width = spreadRect.width;
    const height = spreadRect.height;

    const turn = document.createElement('div');
    turn.className = 'folio-2d-turn is-single';
    turn.setAttribute('aria-hidden', 'true');
    turn.style.left = `${spreadRect.left - folioRect.left}px`;
    turn.style.top = `${spreadRect.top - folioRect.top}px`;
    turn.style.width = `${width}px`;
    turn.style.height = `${height}px`;
    turn.style.setProperty('--folio-slide-ms', `${SLIDE_MS}ms`);

    const base = document.createElement('div');
    base.className = 'folio-2d-base';
    base.append(copyPage(to, null, width, height, dpr));

    const leaf = document.createElement('div');
    leaf.className = 'folio-2d-leaf';
    if (backward) leaf.classList.add('is-backward');
    leaf.append(copyPage(from, null, width, height, dpr));

    turn.append(base, leaf);
    folio.append(turn);
    overlay = turn;
    endTimer = window.setTimeout(clear, SLIDE_MS + SETTLE_MS);
  };

  const run = (fromSpread: number, toSpread: number): void => {
    clear();
    if (Math.abs(toSpread - fromSpread) !== 1) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const folio = host.querySelector<HTMLElement>('.postext-folio');
    const spread = folio?.querySelector<HTMLElement>('.postext-folio-spread');
    if (!folio || !spread) return;

    const backward = toSpread < fromSpread;
    if (spread.classList.contains('is-solo')) {
      runSingle(folio, spread, fromSpread, toSpread, backward);
      return;
    }

    const sides = spreadPages(book, fromSpread, toSpread);
    if (!sides) return;
    const front = sourceCanvas(book, sides.front);
    const back = sourceCanvas(book, sides.back);
    if (!front || !back) return;

    const folioRect = folio.getBoundingClientRect();
    const spreadRect = spread.getBoundingClientRect();
    if (spreadRect.width < 4 || spreadRect.height < 2) return;

    const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    const pageWidth = spreadRect.width / 2;
    const height = spreadRect.height;

    const turn = document.createElement('div');
    turn.className = 'folio-2d-turn';
    turn.setAttribute('aria-hidden', 'true');
    turn.style.left = `${spreadRect.left - folioRect.left}px`;
    turn.style.top = `${spreadRect.top - folioRect.top}px`;
    turn.style.width = `${spreadRect.width}px`;
    turn.style.height = `${height}px`;
    turn.style.setProperty('--folio-turn-ms', `${TURN_MS}ms`);

    const base = document.createElement('div');
    base.className = 'folio-2d-base';
    base.append(
      copyPage(sourceCanvas(book, sides.baseLeft), 'verso', pageWidth, height, dpr),
      copyPage(sourceCanvas(book, sides.baseRight), 'recto', pageWidth, height, dpr),
    );

    const leaf = document.createElement('div');
    leaf.className = 'folio-2d-leaf';
    if (backward) leaf.classList.add('is-backward', 'is-show-back');

    const frontFace = document.createElement('div');
    frontFace.className = 'folio-2d-face is-front';
    frontFace.append(copyPage(front, 'recto', pageWidth, height, dpr));

    const backFace = document.createElement('div');
    backFace.className = 'folio-2d-face is-back';
    backFace.append(copyPage(back, 'verso', pageWidth, height, dpr));

    leaf.append(frontFace, backFace);
    turn.append(base, leaf);

    if (sides.baseLeft === null) {
      spread.classList.add('is-flat-turn-hide-left');
      hideLeftSpread = spread;
    }

    folio.append(turn);
    overlay = turn;

    halfTimer = window.setTimeout(() => {
      if (backward) leaf.classList.remove('is-show-back');
      else leaf.classList.add('is-show-back');
    }, TURN_MS / 2);

    endTimer = window.setTimeout(clear, TURN_MS + SETTLE_MS);
  };

  return { run, cancel: clear, dispose: clear };
}
