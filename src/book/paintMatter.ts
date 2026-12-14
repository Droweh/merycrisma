import type { BookData } from '../data/types';
import {
  drawHeart,
  drawOrnament,
  drawSpacedText,
  font,
  GOLD,
  GOLD_LIGHT,
  INK,
  INK_SOFT,
  PAGE_BOTTOM,
  PAGE_HEIGHT,
  PAGE_WIDTH,
  paintPaper,
  prepareCanvas,
} from './paper';
import { PageOverflowError } from './paintPage';
import { splitParagraphs, wrapPlainText } from './typography';

const COVER_LEATHER = '#3a1018';
const COVER_EDGE = '#18060a';

let leatherTile: HTMLCanvasElement | null = null;

function getLeatherTile(): HTMLCanvasElement | null {
  if (leatherTile) return leatherTile;
  const tile = document.createElement('canvas');
  tile.width = 192;
  tile.height = 192;
  const ctx = tile.getContext('2d');
  if (!ctx) return null;

  const image = ctx.createImageData(tile.width, tile.height);
  let seed = 0x1eaf0a11;
  const random = (): number => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < image.data.length; i += 4) {
    const value = random();
    const warm = value > 0.5;
    image.data[i] = warm ? 96 : 30;
    image.data[i + 1] = warm ? 38 : 8;
    image.data[i + 2] = warm ? 46 : 14;
    image.data[i + 3] = Math.floor(Math.abs(value - 0.5) * 46);
  }
  ctx.putImageData(image, 0, 0);
  leatherTile = tile;
  return tile;
}

/** Cuero con grano, viñeta y un borde más oscuro. La portada se dibuja
 *  entera en canvas para no depender de ninguna textura externa. */
function paintLeather(ctx: CanvasRenderingContext2D): void {
  const gradient = ctx.createLinearGradient(0, 0, PAGE_WIDTH * 0.7, PAGE_HEIGHT);
  gradient.addColorStop(0, '#4a1620');
  gradient.addColorStop(0.45, COVER_LEATHER);
  gradient.addColorStop(1, '#230a10');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, PAGE_WIDTH, PAGE_HEIGHT);

  const tile = getLeatherTile();
  if (tile) {
    const pattern = ctx.createPattern(tile, 'repeat');
    if (pattern) {
      ctx.save();
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, PAGE_WIDTH, PAGE_HEIGHT);
      ctx.restore();
    }
  }

  const vignette = ctx.createRadialGradient(
    PAGE_WIDTH * 0.48,
    PAGE_HEIGHT * 0.36,
    PAGE_HEIGHT * 0.12,
    PAGE_WIDTH / 2,
    PAGE_HEIGHT / 2,
    PAGE_HEIGHT * 0.78,
  );
  vignette.addColorStop(0, 'rgba(255, 225, 185, 0.06)');
  vignette.addColorStop(0.62, 'rgba(20, 4, 8, 0)');
  vignette.addColorStop(1, 'rgba(10, 2, 4, 0.55)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, PAGE_WIDTH, PAGE_HEIGHT);

  ctx.strokeStyle = COVER_EDGE;
  ctx.lineWidth = 22;
  ctx.strokeRect(11, 11, PAGE_WIDTH - 22, PAGE_HEIGHT - 22);
}

function drawCoverFrame(ctx: CanvasRenderingContext2D, inset = 62): void {
  ctx.save();
  ctx.strokeStyle = GOLD;
  ctx.globalAlpha = 0.72;
  ctx.lineWidth = 1.7;
  ctx.strokeRect(inset, inset, PAGE_WIDTH - inset * 2, PAGE_HEIGHT - inset * 2);
  ctx.globalAlpha = 0.32;
  ctx.lineWidth = 0.8;
  ctx.strokeRect(inset + 15, inset + 15, PAGE_WIDTH - (inset + 15) * 2, PAGE_HEIGHT - (inset + 15) * 2);

  // Diamantes discretos en las esquinas del marco.
  ctx.globalAlpha = 0.8;
  ctx.fillStyle = GOLD;
  for (const [x, y] of [
    [inset, inset],
    [PAGE_WIDTH - inset, inset],
    [inset, PAGE_HEIGHT - inset],
    [PAGE_WIDTH - inset, PAGE_HEIGHT - inset],
  ]) {
    ctx.beginPath();
    ctx.moveTo(x, y - 7);
    ctx.lineTo(x + 7, y);
    ctx.lineTo(x, y + 7);
    ctx.lineTo(x - 7, y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function fitCenteredText(
  ctx: CanvasRenderingContext2D,
  text: string,
  sizes: readonly number[],
  maxWidth: number,
  maxLines: number,
  weight: 400 | 500 | 600 = 500,
): { lines: string[]; size: number } {
  let fallback = { lines: [text], size: sizes[sizes.length - 1] };
  for (const size of sizes) {
    ctx.font = font(size, weight);
    const lines = wrapPlainText(text, maxWidth, (value) => ctx.measureText(value).width);
    fallback = { lines, size };
    if (lines.length <= maxLines) return fallback;
  }
  return fallback;
}

export function paintFrontCover(canvas: HTMLCanvasElement, data: BookData): void {
  const ctx = prepareCanvas(canvas);
  paintLeather(ctx);
  drawCoverFrame(ctx);

  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD_LIGHT;
  ctx.globalAlpha = 0.82;
  ctx.font = font(19, 500);
  drawSpacedText(ctx, 'UNA HISTORIA PARA TI', PAGE_WIDTH / 2, 264, 5.2);
  ctx.globalAlpha = 1;
  drawOrnament(ctx, PAGE_WIDTH / 2, 320, 190, GOLD);

  const title = fitCenteredText(ctx, data.title, [98, 90, 82, 74, 66, 58], 760, 3, 600);
  const lineHeight = Math.round(title.size * 1.06);
  ctx.font = font(title.size, 600);
  ctx.fillStyle = '#f6e6be';
  ctx.textAlign = 'center';
  const titleBlock = title.lines.length * lineHeight;
  let y = 600 - titleBlock / 2 + lineHeight * 0.78;
  for (const line of title.lines) {
    ctx.fillText(line, PAGE_WIDTH / 2, y);
    y += lineHeight;
  }

  drawOrnament(ctx, PAGE_WIDTH / 2, y + 26, 160, GOLD);

  let authorSize = 25;
  ctx.font = font(authorSize, 500);
  while (authorSize > 16 && ctx.measureText(data.author.toUpperCase()).width > 640) {
    authorSize -= 1;
    ctx.font = font(authorSize, 500);
  }
  ctx.fillStyle = GOLD_LIGHT;
  ctx.globalAlpha = 0.9;
  drawSpacedText(
    ctx,
    data.author.toUpperCase(),
    PAGE_WIDTH / 2,
    PAGE_HEIGHT - 236,
    Math.max(2, authorSize / 10),
  );
  ctx.globalAlpha = 1;
  drawHeart(ctx, PAGE_WIDTH / 2, PAGE_HEIGHT - 176, 18, 0.72);
}

export function paintBackCover(canvas: HTMLCanvasElement, data: BookData): void {
  const ctx = prepareCanvas(canvas);
  paintLeather(ctx);
  drawCoverFrame(ctx);

  const quote =
    data.backCoverQuote?.trim() ||
    'Hay historias que duran toda la vida.';
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.globalAlpha = 0.8;
  ctx.font = font(150, 400);
  ctx.fillText('“', PAGE_WIDTH / 2, 420);
  ctx.globalAlpha = 1;

  const fitted = fitCenteredText(ctx, quote, [46, 43, 40, 37, 34, 31], 680, 9, 400);
  const lineHeight = Math.round(fitted.size * 1.46);
  ctx.font = font(fitted.size, 400, true);
  ctx.fillStyle = '#f4e4c4';
  ctx.textAlign = 'center';
  let y = 620 - (fitted.lines.length * lineHeight) / 2 + lineHeight * 0.5;
  for (const line of fitted.lines) {
    ctx.fillText(line, PAGE_WIDTH / 2, y);
    y += lineHeight;
  }

  drawOrnament(ctx, PAGE_WIDTH / 2, y + 46, 150, GOLD);

  const signature = data.signature?.split(/\n+/).map((line) => line.trim()).filter(Boolean);
  if (signature?.length) {
    const base = Math.min(y + 128, PAGE_HEIGHT - 280);
    signature.forEach((line, index) => {
      ctx.fillStyle = GOLD_LIGHT;
      ctx.font = font(index === 0 ? 27 : 22, 500);
      drawSpacedText(
        ctx,
        line.toUpperCase(),
        PAGE_WIDTH / 2,
        base + index * 34,
        index === 0 ? 2.2 : 1.6,
      );
    });
  }

  drawHeart(ctx, PAGE_WIDTH / 2, PAGE_HEIGHT - 176, 20, 0.7);
}

/** El lomo se pinta aparte, estrecho y alto, porque la librería lo ajusta a
 *  la anchura real del bloque de páginas. */
export function createSpineCanvas(data: BookData): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 1600;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  gradient.addColorStop(0, '#2b0a10');
  gradient.addColorStop(0.5, '#43131c');
  gradient.addColorStop(1, '#22080e');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const tile = getLeatherTile();
  if (tile) {
    const pattern = ctx.createPattern(tile, 'repeat');
    if (pattern) {
      ctx.save();
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.restore();
    }
  }

  ctx.strokeStyle = GOLD;
  ctx.globalAlpha = 0.6;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(22, 34, canvas.width - 44, canvas.height - 68);
  ctx.globalAlpha = 0.3;
  ctx.lineWidth = 0.7;
  ctx.strokeRect(34, 46, canvas.width - 68, canvas.height - 92);
  ctx.globalAlpha = 1;

  ctx.save();
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = 'center';

  let titleSize = 66;
  ctx.font = font(titleSize, 600);
  while (titleSize > 26 && ctx.measureText(data.title).width > 1180) {
    titleSize -= 2;
    ctx.font = font(titleSize, 600);
  }
  ctx.fillStyle = GOLD_LIGHT;
  ctx.fillText(data.title, 0, -46);

  drawOrnament(ctx, 0, 28, 130, GOLD);

  let authorSize = 24;
  ctx.font = font(authorSize, 500);
  while (authorSize > 14 && ctx.measureText(data.author.toUpperCase()).width > 780) {
    authorSize -= 1;
    ctx.font = font(authorSize, 500);
  }
  ctx.fillStyle = GOLD;
  ctx.globalAlpha = 0.9;
  drawSpacedText(ctx, data.author.toUpperCase(), 0, 92, authorSize / 9);
  ctx.globalAlpha = 1;
  ctx.restore();
  drawHeart(ctx, canvas.width / 2, canvas.height - 96, 16, 0.7);
  return canvas;
}

function paintWineGround(ctx: CanvasRenderingContext2D): void {
  paintLeather(ctx);
  ctx.save();
  ctx.globalAlpha = 0.12;
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 1;
  for (let y = -PAGE_HEIGHT; y < PAGE_HEIGHT * 2; y += 96) {
    ctx.beginPath();
    ctx.moveTo(-PAGE_WIDTH, y);
    ctx.lineTo(PAGE_WIDTH * 2, y + PAGE_WIDTH);
    ctx.moveTo(-PAGE_WIDTH, y + PAGE_WIDTH);
    ctx.lineTo(PAGE_WIDTH * 2, y);
    ctx.stroke();
  }
  ctx.restore();
}

export function paintEndpaper(canvas: HTMLCanvasElement): void {
  const ctx = prepareCanvas(canvas);
  paintWineGround(ctx);

  drawCoverFrame(ctx, 86);

  ctx.save();
  ctx.strokeStyle = GOLD;
  ctx.globalAlpha = 0.62;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(PAGE_WIDTH / 2, PAGE_HEIGHT / 2 - 30, 118, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 0.28;
  ctx.beginPath();
  ctx.arc(PAGE_WIDTH / 2, PAGE_HEIGHT / 2 - 30, 102, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  drawHeart(ctx, PAGE_WIDTH / 2, PAGE_HEIGHT / 2 - 30, 46, 0.9);

  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.globalAlpha = 0.85;
  ctx.font = font(20, 500);
  drawSpacedText(ctx, 'EX LIBRIS', PAGE_WIDTH / 2, PAGE_HEIGHT / 2 + 150, 4.6);
  ctx.globalAlpha = 1;
}

function wrapDedication(
  ctx: CanvasRenderingContext2D,
  paragraphs: string[],
  size: number,
): { lines: Array<{ text: string; paragraphEnd: boolean }>; height: number; lineHeight: number } {
  ctx.font = font(size, 400, true);
  const maxWidth = 680;
  const lineHeight = Math.round(size * 1.58);
  const lines: Array<{ text: string; paragraphEnd: boolean }> = [];
  paragraphs.forEach((paragraph) => {
    const wrapped = wrapPlainText(paragraph, maxWidth, (value) => ctx.measureText(value).width);
    wrapped.forEach((line, index) => {
      lines.push({ text: line, paragraphEnd: index === wrapped.length - 1 });
    });
  });
  const paragraphGaps = Math.max(0, paragraphs.length - 1) * 20;
  return { lines, height: lines.length * lineHeight + paragraphGaps, lineHeight };
}

/** Dedicatoria con efecto de máquina de escribir. `progress` va de 0 a 1;
 *  con `prefers-reduced-motion` se llama directamente con 1. */
export function paintDedication(
  canvas: HTMLCanvasElement,
  data: BookData,
  progress: number,
): void {
  const ctx = prepareCanvas(canvas);
  paintPaper(ctx);

  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = font(19, 500);
  drawSpacedText(ctx, 'PARA TI', PAGE_WIDTH / 2, 246, 5.4);
  drawOrnament(ctx, PAGE_WIDTH / 2, 300, 170);

  const paragraphs = splitParagraphs(data.dedication);
  const sizes = [42, 40, 38, 36, 34, 32, 30];
  let chosen: ReturnType<typeof wrapDedication> | null = null;
  let chosenSize = 30;
  const available = 700;
  for (const size of sizes) {
    const candidate = wrapDedication(ctx, paragraphs, size);
    chosen = candidate;
    chosenSize = size;
    if (candidate.height <= available) break;
  }
  if (!chosen) {
    throw new PageOverflowError(
      'La dedicatoria no cabe en una página. Acórtala en src/data/book.json.',
    );
  }
  if (chosen.height > available) {
    throw new PageOverflowError(
      'La dedicatoria es demasiado larga para una página. Acórtala en src/data/book.json.',
    );
  }

  const startY = 382 + Math.max(0, (available - chosen.height) / 2);
  const totalChars = chosen.lines.reduce((sum, line) => sum + [...line.text].length, 0);
  const visible = Math.max(0, Math.min(totalChars, Math.round(totalChars * progress)));
  let remaining = visible;
  let baseline = startY + chosen.lineHeight * 0.8;
  let caret: { x: number; y: number } | null = null;

  ctx.font = font(chosenSize, 400, true);
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  const left = (PAGE_WIDTH - 680) / 2;

  for (const line of chosen.lines) {
    const chars = [...line.text];
    if (remaining >= chars.length) {
      ctx.fillText(line.text, left, baseline);
      remaining -= chars.length;
    } else if (remaining > 0) {
      const part = chars.slice(0, remaining).join('');
      ctx.fillText(part, left, baseline);
      caret = { x: left + ctx.measureText(part).width + 7, y: baseline };
      remaining = 0;
    } else if (remaining === 0 && progress > 0 && !caret) {
      caret = { x: left, y: baseline };
      remaining = -1;
    }
    baseline += chosen.lineHeight;
    if (line.paragraphEnd) baseline += 20;
  }

  if (progress < 1 && caret && Date.now() % 1000 < 560) {
    ctx.fillStyle = GOLD;
    ctx.fillRect(caret.x, caret.y - chosenSize * 0.72, 2, chosenSize);
  }

  ctx.textAlign = 'center';
  if (progress >= 1) {
    drawOrnament(ctx, PAGE_WIDTH / 2, PAGE_BOTTOM - 150, 130, 'rgba(181, 138, 72, 0.7)');
    ctx.fillStyle = INK_SOFT;
    ctx.font = font(22, 500);
    drawSpacedText(ctx, data.author.toUpperCase(), PAGE_WIDTH / 2, PAGE_BOTTOM - 106, 2.4);
    drawHeart(ctx, PAGE_WIDTH / 2, PAGE_BOTTOM - 48, 18, 0.62);
  }
}

/** Cierre con un corazón y partículas doradas que suben y se apagan. */
export function paintClosing(
  canvas: HTMLCanvasElement,
  signature: string | undefined,
  progress: number,
): void {
  const ctx = prepareCanvas(canvas);
  paintPaper(ctx);

  drawOrnament(ctx, PAGE_WIDTH / 2, 508, 190);
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = font(42, 400, true);
  ctx.fillText('Gracias por leer hasta aquí.', PAGE_WIDTH / 2, 600);

  const lines = signature?.split(/\n+/).map((line) => line.trim()).filter(Boolean) ?? [];
  lines.forEach((line, index) => {
    ctx.fillStyle = GOLD;
    ctx.font = font(index === 0 ? 23 : 19, 500);
    drawSpacedText(
      ctx,
      line.toUpperCase(),
      PAGE_WIDTH / 2,
      688 + index * 32,
      index === 0 ? 2.3 : 1.7,
    );
  });

  const heartY = 870;
  drawHeart(ctx, PAGE_WIDTH / 2, heartY, 22 + 8 * progress, 0.7 + 0.2 * progress);

  // Partículas deterministas: se dibujan alrededor del corazón y se elevan
  // con el progreso, desvaneciéndose al final.
  let seed = 0x51f15e;
  const random = (): number => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const alphaBase = Math.sin(Math.min(1, Math.max(0, progress)) * Math.PI * 0.8);
  ctx.save();
  for (let i = 0; i < 30; i += 1) {
    const angle = random() * Math.PI * 2;
    const radius = 60 + random() * 190;
    const rise = 40 + random() * 260;
    const size = 1.5 + random() * 3.4;
    const drift = random() * 30 - 15;
    const x = PAGE_WIDTH / 2 + Math.cos(angle) * radius * (0.55 + progress * 0.45) + drift * progress;
    const y = heartY - Math.sin(angle) * radius * 0.32 - rise * progress;
    ctx.globalAlpha = alphaBase * (0.25 + random() * 0.6);
    ctx.fillStyle = GOLD_LIGHT;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
