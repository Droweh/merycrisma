import type {
  FolioAppearance,
  FolioOptions,
  FolioState,
  FolioViewer,
} from 'postext-folio';
import { prefersReducedMotion } from './assets';
import type { BuiltBook } from './buildBook';

export interface ViewerCallbacks {
  onChange: (state: FolioState) => void;
  onTarget: (state: FolioState) => void;
  onLayout: () => void;
}

export function folioAppearance(book: BuiltBook, shadows: boolean): FolioAppearance {
  return {
    pageWidthMm: 150,
    covers: { front: true, back: true },
    spineImage: book.spineCanvas,
    folio: {
      tilt: book.mobile ? 19 : 24,
      yaw: 0,
      paper: {
        type: 'bookWove',
        grammage: 140,
        bulk: 1.1,
        finish: 'uncoated',
        texture: 'wove',
        textureStrength: 0.8,
        shade: { hex: '#fff8ec', model: 'hex' },
        showThrough: false,
      },
      binding: {
        type: 'hardcover',
        cover: 'pages',
        coverMaterial: 'leather',
        coverColor: { hex: '#4a1620', model: 'hex' },
      },
      surface: { type: 'walnut' },
      lighting: {
        environment: 'lamp',
        intensity: 1.06,
        shadows,
      },
    },
  };
}

export async function createBookViewer(
  host: HTMLElement,
  book: BuiltBook,
  callbacks: ViewerCallbacks,
): Promise<FolioViewer> {
  const { createFolio } = await import('postext-folio');
  const options: FolioOptions = {
    pages: book.pages,
    firstPageRecto: true,
    mode: 'auto',
    animate: !prefersReducedMotion(),
    controls: false,
    showCount: false,
    labels: {
      region: `Libro «${book.data.title}», de ${book.data.author}.`,
      prev: 'Página anterior',
      next: 'Página siguiente',
      count: (pages, total) =>
        `Página${pages.length > 1 ? 's' : ''} ${pages.map((page) => page + 1).join(' y ')} de ${total}`,
    },
    appearance: folioAppearance(book, true),
    onChange: callbacks.onChange,
    onTarget: callbacks.onTarget,
    onLayout: callbacks.onLayout,
  };

  return createFolio(host, options);
}
