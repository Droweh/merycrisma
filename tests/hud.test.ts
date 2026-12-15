import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { FolioState } from 'postext-folio';
import { describe, expect, it } from 'vitest';
import type { BuiltBook } from '../src/book/buildBook';
import { Hud } from '../src/components/Hud';

const book = {
  data: { title: 'Nuestro libro' },
  meta: [
    { label: 'Portada' },
    { label: 'Parte II', part: 'Parte II' },
    {
      label: 'Capítulo XI · La sala',
      chapterNumber: 11,
      chapterTitle: 'La sala',
      part: 'Parte II',
    },
  ],
} as unknown as BuiltBook;

const props = {
  book,
  state: { spread: 1, pages: [1, 2] } as FolioState,
  totalSpreads: 3,
  muted: false,
  visible: true,
  onPrev: () => undefined,
  onNext: () => undefined,
  onToggleMute: () => undefined,
};

function render(part?: string): string {
  return renderToStaticMarkup(
    createElement(Hud, { ...props, ...(part === undefined ? {} : { part }) }),
  );
}

describe('Hud', () => {
  it('tiñe de verde las dos barras durante la Parte II', () => {
    const html = render('Parte II');
    expect(html).toContain('hud-top hud-verde');
    expect(html).toContain('hud-bottom hud-fade hud-verde');
    expect(html.match(/data-hud="verde"/g)).toHaveLength(2);
  });

  it('vuelve al vino fuera de la Parte II', () => {
    const html = render();
    expect(html).not.toContain('hud-verde');
    expect(html.match(/data-hud="vino"/g)).toHaveLength(2);
  });
});
