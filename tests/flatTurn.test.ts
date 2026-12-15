import { describe, expect, it } from 'vitest';
import { flatTurnSides } from '../src/book/flatTurn';

describe('flatTurnSides', () => {
  it('al abrir la portada, el dorso es la primera página izquierda', () => {
    expect(flatTurnSides(0, 1, 10)).toEqual({
      baseLeft: null,
      baseRight: 2,
      front: 0,
      back: 1,
    });
  });

  it('al avanzar, la base conserva las páginas exteriores y la hoja las interiores', () => {
    expect(flatTurnSides(3, 4, 20)).toEqual({
      baseLeft: 5,
      baseRight: 8,
      front: 6,
      back: 7,
    });
  });

  it('al retroceder gira la misma hoja en sentido contrario', () => {
    expect(flatTurnSides(4, 3, 20)).toEqual(flatTurnSides(3, 4, 20));
  });

  it('el último pliego puede no tener página derecha', () => {
    expect(flatTurnSides(1, 2, 4)).toEqual({
      baseLeft: 1,
      baseRight: null,
      front: 2,
      back: 3,
    });
  });
});
