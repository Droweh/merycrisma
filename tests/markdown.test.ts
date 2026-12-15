import { describe, expect, it } from 'vitest';
import hombre from '../src/data/historias/hombre.md?raw';
import mujer from '../src/data/historias/mujer.md?raw';
import { parseStoryMarkdown } from '../src/data/markdown';

describe('parseStoryMarkdown', () => {
  it('divide capítulos y páginas y conserva los párrafos', () => {
    const chapters = parseStoryMarkdown(
      [
        '# Uno',
        '',
        'Primer párrafo.',
        '',
        'Segundo párrafo.',
        '',
        '---',
        '',
        'Otra página.',
        '',
        '# Dos',
        '',
        'Final.',
      ].join('\n'),
      'prueba.md',
    );

    expect(chapters).toHaveLength(2);
    expect(chapters[0].title).toBe('Uno');
    expect(chapters[0].pages).toEqual([
      { type: 'text', content: 'Primer párrafo.\n\nSegundo párrafo.' },
      { type: 'text', content: 'Otra página.' },
    ]);
    expect(chapters[1].pages).toEqual([{ type: 'text', content: 'Final.' }]);
  });

  it('reconoce una cita y su atribución', () => {
    const chapters = parseStoryMarkdown(
      '# Uno\n\n> Una frase que importa.\n> — Para ti',
      'prueba.md',
    );
    expect(chapters[0].pages[0]).toEqual({
      type: 'quote',
      content: 'Una frase que importa.',
      attribution: 'Para ti',
    });
  });

  it('reconoce una imagen con descripción y pie', () => {
    const chapters = parseStoryMarkdown(
      '# Uno\n\n![Nosotros en la playa](/images/verano.jpg "El primer viaje")',
      'prueba.md',
    );
    expect(chapters[0].pages[0]).toEqual({
      type: 'image',
      src: '/images/verano.jpg',
      alt: 'Nosotros en la playa',
      caption: 'El primer viaje',
    });
  });

  it('usa una imagen suelta antes del primer capítulo como apertura', () => {
    const chapters = parseStoryMarkdown(
      '![Retrato](/images/retrato.jpg "Demetrio")\n\n# Las manos\n\nTexto.',
      'prueba.md',
    );
    expect(chapters[0].openingImage).toEqual({
      type: 'image',
      src: '/images/retrato.jpg',
      alt: 'Retrato',
      caption: 'Demetrio',
    });
    expect(chapters[0].pages).toEqual([{ type: 'text', content: 'Texto.' }]);
  });

  it('acepta una imagen de apertura sin ruta como no disponible', () => {
    const chapters = parseStoryMarkdown(
      '![Retrato]()\n\n# Uno\n\nTexto.',
      'prueba.md',
    );
    expect(chapters[0].openingImage).toMatchObject({
      type: 'image',
      src: '',
      alt: 'Retrato',
    });
  });

  it('asigna los capítulos a la parte abierta con ## y no la cuenta como capítulo', () => {
    const chapters = parseStoryMarkdown(
      [
        '# Uno',
        '',
        'Antes.',
        '',
        '## Parte II',
        '',
        '# Dos',
        '',
        'Después.',
        '',
        '---',
        '',
        'Sigue.',
      ].join('\n'),
      'prueba.md',
    );
    expect(chapters.map((chapter) => [chapter.title, chapter.part])).toEqual([
      ['Uno', undefined],
      ['Dos', 'Parte II'],
    ]);
    expect(chapters[1].pages).toHaveLength(2);
  });

  it('rechaza encabezados que no sean # o ## dentro de una página', () => {
    expect(() =>
      parseStoryMarkdown('# Uno\n\nTexto\n\n### Nota', 'prueba.md'),
    ).toThrow(/capítulos y ## para partes/);
  });

  it('acepta las dos historias del proyecto con sus dos partes', () => {
    for (const [source, file] of [
      [hombre, 'hombre.md'],
      [mujer, 'mujer.md'],
    ] as const) {
      const chapters = parseStoryMarkdown(source, file);
      expect(chapters).toHaveLength(20);
      expect(chapters.slice(0, 10).every((chapter) => chapter.part === undefined)).toBe(true);
      expect(chapters.slice(10).every((chapter) => chapter.part === 'Parte II')).toBe(true);
      expect(chapters[10].title).toBe('La sala');
      expect(chapters[19].title).toBe('Interludio 2');
      for (const chapter of chapters) {
        expect(chapter.title.trim()).not.toBe('');
        expect(chapter.pages.length).toBeGreaterThan(0);
      }
    }
  });

  it('explica que el texto debe empezar con un capítulo', () => {
    expect(() => parseStoryMarkdown('Texto suelto.', 'prueba.md')).toThrow(/capítulo/);
  });

  it('no permite mezclar una imagen con texto en la misma página', () => {
    expect(() =>
      parseStoryMarkdown('# Uno\n\n![Foto](/foto.jpg)\n\nTexto', 'prueba.md'),
    ).toThrow(/imagen/);
  });

  it('ignora los comentarios HTML', () => {
    const chapters = parseStoryMarkdown(
      '<!-- nota para mí -->\n# Uno\n\nTexto.',
      'prueba.md',
    );
    expect(chapters[0].pages).toEqual([{ type: 'text', content: 'Texto.' }]);
  });
});
