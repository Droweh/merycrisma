import { describe, expect, it } from 'vitest';
import { fitPartTitle, fitQuoteAttribution } from '../src/book/paintPage';

const measure = (text: string, size: number): number => [...text].length * size * 0.45;
const measureSpaced = (text: string, size: number, spacing: number): number => {
  const chars = [...text].length;
  return chars * size * 0.45 + spacing * Math.max(0, chars - 1);
};

describe('fitPartTitle', () => {
  it('mantiene el título de parte en una línea si cabe', () => {
    const fitted = fitPartTitle('Parte II', measure);
    expect(fitted).toMatchObject({ lines: ['Parte II'], size: 82 });
  });

  it('reduce y reparte el título antes de desbordar', () => {
    const longTitle = 'La ciudad de las mil puertas y los secretos que guarda el río';
    const fitted = fitPartTitle(longTitle, measure);
    expect(fitted).not.toBeNull();
    expect(fitted!.lines.length).toBeLessThanOrEqual(3);
    expect(fitted!.lines.length * fitted!.lineHeight).toBeLessThanOrEqual(160);
    for (const line of fitted!.lines) {
      expect(measure(line, fitted!.size)).toBeLessThanOrEqual(780);
    }
    expect(fitted!.size).toBeLessThan(82);
  });

  it('avisa cuando el título no cabe ni reducido', () => {
    expect(fitPartTitle('Palabra '.repeat(200), measure)).toBeNull();
  });
});

describe('fitQuoteAttribution', () => {
  it('mantiene la atribución corta en una línea', () => {
    const fitted = fitQuoteAttribution('Para ti', measureSpaced);
    expect(fitted).toMatchObject({ lines: ['PARA TI'], size: 19 });
    expect(fitted!.spacing).toBeCloseTo(2.8);
  });

  it('reduce y reparte una atribución larga en dos líneas', () => {
    const fitted = fitQuoteAttribution(
      'Una atribución bastante más larga de lo normal para una cita que no se acaba nunca',
      measureSpaced,
    );
    expect(fitted).not.toBeNull();
    expect(fitted!.lines.length).toBeLessThanOrEqual(2);
    for (const line of fitted!.lines) {
      expect(measureSpaced(line, fitted!.size, fitted!.spacing)).toBeLessThanOrEqual(760);
    }
  });

  it('avisa cuando la atribución no cabe ni reducida', () => {
    expect(fitQuoteAttribution('Palabra '.repeat(200), measureSpaced)).toBeNull();
  });
});
