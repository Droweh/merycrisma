/** Maquetación de texto para las páginas del libro. No usamos el flujo
 *  automático de un elemento DOM: cada línea se mide y se justifica a mano,
 *  para que el resultado sea idéntico en todos los navegadores. */

export interface DropCapLayout {
  width: number;
  gap: number;
  lines: number;
  /** Párrafo donde empieza la capitular; por defecto, el primero. */
  paragraph?: number;
}

export interface TypeLayoutOptions {
  maxWidth: number;
  measure: (text: string) => number;
  lineHeight: number;
  indent: number;
  paragraphGap: number;
  dropCap?: DropCapLayout;
}

export interface TypeLine {
  text: string;
  width: number;
  targetWidth: number;
  indent: number;
  paragraphIndex: number;
  paragraphEnd: boolean;
}

export interface TypeLayout {
  lines: TypeLine[];
  height: number;
}

export function splitParagraphs(content: string): string[] {
  return content
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

/** Divide una palabra que no cabe en el ancho disponible. Sin guiones:
 *  preferimos no inventar cortes en una carta personal. */
function splitLongWord(
  word: string,
  maxWidth: number,
  measure: (text: string) => number,
): [string, string] {
  if (word.length === 1) return [word, ''];
  let end = word.length - 1;
  while (end > 1 && measure(word.slice(0, end)) > maxWidth) end -= 1;
  return [word.slice(0, end), word.slice(end)];
}

export function layoutParagraphs(
  paragraphs: string[],
  options: TypeLayoutOptions,
): TypeLayout {
  const lines: TypeLine[] = [];
  const { maxWidth, measure, lineHeight, indent, paragraphGap, dropCap } = options;
  const capParagraph = dropCap?.paragraph ?? 0;
  let lineIndex = 0;
  let capStartLine = -1;

  paragraphs.forEach((paragraph, paragraphIndex) => {
    const words = paragraph.split(/\s+/).filter(Boolean);
    let firstLine = true;

    while (words.length > 0) {
      if (dropCap && firstLine && paragraphIndex === capParagraph) {
        capStartLine = lineIndex;
      }
      let lineIndent = firstLine && paragraphIndex > 0 ? indent : 0;
      let available = maxWidth - lineIndent;
      if (
        dropCap &&
        capStartLine >= 0 &&
        lineIndex >= capStartLine &&
        lineIndex < capStartLine + dropCap.lines
      ) {
        lineIndent = 0;
        available = maxWidth - dropCap.width - dropCap.gap;
      }

      const lineWords: string[] = [];
      let text = '';
      while (words.length > 0) {
        const next = words[0];
        const candidate = lineWords.length > 0 ? `${text} ${next}` : next;
        if (measure(candidate) <= available) {
          lineWords.push(words.shift()!);
          text = candidate;
          continue;
        }
        if (lineWords.length === 0) {
          const [head, tail] = splitLongWord(next, available, measure);
          words.shift();
          if (tail) words.unshift(tail);
          lineWords.push(head);
          text = head;
        }
        break;
      }

      const paragraphEnd = words.length === 0;
      const width = measure(text);
      lines.push({
        text,
        width,
        targetWidth: available,
        indent: lineIndent,
        paragraphIndex,
        paragraphEnd,
      });
      firstLine = false;
      lineIndex += 1;
    }
  });

  const extraGaps = paragraphs.length > 1 ? paragraphs.length - 1 : 0;
  return {
    lines,
    height: lines.length * lineHeight + extraGaps * paragraphGap,
  };
}

/** Dibuja una línea justificada entre `left` y `right`. La última línea de
 *  cada párrafo queda alineada a la izquierda, como en un libro impreso. */
export function drawJustifiedLine(
  ctx: CanvasRenderingContext2D,
  line: TypeLine,
  left: number,
  baseline: number,
  right: number,
): void {
  if (line.paragraphEnd || line.text.trim().split(/\s+/).length < 2) {
    ctx.fillText(line.text, left, baseline);
    return;
  }

  const words = line.text.split(' ');
  const widths = words.map((word) => ctx.measureText(word).width);
  const naturalWidth = widths.reduce((sum, width) => sum + width, 0);
  const gap = Math.max(0, (right - left - naturalWidth) / (words.length - 1));
  let x = left;
  for (let i = 0; i < words.length; i += 1) {
    ctx.fillText(words[i], x, baseline);
    x += widths[i] + gap;
  }
}

export function wrapPlainText(
  text: string,
  maxWidth: number,
  measure: (text: string) => number,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (let index = 0; index < words.length; index += 1) {
    const word = words[index];
    const candidate = current ? `${current} ${word}` : word;
    if (measure(candidate) <= maxWidth) {
      current = candidate;
      continue;
    }
    if (current) {
      lines.push(current);
      current = '';
    }
    if (measure(word) > maxWidth) {
      const [head, tail] = splitLongWord(word, maxWidth, measure);
      lines.push(head);
      if (tail) {
        words.splice(index + 1, 0, tail);
      }
    } else {
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/** Ajusta el cuerpo hasta que quepa en el alto disponible. Devuelve null si
 *  ni siquiera a 28 px cabe: entonces el libro avisa en vez de cortar texto. */
export function fitLayout(
  paragraphs: string[],
  makeOptions: (size: number) => Omit<TypeLayoutOptions, 'lineHeight'> & { lineHeight: number },
  sizes: readonly number[],
  availableHeight: number,
): { layout: TypeLayout; size: number } | null {
  for (const size of sizes) {
    const layout = layoutParagraphs(paragraphs, makeOptions(size));
    if (layout.height <= availableHeight) return { layout, size };
  }
  return null;
}
