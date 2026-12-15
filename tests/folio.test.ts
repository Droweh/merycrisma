import { describe, expect, it } from 'vitest';
import type { BuiltBook } from '../src/book/buildBook';
import { folioAppearance } from '../src/book/folio';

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
