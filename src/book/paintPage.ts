import type { ImagePageData, PageData, QuotePageData, TextPageData } from '../data/types';
import {
  drawOrnament,
  drawSpacedText,
  font,
  GOLD,
  INK,
  INK_SOFT,
  PAGE_BOTTOM,
  PAGE_HEIGHT,
  PAGE_MARGIN_X,
  PAGE_WIDTH,
  paintPaper,
  PART_GREEN,
  prepareCanvas,
  romanNumeral,
  WINE,
} from './paper';
import {
  drawJustifiedLine,
  fitLayout,
  layoutParagraphs,
  splitParagraphs,
  wrapPlainText,
} from './typography';

export interface PagePaintingContext {
  chapterTitle: string;
  chapterNumber: number;
  chapterStart: boolean;
  firstTextOfChapter: boolean;
  pageNumber: number;
  /** La página pertenece a una parte: capitulares en verde. */
  green: boolean;
}

export function dropCapColor(green: boolean): string {
  return green ? PART_GREEN : WINE;
}

export function dropCapParagraph(paragraphs: string[]): number | null {
  if (paragraphs.length === 0) return null;
  const index = DATE_LINE.test(paragraphs[0]) ? 1 : 0;
  const first = paragraphs[index];
  if (first === undefined || !/^\p{L}/u.test(first)) return null;
  return index;
}

export class PageOverflowError extends Error {}

const BODY_SIZES = [38, 36, 34, 32, 30, 28] as const;
const BODY_LINE_RATIO = 1.48;
const PARAGRAPH_GAP = 14;
const PARAGRAPH_INDENT = 28;
const DROP_CAP_LINES = 2;
const DROP_CAP_GAP = 20;
const DATE_LINE = /^(?:Lunes|Martes|Miércoles|Jueves|Viernes|Sábado|Domingo) \d{1,2} de \p{L}+, \d{1,2}:\d{2}$/u;

function bodyText(page: PageData): string {
  if (page.type === 'text' || page.type === 'quote') return page.content;
  return page.caption ?? page.alt ?? '';
}

export function altForPage(page: PageData, context: PagePaintingContext): string {
  const prefix = `${context.chapterTitle}, página ${context.pageNumber}.`;
  if (page.type === 'image') {
    const alt = page.alt ?? page.caption ?? 'Imagen del libro';
    return `${prefix} ${alt}`;
  }
  return `${prefix} ${bodyText(page)}`;
}

function drawRunningHeader(ctx: CanvasRenderingContext2D, title: string): void {
  const sizes = [18, 17, 16, 15, 14];
  let chosen = { size: 14, spacing: 1.3 };
  for (const size of sizes) {
    ctx.font = font(size, 500);
    const spacing = size / 6;
    const width = [...title.toUpperCase()].reduce(
      (sum, char) => sum + ctx.measureText(char).width + spacing,
      -spacing,
    );
    chosen = { size, spacing };
    if (width <= PAGE_WIDTH - PAGE_MARGIN_X * 2) break;
  }
  ctx.font = font(chosen.size, 500);
  ctx.fillStyle = INK_SOFT;
  drawSpacedText(ctx, title.toUpperCase(), PAGE_WIDTH / 2, 96, chosen.spacing);
  ctx.strokeStyle = 'rgba(181, 138, 72, 0.42)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(PAGE_MARGIN_X, 122);
  ctx.lineTo(PAGE_WIDTH - PAGE_MARGIN_X, 122);
  ctx.stroke();
}

function drawChapterOpening(
  ctx: CanvasRenderingContext2D,
  context: PagePaintingContext,
): number {
  ctx.fillStyle = GOLD;
  ctx.font = font(19, 500);
  drawSpacedText(
    ctx,
    `CAPÍTULO ${romanNumeral(context.chapterNumber)}`,
    PAGE_WIDTH / 2,
    192,
    4.6,
  );

  const titleSizes = [56, 52, 48, 44, 40];
  let lines: string[] = [];
  let lineHeight = 64;
  for (const size of titleSizes) {
    ctx.font = font(size, 500);
    const candidate = wrapPlainText(context.chapterTitle, 780, (text) =>
      ctx.measureText(text).width,
    );
    if (candidate.length <= 3) {
      lines = candidate;
      lineHeight = Math.round(size * 1.12);
      break;
    }
  }
  if (lines.length === 0) {
    ctx.font = font(40, 500);
    lines = wrapPlainText(context.chapterTitle, 780, (text) =>
      ctx.measureText(text).width,
    );
  }

  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  let y = 268;
  for (const line of lines) {
    ctx.fillText(line, PAGE_WIDTH / 2, y);
    y += lineHeight;
  }
  drawOrnament(ctx, PAGE_WIDTH / 2, y + 12, 180);
  return y + 66;
}

function drawPageNumber(ctx: CanvasRenderingContext2D, pageNumber: number): void {
  ctx.save();
  ctx.fillStyle = 'rgba(68, 44, 36, 0.78)';
  ctx.font = font(21, 500);
  ctx.textAlign = 'center';
  ctx.fillText(`${pageNumber}`, PAGE_WIDTH / 2, PAGE_HEIGHT - 88);
  ctx.strokeStyle = 'rgba(181, 138, 72, 0.6)';
  ctx.lineWidth = 0.8;
  ctx.globalAlpha = 0.75;
  ctx.beginPath();
  ctx.moveTo(PAGE_WIDTH / 2 - 36, PAGE_HEIGHT - 95);
  ctx.lineTo(PAGE_WIDTH / 2 - 16, PAGE_HEIGHT - 95);
  ctx.moveTo(PAGE_WIDTH / 2 + 16, PAGE_HEIGHT - 95);
  ctx.lineTo(PAGE_WIDTH / 2 + 36, PAGE_HEIGHT - 95);
  ctx.stroke();
  ctx.restore();
}

function drawTextPage(
  canvas: HTMLCanvasElement,
  page: TextPageData,
  context: PagePaintingContext,
): void {
  const ctx = prepareCanvas(canvas);
  paintPaper(ctx);

  const bodyStart = context.chapterStart
    ? drawChapterOpening(ctx, context)
    : (() => {
        drawRunningHeader(ctx, context.chapterTitle);
        return 174;
      })();

  const paragraphs = splitParagraphs(page.content);
  if (paragraphs.length === 0) return;

  const capParagraph = context.firstTextOfChapter ? dropCapParagraph(paragraphs) : null;
  const dropCapLetter = capParagraph === null ? '' : [...paragraphs[capParagraph]][0];
  if (capParagraph !== null) {
    const rest = [...paragraphs[capParagraph]].slice(1).join('').replace(/^\s+/, '');
    paragraphs[capParagraph] = rest || paragraphs[capParagraph];
  }

  const availableHeight = PAGE_BOTTOM - bodyStart - 8;
  let fitted: ReturnType<typeof fitLayout> = null;
  let chosenLineHeight = 0;

  for (const size of BODY_SIZES) {
    const lineHeight = Math.round(size * BODY_LINE_RATIO);
    const measure = (text: string): number => {
      ctx.font = font(size);
      return ctx.measureText(text).width;
    };
    const capFontSize = Math.round(lineHeight * 2.2);
    ctx.font = font(capFontSize, 600);
    const capWidth = capParagraph === null ? 0 : ctx.measureText(dropCapLetter).width;
    const layout = layoutParagraphs(paragraphs, {
      maxWidth: PAGE_WIDTH - PAGE_MARGIN_X * 2,
      measure,
      lineHeight,
      indent: PARAGRAPH_INDENT,
      paragraphGap: PARAGRAPH_GAP,
      dropCap:
        capParagraph === null
          ? undefined
          : {
              width: capWidth,
              gap: DROP_CAP_GAP,
              lines: DROP_CAP_LINES,
              paragraph: capParagraph,
            },
    });
    if (layout.height <= availableHeight) {
      fitted = { layout, size };
      chosenLineHeight = lineHeight;
      break;
    }
  }

  if (!fitted) {
    throw new PageOverflowError(
      `La página ${context.pageNumber} ("${context.chapterTitle}") tiene demasiado texto. Divídela en dos páginas con --- en el archivo .md de la historia.`,
    );
  }

  const { layout, size } = fitted;
  const right = PAGE_WIDTH - PAGE_MARGIN_X;
  let baseline = bodyStart + chosenLineHeight * 0.82;

  let capStartLine = -1;
  let capBaseline = baseline;
  if (capParagraph !== null) {
    let y = baseline;
    for (let index = 0; index < layout.lines.length; index += 1) {
      const line = layout.lines[index];
      if (line.paragraphIndex === capParagraph) {
        capStartLine = index;
        capBaseline = y;
        break;
      }
      y += chosenLineHeight;
      if (line.paragraphEnd && index < layout.lines.length - 1) y += PARAGRAPH_GAP;
    }
  }

  if (capParagraph !== null) {
    const capFontSize = Math.round(chosenLineHeight * 2.2);
    ctx.font = font(capFontSize, 600);
    ctx.fillStyle = dropCapColor(context.green);
    ctx.textAlign = 'left';
    ctx.fillText(dropCapLetter, PAGE_MARGIN_X, capBaseline + chosenLineHeight);
    // Un toque de tinta clara en el interior de la capitular.
    ctx.font = font(capFontSize - 2, 600);
    ctx.fillStyle = 'rgba(255, 244, 222, 0.09)';
    ctx.fillText(dropCapLetter, PAGE_MARGIN_X + 1, capBaseline + chosenLineHeight - 2);
  }

  ctx.textAlign = 'left';
  const dropCapX =
    capParagraph === null
      ? PAGE_MARGIN_X
      : PAGE_MARGIN_X +
        (() => {
          const capFontSize = Math.round(chosenLineHeight * 2.2);
          ctx.font = font(capFontSize, 600);
          const width = ctx.measureText(dropCapLetter).width;
          ctx.font = font(size);
          return width + DROP_CAP_GAP;
        })();
  for (let index = 0; index < layout.lines.length; index += 1) {
    const line = layout.lines[index];
    const isUnderCap =
      capStartLine >= 0 && index >= capStartLine && index < capStartLine + DROP_CAP_LINES;
    const x = isUnderCap ? dropCapX : PAGE_MARGIN_X + line.indent;
    ctx.font = font(size);
    ctx.fillStyle = INK;
    drawJustifiedLine(ctx, line, x, baseline, right);
    baseline += chosenLineHeight;
    if (line.paragraphEnd && index < layout.lines.length - 1) baseline += PARAGRAPH_GAP;
  }

  drawPageNumber(ctx, context.pageNumber);
}

export interface FittedQuoteAttribution {
  lines: string[];
  size: number;
  spacing: number;
  lineHeight: number;
}

export function fitQuoteAttribution(
  attribution: string,
  measure: (text: string, size: number, spacing: number) => number,
): FittedQuoteAttribution | null {
  const text = attribution.toUpperCase();
  for (const size of [19, 17, 15, 13]) {
    const spacing = (size * 2.8) / 19;
    const lines = wrapPlainText(text, 760, (line) => measure(line, size, spacing));
    if (lines.length <= 2) {
      return { lines, size, spacing, lineHeight: Math.round(size * 1.4) };
    }
  }
  return null;
}

function measureSpacedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  spacing: number,
): number {
  const chars = [...text];
  return (
    chars.reduce((sum, char) => sum + ctx.measureText(char).width, 0) +
    spacing * Math.max(0, chars.length - 1)
  );
}

function drawQuotePage(
  canvas: HTMLCanvasElement,
  page: QuotePageData,
  context: PagePaintingContext,
): void {
  const ctx = prepareCanvas(canvas);
  paintPaper(ctx);
  let top = 260;
  if (context.chapterStart) {
    const openingEnd = drawChapterOpening(ctx, context);
    top = Math.max(380, openingEnd + 36);
  } else {
    drawRunningHeader(ctx, context.chapterTitle);
  }

  const attribution = page.attribution
    ? fitQuoteAttribution(page.attribution, (text, size, spacing) => {
        ctx.font = font(size, 500);
        return measureSpacedText(ctx, text, spacing);
      })
    : null;
  if (page.attribution && !attribution) {
    throw new PageOverflowError(
      `La atribución de la cita de la página ${context.pageNumber} ("${context.chapterTitle}") es demasiado larga. Acórtala en el archivo .md de la historia.`,
    );
  }
  const extraAttributionHeight = attribution
    ? Math.max(0, attribution.lines.length - 1) * attribution.lineHeight
    : 0;

  // La cita se coloca ópticamente en el centro de la caja de texto. El
  // presupuesto descuenta la sangría superior y el pie (ornamento y firma)
  // para que una cita larga no invada el número de página.
  const quoteTop = 120;
  const availableHeight = PAGE_BOTTOM - top - quoteTop - 80 - extraAttributionHeight;
  const sizes = [46, 43, 40, 37, 34, 31];
  let lines: string[] = [];
  let chosen = 31;
  let lineHeight = 60;

  for (const size of sizes) {
    ctx.font = font(size, 400, true);
    const candidate = wrapPlainText(page.content, 690, (text) =>
      ctx.measureText(text).width,
    );
    lineHeight = Math.round(size * 1.48);
    if (candidate.length * lineHeight <= availableHeight) {
      lines = candidate;
      chosen = size;
      break;
    }
  }

  if (lines.length === 0) {
    throw new PageOverflowError(
      `La cita de la página ${context.pageNumber} es demasiado larga. Divídela en dos páginas.`,
    );
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(181, 138, 72, 0.55)';
  ctx.font = font(150, 400);
  ctx.fillText('“', PAGE_WIDTH / 2, top + 20);

  ctx.font = font(chosen, 400, true);
  ctx.fillStyle = INK;
  let y = top + quoteTop;
  for (const line of lines) {
    ctx.fillText(line, PAGE_WIDTH / 2, y);
    y += lineHeight;
  }

  drawOrnament(ctx, PAGE_WIDTH / 2, y + 18, 120);
  if (attribution) {
    ctx.fillStyle = GOLD;
    ctx.font = font(attribution.size, 500);
    let attributionY = y + 58;
    for (const line of attribution.lines) {
      drawSpacedText(ctx, line, PAGE_WIDTH / 2, attributionY, attribution.spacing);
      attributionY += attribution.lineHeight;
    }
  }

  drawPageNumber(ctx, context.pageNumber);
}

function drawImagePlaceholder(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(90, 31, 43, 0.045)';
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = 'rgba(90, 31, 43, 0.22)';
  ctx.setLineDash([7, 8]);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 10, y + 10, width - 20, height - 20);
  ctx.setLineDash([]);
  ctx.fillStyle = INK_SOFT;
  ctx.font = font(26, 400, true);
  ctx.textAlign = 'center';
  ctx.fillText('Imagen no disponible', x + width / 2, y + height / 2);
  ctx.font = font(18, 500);
  ctx.fillStyle = GOLD;
  drawSpacedText(
    ctx,
    'REVISA LA RUTA DE LA IMAGEN',
    x + width / 2,
    y + height / 2 + 38,
    1.8,
  );
  ctx.restore();
}

function drawImagePlate(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement | null,
  x: number,
  y: number,
  width: number,
  height: number,
): void {
  const padding = 16;
  ctx.save();
  ctx.shadowColor = 'rgba(50, 26, 20, 0.22)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#fffaf0';
  ctx.fillRect(x - padding, y - padding, width + padding * 2, height + padding * 2);
  ctx.restore();
  ctx.strokeStyle = 'rgba(181, 138, 72, 0.75)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(
    x - padding + 7,
    y - padding + 7,
    width + padding * 2 - 14,
    height + padding * 2 - 14,
  );

  if (image) {
    ctx.drawImage(image, x, y, width, height);
  } else {
    drawImagePlaceholder(ctx, x, y, width, height);
  }
}

function drawImageCaption(
  ctx: CanvasRenderingContext2D,
  caption: string,
  captionY: number,
): void {
  ctx.fillStyle = INK_SOFT;
  ctx.font = font(27, 400, true);
  let lines = wrapPlainText(caption, 700, (text) => ctx.measureText(text).width);
  if (lines.length > 2) {
    ctx.font = font(24, 400, true);
    lines = wrapPlainText(caption, 700, (text) => ctx.measureText(text).width);
  }
  ctx.textAlign = 'center';
  lines.slice(0, 3).forEach((line, index) => {
    ctx.fillText(line, PAGE_WIDTH / 2, captionY + index * 36);
  });
  drawOrnament(ctx, PAGE_WIDTH / 2, captionY + Math.min(lines.length, 3) * 36 + 4, 90);
}

function drawImagePage(
  canvas: HTMLCanvasElement,
  page: ImagePageData,
  context: PagePaintingContext,
  image: HTMLImageElement | null,
): void {
  const ctx = prepareCanvas(canvas);
  paintPaper(ctx);
  let top = 210;
  if (context.chapterStart) {
    const openingEnd = drawChapterOpening(ctx, context);
    top = Math.max(372, openingEnd + 24);
  } else {
    drawRunningHeader(ctx, context.chapterTitle);
  }

  const maxFrameWidth = 760;
  const maxFrameHeight = Math.min(860, PAGE_BOTTOM - top - 130);
  const padding = 16;

  let frameWidth = maxFrameWidth;
  let frameHeight = maxFrameHeight;
  if (image && image.naturalWidth > 0 && image.naturalHeight > 0) {
    const scale = Math.min(
      maxFrameWidth / image.naturalWidth,
      maxFrameHeight / image.naturalHeight,
    );
    frameWidth = image.naturalWidth * scale;
    frameHeight = image.naturalHeight * scale;
  }
  const x = (PAGE_WIDTH - frameWidth) / 2;
  const y = top + Math.max(0, (maxFrameHeight - frameHeight) / 2);

  drawImagePlate(ctx, image, x, y, frameWidth, frameHeight);

  if (page.caption) {
    drawImageCaption(ctx, page.caption, y + frameHeight + padding + 56);
  }

  drawPageNumber(ctx, context.pageNumber);
}

/** Ilustración a plana de la página izquierda, frente a la apertura del
 *  capítulo: sin encabezado ni folio. */
export function paintOpeningImage(
  canvas: HTMLCanvasElement,
  page: ImagePageData,
  image: HTMLImageElement | null,
): void {
  const ctx = prepareCanvas(canvas);
  paintPaper(ctx);

  const maxFrameWidth = 780;
  const maxFrameHeight = 980;
  let frameWidth = maxFrameWidth;
  let frameHeight = maxFrameHeight;
  if (image && image.naturalWidth > 0 && image.naturalHeight > 0) {
    const scale = Math.min(
      maxFrameWidth / image.naturalWidth,
      maxFrameHeight / image.naturalHeight,
    );
    frameWidth = image.naturalWidth * scale;
    frameHeight = image.naturalHeight * scale;
  }
  const x = (PAGE_WIDTH - frameWidth) / 2;
  const y = (PAGE_HEIGHT - frameHeight) / 2;
  drawImagePlate(ctx, image, x, y, frameWidth, frameHeight);

  if (page.caption) {
    drawImageCaption(ctx, page.caption, y + frameHeight + 16 + 56);
  }
}

export function paintContentPage(
  canvas: HTMLCanvasElement,
  page: PageData,
  context: PagePaintingContext,
  image: HTMLImageElement | null,
): void {
  switch (page.type) {
    case 'text':
      drawTextPage(canvas, page, context);
      break;
    case 'quote':
      drawQuotePage(canvas, page, context);
      break;
    case 'image':
      drawImagePage(canvas, page, context, image);
      break;
    default: {
      const exhaustive: never = page;
      throw new Error(`Tipo de página desconocido: ${String(exhaustive)}`);
    }
  }
}

export function paintBlankPage(canvas: HTMLCanvasElement): void {
  const ctx = prepareCanvas(canvas);
  paintPaper(ctx);
  ctx.fillStyle = 'rgba(181, 138, 72, 0.4)';
  drawOrnament(ctx, PAGE_WIDTH / 2, PAGE_HEIGHT / 2, 70);
}

export interface FittedPartTitle {
  lines: string[];
  size: number;
  lineHeight: number;
}

export function fitPartTitle(
  title: string,
  measure: (text: string, size: number) => number,
): FittedPartTitle | null {
  for (const size of [82, 70, 58, 48, 40]) {
    const lines = wrapPlainText(title, 780, (line) => measure(line, size));
    const lineHeight = Math.round(size * 1.12);
    if (lines.length <= 3 && lines.length * lineHeight <= 160) {
      return { lines, size, lineHeight };
    }
  }
  return null;
}

/** Portadilla de una parte: mismo papel y tinta que el resto del interior. */
export function paintPartPage(canvas: HTMLCanvasElement, title: string): void {
  const ctx = prepareCanvas(canvas);
  paintPaper(ctx);
  drawOrnament(ctx, PAGE_WIDTH / 2, 320, 190);
  const fitted = fitPartTitle(title, (text, size) => {
    ctx.font = font(size, 500);
    return ctx.measureText(text).width;
  });
  if (!fitted) {
    throw new PageOverflowError(
      `El título de la parte «${title}» es demasiado largo. Acórtalo en el archivo .md de la historia.`,
    );
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = font(fitted.size, 500);
  const firstY = 440 - ((fitted.lines.length - 1) * fitted.lineHeight) / 2;
  fitted.lines.forEach((line, index) => {
    ctx.fillText(line, PAGE_WIDTH / 2, firstY + index * fitted.lineHeight);
  });
  drawOrnament(ctx, PAGE_WIDTH / 2, 520, 190);
}
