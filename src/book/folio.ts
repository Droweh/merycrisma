import type {
  FolioAppearance,
  FolioOptions,
  FolioState,
  FolioViewer,
} from 'postext-folio';
import { prefersReducedMotion, supportsWebgl2 } from './assets';
import type { BuiltBook } from './buildBook';
import { createFlatTurn } from './flatTurn';

export interface ViewerCallbacks {
  onChange: (state: FolioState) => void;
  onTarget: (state: FolioState) => void;
  onLayout: () => void;
}

export type ViewMode = '3d' | '2d';

export type ViewerTurn = '3d' | 'flat' | 'instant';

/** El modo 2D nunca usa WebGL; el movimiento reducido manda sobre todo. */
export function viewerTurn(view: ViewMode, reduced: boolean, webgl: boolean): ViewerTurn {
  if (reduced) return 'instant';
  return view === '3d' && webgl ? '3d' : 'flat';
}

const COVER_VINO = '#4a1620';
const COVER_GREEN = '#1c4a2e';
const SURFACE_GREEN = '#0d2b1b';

/** La Parte II vira el marco del libro y el escritorio al verde del HUD. */
export function folioAppearance(
  book: BuiltBook,
  shadows: boolean,
  green = false,
): FolioAppearance {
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
        coverColor: { hex: green ? COVER_GREEN : COVER_VINO, model: 'hex' },
      },
      surface: green
        ? { type: 'plain', color: { hex: SURFACE_GREEN, model: 'hex' } }
        : { type: 'walnut' },
      lighting: {
        environment: 'lamp',
        intensity: 1.06,
        shadows,
      },
    },
  };
}

type CreateFolio = (typeof import('postext-folio'))['createFolio'];

let folioLoader: Promise<CreateFolio> | null = null;

// Se guarda el import desempaquetado para que el bundler pueda eliminar del
// chunk lo que el visor no usa; un segundo import() del namespace lo impediría.
function loadFolio(): Promise<CreateFolio> {
  if (!folioLoader) {
    folioLoader = import('postext-folio')
      .then((module) => {
        performance.mark('book:folio-loaded');
        return module.createFolio;
      })
      .catch((error) => {
        folioLoader = null;
        throw error;
      });
  }
  return folioLoader;
}

/** Empieza a descargar el visor antes de que el libro esté pintado. */
export function prefetchBookViewer(): void {
  void loadFolio().catch(() => {
    // El error real se mostrará al montar el visor.
  });
}

export async function createBookViewer(
  host: HTMLElement,
  book: BuiltBook,
  callbacks: ViewerCallbacks,
  viewMode: ViewMode = '3d',
): Promise<FolioViewer> {
  const createFolio = await loadFolio();
  const reduced = prefersReducedMotion();
  const hardware = viewMode === '3d' && !reduced && supportsWebgl2();
  const turn = viewerTurn(viewMode, reduced, hardware);
  const flat = turn === 'flat' ? createFlatTurn(host, book) : null;
  let shownSpread = 0;

  const options: FolioOptions = {
    pages: book.pages,
    firstPageRecto: true,
    mode: 'auto',
    animate: turn === '3d',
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
    onChange: (state) => {
      shownSpread = state.spread;
      callbacks.onChange(state);
    },
    onTarget: (state) => {
      flat?.run(shownSpread, state.spread);
      shownSpread = state.spread;
      callbacks.onTarget(state);
    },
    onLayout: () => {
      flat?.cancel();
      callbacks.onLayout();
    },
  };

  const viewer = await createFolio(host, options);
  shownSpread = viewer.state.spread;
  const dispose = viewer.dispose.bind(viewer);
  viewer.dispose = () => {
    flat?.dispose();
    dispose();
  };
  return viewer;
}
