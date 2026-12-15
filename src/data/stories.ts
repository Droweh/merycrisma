import type { BookData, BookMeta } from './types';
import { parseStoryMarkdown } from './markdown';
import { parseBookData } from './validate';
import hombreMd from './historias/hombre.md?raw';
import mujerMd from './historias/mujer.md?raw';

export type PovId = 'hombre' | 'mujer';

export interface PovOption {
  id: PovId;
  label: string;
  hint: string;
}

export const POV_OPTIONS: readonly PovOption[] = [
  {
    id: 'hombre',
    label: 'POV hombre',
    hint: 'La historia contada por él',
  },
  {
    id: 'mujer',
    label: 'POV mujer',
    hint: 'La historia contada por ella',
  },
];

const STORIES: Record<PovId, { source: string; file: string }> = {
  hombre: { source: hombreMd, file: 'hombre.md' },
  mujer: { source: mujerMd, file: 'mujer.md' },
};

/** Construye el libro completo de una mirada y lo valida antes de pintarlo. */
export function buildStory(meta: BookMeta, pov: PovId): BookData {
  const story = STORIES[pov];
  const file = `src/data/historias/${story.file}`;
  const chapters = parseStoryMarkdown(story.source, file);
  return parseBookData({ ...meta, chapters }, file);
}
