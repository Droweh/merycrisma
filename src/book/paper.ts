export const PAGE_WIDTH = 1024;
export const PAGE_HEIGHT = 1448;
// 1.5× el tamaño anterior: nítido en móviles sin cuadruplicar la memoria.
export const MOBILE_PAGE_WIDTH = 768;
export const MOBILE_PAGE_HEIGHT = 1086;

export const PAGE_MARGIN_X = 112;
export const PAGE_BOTTOM = 1324;

export const BODY_FONT = 'Cormorant Garamond';
export const INK = '#35241f';
export const INK_SOFT = '#5a4237';
export const WINE = '#5a1f2b';
/** El verde de la Parte II; lo usan las capitulares de sus capítulos. */
export const PART_GREEN = '#12351f';
export const GOLD = '#b58a48';
export const GOLD_LIGHT = '#ecd49a';
export const PAPER = '#fbf4e6';
export const PAPER_WARM = '#f1e2c7';

export function createPageCanvas(mobile: boolean): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = mobile ? MOBILE_PAGE_WIDTH : PAGE_WIDTH;
  canvas.height = mobile ? MOBILE_PAGE_HEIGHT : PAGE_HEIGHT;
  return canvas;
}

export function prepareCanvas(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('El navegador no permite dibujar el libro en canvas.');
  ctx.setTransform(canvas.width / PAGE_WIDTH, 0, 0, canvas.height / PAGE_HEIGHT, 0, 0);
  ctx.clearRect(0, 0, PAGE_WIDTH, PAGE_HEIGHT);
  return ctx;
}

export function font(size: number, weight: 400 | 500 | 600 = 400, italic = false): string {
  return `${italic ? 'italic ' : ''}${weight} ${size}px "${BODY_FONT}", Georgia, serif`;
}

let grainPattern: CanvasPattern | null = null;
const paperCache = new Map<string, HTMLCanvasElement>();

function getGrain(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  if (grainPattern) return grainPattern;
  const tile = document.createElement('canvas');
  tile.width = 220;
  tile.height = 220;
  const tctx = tile.getContext('2d');
  if (!tctx) return null;
  const data = tctx.createImageData(tile.width, tile.height);
  let seed = 0x5eeda11;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < data.data.length; i += 4) {
    const value = random();
    data.data[i] = value > 0.5 ? 255 : 84;
    data.data[i + 1] = value > 0.5 ? 247 : 63;
    data.data[i + 2] = value > 0.5 ? 228 : 42;
    data.data[i + 3] = Math.floor(Math.abs(value - 0.5) * 26);
  }
  tctx.putImageData(data, 0, 0);
  grainPattern = ctx.createPattern(tile, 'repeat');
  return grainPattern;
}

/** Fondo de papel compartido por todas las páginas interiores. El material
 *  del libro pone encima su propia textura y su luz. */
export function paintPaper(ctx: CanvasRenderingContext2D): void {
  const key = `${ctx.canvas.width}x${ctx.canvas.height}`;
  let cached = paperCache.get(key);
  if (!cached) {
    cached = document.createElement('canvas');
    cached.width = ctx.canvas.width;
    cached.height = ctx.canvas.height;
    const cacheCtx = cached.getContext('2d');
    if (cacheCtx) {
      cacheCtx.setTransform(ctx.getTransform());
      paintPaperBase(cacheCtx);
      paperCache.set(key, cached);
    }
  }
  if (cached) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(cached, 0, 0);
    ctx.restore();
    return;
  }
  paintPaperBase(ctx);
}

function paintPaperBase(ctx: CanvasRenderingContext2D): void {
  const gradient = ctx.createLinearGradient(0, 0, PAGE_WIDTH, PAGE_HEIGHT);
  gradient.addColorStop(0, PAPER);
  gradient.addColorStop(0.55, '#f9f0df');
  gradient.addColorStop(1, PAPER_WARM);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, PAGE_WIDTH, PAGE_HEIGHT);

  const grain = getGrain(ctx);
  if (grain) {
    ctx.save();
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = grain;
    ctx.fillRect(0, 0, PAGE_WIDTH, PAGE_HEIGHT);
    ctx.restore();
  }

  const edge = ctx.createRadialGradient(
    PAGE_WIDTH / 2,
    PAGE_HEIGHT / 2,
    PAGE_HEIGHT * 0.25,
    PAGE_WIDTH / 2,
    PAGE_HEIGHT / 2,
    PAGE_HEIGHT * 0.72,
  );
  edge.addColorStop(0, 'rgba(90, 31, 43, 0)');
  edge.addColorStop(1, 'rgba(90, 31, 43, 0.075)');
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, PAGE_WIDTH, PAGE_HEIGHT);
}

/** Texto con espaciado manual, útil para portadas y cabeceras. */
export function drawSpacedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  y: number,
  spacing: number,
): void {
  ctx.save();
  ctx.textAlign = 'left';
  const chars = [...text];
  const widths = chars.map((char) => ctx.measureText(char).width);
  const total = widths.reduce((sum, width) => sum + width, 0) + spacing * (chars.length - 1);
  let x = centerX - total / 2;
  for (let i = 0; i < chars.length; i += 1) {
    ctx.fillText(chars[i], x, y);
    x += widths[i] + spacing;
  }
  ctx.restore();
}

/** Ornamento discreto: línea, rombo y línea. */
export function drawOrnament(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  y: number,
  width = 150,
  color = GOLD,
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(centerX - width / 2, y);
  ctx.lineTo(centerX - 10, y);
  ctx.moveTo(centerX + 10, y);
  ctx.lineTo(centerX + width / 2, y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(centerX, y - 4.5);
  ctx.lineTo(centerX + 4.5, y);
  ctx.lineTo(centerX, y + 4.5);
  ctx.lineTo(centerX - 4.5, y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawHeart(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  y: number,
  size: number,
  alpha = 1,
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(centerX, y);
  ctx.scale(size / 24, size / 24);
  ctx.beginPath();
  ctx.moveTo(0, 7.2);
  ctx.bezierCurveTo(-2.1, 3.2, -10.8, -1.2, -10.8, -6.2);
  ctx.bezierCurveTo(-10.8, -10.7, -6.2, -12.6, -3.1, -11);
  ctx.bezierCurveTo(-1.4, -10.1, -0.4, -8.9, 0, -7.8);
  ctx.bezierCurveTo(0.4, -8.9, 1.4, -10.1, 3.1, -11);
  ctx.bezierCurveTo(6.2, -12.6, 10.8, -10.7, 10.8, -6.2);
  ctx.bezierCurveTo(10.8, -1.2, 2.1, 3.2, 0, 7.2);
  ctx.closePath();
  ctx.fillStyle = GOLD;
  ctx.fill();
  ctx.restore();
}

export function romanNumeral(value: number): string {
  const numbers: Array<[number, string]> = [
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
  ];
  let remaining = value;
  let result = '';
  for (const [amount, symbol] of numbers) {
    while (remaining >= amount) {
      result += symbol;
      remaining -= amount;
    }
  }
  return result;
}
