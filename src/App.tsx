import { useCallback, useEffect, useRef, useState } from 'react';
import type { FolioState, FolioViewer } from 'postext-folio';
import bookJson from './data/book.json';
import type { BookMeta } from './data/types';
import { parseBookMeta } from './data/validate';
import { buildStory, type PovId } from './data/stories';
import {
  isMobileViewport,
  loadFonts,
  prefersReducedMotion,
  preloadImages,
} from './book/assets';
import { buildBook, spreadPart, type BuiltBook } from './book/buildBook';
import { createBookViewer, folioAppearance, prefetchBookViewer, type ViewMode } from './book/folio';
import { paintClosing, paintDedication } from './book/paintMatter';
import { playPageTurn, setAmbientPart, setAudioMuted, unlockAudio } from './book/audio';
import { Intro } from './components/Intro';
import { Hud } from './components/Hud';
import { Loader } from './components/Loader';
import { ErrorScreen } from './components/ErrorScreen';
import { PovChoice } from './components/PovChoice';

const MUTE_KEY = 'merycrisma:muted';
// 30 fps bastan para la dedicatoria y el cierre, y evitan subir la textura
// completa en cada fotograma.
const MATTER_FRAME_MS = 1000 / 30;

function animateMatter(
  canvas: HTMLCanvasElement,
  viewer: FolioViewer,
  duration: number,
  paint: (progress: number) => void,
  frameRef: { current: number | null },
): void {
  const start = performance.now();
  let lastPaint = 0;
  const step = (now: number): void => {
    const value = Math.min(1, (now - start) / duration);
    if (value >= 1 || now - lastPaint >= MATTER_FRAME_MS) {
      lastPaint = now;
      paint(value);
      viewer.refreshPage(canvas);
    }
    frameRef.current = value < 1 ? requestAnimationFrame(step) : null;
  };
  paint(0);
  viewer.refreshPage(canvas);
  frameRef.current = requestAnimationFrame(step);
}

function readMuted(): boolean {
  try {
    return window.localStorage.getItem(MUTE_KEY) === 'true';
  } catch {
    return false;
  }
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

interface Bootstrap {
  meta: BookMeta | null;
  error: string;
}

function readBootstrap(): Bootstrap {
  try {
    return { meta: parseBookMeta(bookJson), error: '' };
  } catch (error) {
    return { meta: null, error: messageOf(error) };
  }
}

type Phase = 'choose' | 'loading' | 'ready' | 'error';

export default function App() {
  const hostRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<FolioViewer | null>(null);
  const builtRef = useRef<BuiltBook | null>(null);
  const openedRef = useRef(false);
  const lastTargetRef = useRef<number | null>(null);
  const dedicationStarted = useRef(false);
  const closingStarted = useRef(false);
  const dedicationAnimRef = useRef<number | null>(null);
  const closingAnimRef = useRef<number | null>(null);
  const introTimerRef = useRef<number | null>(null);
  const shadowsRef = useRef(true);
  const greenRef = useRef(false);

  const [bootstrap] = useState(readBootstrap);
  const [built, setBuilt] = useState<BuiltBook | null>(null);
  const [phase, setPhase] = useState<Phase>(bootstrap.meta ? 'choose' : 'error');
  const [pov, setPov] = useState<PovId | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('3d');
  const [progress, setProgress] = useState(4);
  const [view, setView] = useState<FolioState>({ spread: 0, pages: [] });
  const [opened, setOpened] = useState(false);
  const [introGone, setIntroGone] = useState(false);
  const [loaderGone, setLoaderGone] = useState(false);
  const [error, setError] = useState(bootstrap.error);
  const [muted, setMuted] = useState(readMuted);
  const [singlePage, setSinglePage] = useState(false);
  const mutedRef = useRef(muted);
  const part = built ? spreadPart(built, view.pages) : undefined;

  const startDedication = useCallback(() => {
    const book = builtRef.current;
    const viewer = viewerRef.current;
    if (!book || !viewer || dedicationStarted.current) return;
    dedicationStarted.current = true;

    if (prefersReducedMotion()) {
      paintDedication(book.dedicationCanvas, book.data, 1);
      viewer.refreshPage(book.dedicationCanvas);
      return;
    }

    animateMatter(
      book.dedicationCanvas,
      viewer,
      1100,
      (value) => paintDedication(book.dedicationCanvas, book.data, value),
      dedicationAnimRef,
    );
  }, []);

  const startClosing = useCallback(() => {
    const book = builtRef.current;
    const viewer = viewerRef.current;
    if (!book || !viewer || closingStarted.current) return;
    closingStarted.current = true;

    if (prefersReducedMotion()) {
      paintClosing(book.closingCanvas, book.data.signature ?? book.data.author, 1);
      viewer.refreshPage(book.closingCanvas);
      return;
    }

    animateMatter(
      book.closingCanvas,
      viewer,
      3800,
      (value) => paintClosing(book.closingCanvas, book.data.signature ?? book.data.author, value),
      closingAnimRef,
    );
  }, []);

  const markOpened = useCallback((advance: boolean) => {
    if (openedRef.current) return;
    openedRef.current = true;
    performance.mark('book:opened');
    setOpened(true);
    if (advance) viewerRef.current?.next();
    viewerRef.current?.element.focus({ preventScroll: true });
    if (introTimerRef.current !== null) window.clearTimeout(introTimerRef.current);
    introTimerRef.current = window.setTimeout(() => {
      setIntroGone(true);
      introTimerRef.current = null;
    }, 320);
  }, []);

  const handleTarget = useCallback(
    (next: FolioState) => {
      const previous = lastTargetRef.current;
      setView(next);
      if (previous !== null && previous !== next.spread) {
        playPageTurn();
      }
      lastTargetRef.current = next.spread;

      if (!openedRef.current) markOpened(false);
    },
    [markOpened],
  );

  const handleChange = useCallback(
    (next: FolioState) => {
      setView(next);
      if (!openedRef.current && next.spread > 0) markOpened(false);

      const book = builtRef.current;
      if (!book) return;
      if (next.pages.includes(book.dedicationPageIndex)) startDedication();
      if (next.pages.includes(book.closingPageIndex)) startClosing();
    },
    [markOpened, startDedication, startClosing],
  );

  // El visor cambia de pliego a página suelta al cruzar su umbral de anchura
  // sin avisar por onChange; onLayout sí nos deja refrescar el estado.
  const handleLayout = useCallback(() => {
    const viewer = viewerRef.current;
    if (viewer) setView(viewer.state);
  }, []);

  const openBook = useCallback(() => {
    void unlockAudio(mutedRef.current);
    markOpened(true);
  }, [markOpened]);

  const choosePov = useCallback((next: PovId, nextView: ViewMode) => {
    performance.mark('book:pov-chosen');
    setPov(next);
    setViewMode(nextView);
    setProgress(4);
    setLoaderGone(false);
    setPhase('loading');
  }, []);

  const toggleMute = useCallback(() => {
    const next = !mutedRef.current;
    mutedRef.current = next;
    setMuted(next);
    setAudioMuted(next);
    try {
      window.localStorage.setItem(MUTE_KEY, String(next));
    } catch {
      // Sin almacenamiento (modo privado): el silencio vale para esta visita.
    }
  }, []);

  // La música cambia con la parte visible (vino en el resto del libro).
  useEffect(() => {
    setAmbientPart(part !== undefined);
  }, [part]);

  // El fondo, el escritorio del visor y el marco del libro viran al verde de
  // la Parte II, y vuelven al vino en tapas, dedicatoria y cierre.
  useEffect(() => {
    const green = part !== undefined;
    greenRef.current = green;
    document.body.classList.toggle('is-parte-verde', green);
    const viewer = viewerRef.current;
    if (viewer && built) {
      viewer.setAppearance(folioAppearance(built, shadowsRef.current, green));
    }
    return () => document.body.classList.remove('is-parte-verde');
  }, [part, built]);

  // La ficha y las fuentes están listas mientras el lector elige su mirada.
  useEffect(() => {
    if (bootstrap.meta) document.title = bootstrap.meta.title;
    void loadFonts();
  }, [bootstrap.meta]);

  // Carga la historia elegida, sus imágenes y la maqueta.
  useEffect(() => {
    if (!pov || !bootstrap.meta) return;
    // El visor es el chunk más pesado: se descarga mientras se pintan las páginas.
    prefetchBookViewer();
    const meta = bootstrap.meta;
    let cancelled = false;
    const advance = (value: number): void => {
      setProgress((current) => Math.max(current, Math.min(99, value)));
    };

    const run = async (): Promise<void> => {
      try {
        const data = buildStory(meta, pov);
        document.title = data.title;
        advance(16);
        await loadFonts();
        if (cancelled) return;
        advance(28);

        const imagePaths: string[] = [];
        for (const chapter of data.chapters) {
          if (chapter.openingImage?.src) imagePaths.push(chapter.openingImage.src);
          for (const page of chapter.pages) {
            if (page.type === 'image' && page.src) imagePaths.push(page.src);
          }
        }
        const images = await preloadImages(imagePaths, (ratio) => {
          if (!cancelled) advance(28 + Math.round(ratio * 24));
        });
        if (cancelled) return;
        advance(56);

        const builtBook = buildBook(data, images, isMobileViewport());
        if (cancelled) return;
        builtRef.current = builtBook;
        setBuilt(builtBook);
        performance.mark('book:book-built');
        advance(72);
      } catch (loadError) {
        if (cancelled) return;
        setError(messageOf(loadError));
        setPhase('error');
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [pov, bootstrap.meta]);

  // Crea el visor cuando las páginas ya están pintadas.
  useEffect(() => {
    if (!built || !hostRef.current) return;
    let cancelled = false;
    const host = hostRef.current;
    const frames: number[] = [];

    const run = async (): Promise<void> => {
      try {
        setProgress((current) => Math.max(current, 82));
        const viewer = await createBookViewer(
          host,
          built,
          {
            onChange: handleChange,
            onTarget: handleTarget,
            onLayout: handleLayout,
          },
          viewMode,
        );
        if (cancelled) {
          viewer.dispose();
          return;
        }
        viewerRef.current = viewer;
        lastTargetRef.current = viewer.state.spread;
        setView(viewer.state);
        performance.mark('book:viewer-ready');
        setProgress((current) => Math.max(current, 96));

        frames.push(
          requestAnimationFrame(() => {
            frames.push(
              requestAnimationFrame(() => {
                if (cancelled) return;
                performance.mark('book:ready');
                setProgress(100);
                setPhase('ready');
              }),
            );
          }),
        );
      } catch (renderError) {
        if (cancelled) return;
        setError(messageOf(renderError));
        setPhase('error');
      }
    };

    void run();
    return () => {
      cancelled = true;
      for (const frame of frames) cancelAnimationFrame(frame);
      const viewer = viewerRef.current;
      if (viewer) {
        try {
          viewer.dispose();
        } catch {
          // La librería pudo cerrarse ya durante un desmontaje.
        }
        viewerRef.current = null;
      }
    };
  }, [built, viewMode, handleChange, handleTarget, handleLayout]);

  // El HUD necesita saber si el libro muestra una página o un pliego para
  // calcular el avance; el visor decide por su propia anchura.
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const update = (): void => {
      const style = getComputedStyle(host);
      const contentWidth =
        host.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      setSinglePage(contentWidth > 0 && contentWidth < 560);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(host);
    return () => observer.disconnect();
  }, []);

  // El loader se despide con una transición, no de golpe.
  useEffect(() => {
    if (phase !== 'ready') return;
    const timer = window.setTimeout(() => setLoaderGone(true), 900);
    return () => window.clearTimeout(timer);
  }, [phase]);

  // Bloqueo del scroll mientras se elige la mirada, se carga y se lee.
  useEffect(() => {
    document.body.classList.toggle('is-loading', phase === 'choose' || phase === 'loading');
    return () => document.body.classList.remove('is-loading');
  }, [phase]);

  useEffect(() => {
    document.body.classList.toggle('is-reading', opened);
    return () => document.body.classList.remove('is-reading');
  }, [opened]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    if (phase !== 'ready') host.setAttribute('inert', '');
    else host.removeAttribute('inert');
  }, [phase]);

  // Desbloquea el audio en el primer gesto real del lector.
  useEffect(() => {
    function remove(): void {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      window.removeEventListener('touchstart', unlock);
      window.removeEventListener('wheel', unlock);
    }
    function unlock(): void {
      remove();
      void unlockAudio(mutedRef.current);
    }
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock);
    window.addEventListener('touchstart', unlock, { passive: true });
    window.addEventListener('wheel', unlock, { passive: true });
    return remove;
  }, []);

  // Al bajar por la portada se abre el libro.
  useEffect(() => {
    if (phase !== 'ready' || opened) return;
    const track = trackRef.current;
    if (!track) return;

    const onScroll = (): void => {
      const start = track.offsetTop;
      const span = Math.max(1, track.offsetHeight - window.innerHeight);
      if ((window.scrollY - start) / span >= 0.3) openBook();
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [phase, opened, openBook]);

  // Atajos de teclado cuando el foco no está dentro del propio libro.
  useEffect(() => {
    if (phase !== 'ready') return;
    const onKey = (event: KeyboardEvent): void => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;

      if (event.key.toLowerCase() === 'm') {
        if (!event.repeat) {
          event.preventDefault();
          toggleMute();
        }
        return;
      }

      const viewer = viewerRef.current;
      if (!viewer) return;

      if (!openedRef.current) {
        if (event.key === 'Enter' || event.key === ' ') {
          if (target?.closest('button, a, [role="button"]')) return;
          event.preventDefault();
          openBook();
        }
        return;
      }

      if (target && viewer.element.contains(target)) return;

      switch (event.key) {
        case 'ArrowRight':
        case 'PageDown':
          event.preventDefault();
          viewer.next();
          break;
        case 'ArrowLeft':
        case 'PageUp':
          event.preventDefault();
          viewer.prev();
          break;
        case 'Home':
          event.preventDefault();
          viewer.goToSpread(0);
          break;
        case 'End': {
          const book = builtRef.current;
          if (book) {
            event.preventDefault();
            viewer.goToPage(book.pages.length - 1);
          }
          break;
        }
        default:
          break;
      }
    };

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, toggleMute, openBook]);

  // En móvil 3D, si la media cae por debajo de 30 FPS, se apagan las sombras.
  useEffect(() => {
    if (!opened || !built?.mobile || viewMode !== '3d') return;
    let frame = 0;
    let frames = 0;
    let start = performance.now();

    const sample = (now: number): void => {
      if (document.visibilityState === 'visible') {
        frames += 1;
      } else {
        frames = 0;
        start = now;
      }
      const elapsed = now - start;
      if (elapsed < 2200) {
        frame = requestAnimationFrame(sample);
        return;
      }
      const fps = frames / (elapsed / 1000);
      if (frames > 12 && fps < 30) {
        shadowsRef.current = false;
        const viewer = viewerRef.current;
        if (viewer) {
          viewer.setAppearance(folioAppearance(built, false, greenRef.current));
          console.info(`Sombras desactivadas: ${fps.toFixed(1)} FPS en este dispositivo.`);
        }
      }
    };

    frame = requestAnimationFrame(sample);
    return () => cancelAnimationFrame(frame);
  }, [opened, built, viewMode]);

  useEffect(
    () => () => {
      if (dedicationAnimRef.current !== null) cancelAnimationFrame(dedicationAnimRef.current);
      if (closingAnimRef.current !== null) cancelAnimationFrame(closingAnimRef.current);
      if (introTimerRef.current !== null) window.clearTimeout(introTimerRef.current);
    },
    [],
  );

  return (
    <div className="relative min-h-viewport">
      <div
        className="book-stage"
        aria-busy={phase === 'choose' || phase === 'loading'}
      >
        <div ref={hostRef} className="book-host" />
      </div>

      {phase === 'choose' && bootstrap.meta && (
        <PovChoice
          title={bootstrap.meta.title}
          author={bootstrap.meta.author}
          onChoose={choosePov}
        />
      )}

      {phase === 'ready' && built && (
        <Hud
          book={built}
          state={view}
          totalSpreads={singlePage ? built.pages.length : built.totalSpreads}
          muted={muted}
          visible={opened}
          part={part}
          onPrev={() => viewerRef.current?.prev()}
          onNext={() => viewerRef.current?.next()}
          onToggleMute={toggleMute}
        />
      )}

      {phase === 'ready' && built && !introGone && (
        <Intro
          title={built.data.title}
          author={built.data.author}
          opening={opened}
          onOpen={openBook}
        />
      )}

      {phase === 'ready' && !opened && (
        <div ref={trackRef} className="scroll-track" aria-hidden="true" />
      )}

      {(phase === 'loading' || phase === 'ready') && !loaderGone && (
        <Loader progress={phase === 'ready' ? 100 : progress} done={phase === 'ready'} />
      )}

      {phase === 'error' && <ErrorScreen message={error} />}
    </div>
  );
}
