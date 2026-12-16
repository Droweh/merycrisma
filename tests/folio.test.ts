import { describe, expect, it } from 'vitest';
import type { BuiltBook } from '../src/book/buildBook';
import { folioAppearance, viewerTurn } from '../src/book/folio';

const book = { mobile: false, spineCanvas: {} } as unknown as BuiltBook;

describe('folioAppearance', () => {
  it('deja la tapa y el escritorio en vino fuera de la Parte II', () => {
    const appearance = folioAppearance(book, true);
    expect(appearance.folio?.binding?.coverColor).toEqual({ hex: '#4a1620', model: 'hex' });
    expect(appearance.folio?.surface).toEqual({ type: 'walnut' });
    expect(appearance.folio?.lighting?.shadows).toBe(true);
  });

  it('vira la tapa y el escritorio al verde en la Parte II', () => {
    const appearance = folioAppearance(book, false, true);
    expect(appearance.folio?.binding?.coverColor).toEqual({ hex: '#1c4a2e', model: 'hex' });
    expect(appearance.folio?.surface).toEqual({
      type: 'plain',
      color: { hex: '#0d2b1b', model: 'hex' },
    });
    expect(appearance.folio?.lighting?.shadows).toBe(false);
  });
});

describe('viewerTurn', () => {
  it('en 2D nunca usa WebGL aunque esté disponible', () => {
    expect(viewerTurn('2d', false, true)).toBe('flat');
    expect(viewerTurn('2d', false, false)).toBe('flat');
  });

  it('en 3D usa WebGL si existe y cae al giro plano si no', () => {
    expect(viewerTurn('3d', false, true)).toBe('3d');
    expect(viewerTurn('3d', false, false)).toBe('flat');
  });

  it('con movimiento reducido no anima en ningún modo', () => {
    expect(viewerTurn('3d', true, true)).toBe('instant');
    expect(viewerTurn('2d', true, true)).toBe('instant');
  });
});
