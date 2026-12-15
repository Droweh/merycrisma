import { describe, expect, it } from 'vitest';
import { dropCapColor } from '../src/book/paintPage';
import { PART_GREEN, WINE } from '../src/book/paper';

describe('capitular de capítulo', () => {
  it('va en vino fuera de las partes y en verde dentro de la Parte II', () => {
    expect(dropCapColor(false)).toBe(WINE);
    expect(dropCapColor(true)).toBe(PART_GREEN);
  });

  it('usa el mismo verde que el fondo de la Parte II', () => {
    expect(PART_GREEN).toBe('#12351f');
  });
});
