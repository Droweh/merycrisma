import { describe, expect, it } from 'vitest';
import {
  fitLayout,
  layoutParagraphs,
  splitParagraphs,
  wrapPlainText,
} from '../src/book/typography';

const measureTen = (text: string): number => text.length * 10;

describe('typography', () => {
  it('separa párrafos y normaliza los espacios', () => {
    expect(splitParagraphs('  Hola   mundo. \n\n\n Otra   frase.  ')).toEqual([
      'Hola mundo.',
      'Otra frase.',
    ]);
  });

  it('maqueta líneas sin pasarse del ancho disponible', () => {
    const layout = layoutParagraphs(['uno dos tres cuatro cinco seis'], {
      maxWidth: 100,
      measure: measureTen,
      lineHeight: 20,
      indent: 0,
      paragraphGap: 0,
    });
    expect(layout.lines.length).toBeGreaterThan(1);
    for (const line of layout.lines) expect(line.width).toBeLessThanOrEqual(100);
    expect(layout.lines.map((line) => line.text).join(' ')).toBe('uno dos tres cuatro cinco seis');
  });

  it('parte una palabra que no cabe sin perder caracteres', () => {
    const lines = wrapPlainText('extraordinariamente', 80, measureTen);
    expect(lines.join('')).toBe('extraordinariamente');
    for (const line of lines) expect(line.length * 10).toBeLessThanOrEqual(80);
  });

  it('no se queda en bucle con una sola letra más ancha que la línea', () => {
    const layout = layoutParagraphs(['a'], {
      maxWidth: 5,
      measure: () => 10,
      lineHeight: 20,
      indent: 0,
      paragraphGap: 0,
    });
    expect(layout.lines.map((line) => line.text)).toEqual(['a']);
    expect(wrapPlainText('a', 5, () => 10)).toEqual(['a']);
  });

  it('reserva la capitular aunque el primer párrafo ocupe una sola línea', () => {
    const layout = layoutParagraphs(['i', 'dos dos dos dos dos'], {
      maxWidth: 100,
      measure: measureTen,
      lineHeight: 20,
      indent: 10,
      paragraphGap: 8,
      dropCap: { width: 30, gap: 20, lines: 2 },
    });
    expect(layout.lines.map((line) => line.text)).toEqual(['i', 'dos', 'dos dos', 'dos dos']);
    expect(layout.lines[0].targetWidth).toBe(50);
    expect(layout.lines[1].targetWidth).toBe(50);
    expect(layout.lines[2].targetWidth).toBe(100);
  });

  it('reduce el tamaño de letra hasta que el texto cabe de alto', () => {
    const paragraphs = ['una frase larga que necesita varias líneas para entrar'];
    const makeOptions = (size: number) => ({
      maxWidth: 200,
      measure: (text: string) => text.length * size * 0.5,
      indent: 0,
      paragraphGap: 8,
      lineHeight: size * 1.5,
    });
    const small = fitLayout(paragraphs, makeOptions, [40, 20], 100);
    expect(small).not.toBeNull();
    expect(small!.size).toBe(20);
    expect(small!.layout.height).toBeLessThanOrEqual(100);
  });
});
