import { describe, expect, it } from 'vitest';
import { dropCapColor, dropCapParagraph } from '../src/book/paintPage';
import { PART_GREEN, WINE } from '../src/book/paper';
import { layoutParagraphs } from '../src/book/typography';

describe('capitular de capítulo', () => {
  it('va en vino fuera de las partes y en verde dentro de la Parte II', () => {
    expect(dropCapColor(false)).toBe(WINE);
    expect(dropCapColor(true)).toBe(PART_GREEN);
  });

  it('usa el mismo verde que el fondo de la Parte II', () => {
    expect(PART_GREEN).toBe('#12351f');
  });

  it('abre el texto tras la fecha y reserva su ancho en ese párrafo', () => {
    expect(dropCapParagraph(['Martes 23 de octubre, 18:00', 'Me eligieron.'])).toBe(1);
    expect(dropCapParagraph(['Me desperté con la mano cerrada.'])).toBe(0);
    expect(dropCapParagraph(['Martes 23 de octubre, 18:00'])).toBeNull();
    expect(dropCapParagraph(['Martes 23 de octubre, 18:00', '—Hola.'])).toBeNull();

    const layout = layoutParagraphs(['fecha', 'i'], {
      maxWidth: 100,
      measure: (text) => text.length * 10,
      lineHeight: 20,
      indent: 10,
      paragraphGap: 8,
      dropCap: { width: 30, gap: 20, lines: 2, paragraph: 1 },
    });
    expect(layout.lines[0].targetWidth).toBe(100);
    expect(layout.lines[1].targetWidth).toBe(50);
  });
});
