import { useCallback, useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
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
import { buildBook, type BuiltBook } from './book/buildBook';
import { createBookViewer, folioAppearance } from './book/folio';
import { paintClosing, paintDedication } from './book/paintMatter';
import { playPageTurn, setAudioMuted, unlockAudio } from './book/audio';
import { Intro } from './components/Intro';
import { Hud } from './components/Hud';
import { Loader } from './components/Loader';
import { ErrorScreen } from './components/ErrorScreen';
import { PovChoice } from './components/PovChoice';
import { TurnFx } from './components/TurnFx';

gsap.registerPlugin(ScrollTrigger);

const MUTE_KEY = 'merycrisma:muted';
// 30 fps bastan para la dedicatoria y el cierre, y evitan subir la textura
// completa en cada fotograma.
const MATTER_FRAME_MS = 1000 / 30;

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
type TurnFxState = { id: number; forward: boolean };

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
  const turnSequenceRef = useRef(0);

  const [bootstrap] = useState(readBootstrap);
  const [built, setBuilt] = useState<BuiltBook | null>(null);
  const [phase, setPhase] = useState<Phase>(bootstrap.meta ? 'choose' : 'error');
  const [pov, setPov] = useState<PovId | null>(null);
  const [progress, setProgress] = useState(4);
  const [view, setView] = useState<FolioState>({ spread: 0, pages: [] });
  const [turnFx, setTurnFx] = useState<TurnFxState | null>(null);
  const [opened, setOpened] = useState(false);
  const [introGone, setIntroGone] = useState(false);
  const [loaderGone, setLoaderGone] = useState(false);
  const [error, setError] = useState(bootstrap.error);
  const [muted, setMuted] = useState(readMuted);
  const [singlePage, setSinglePage] = useState(false);
  const mutedRef = useRef(muted);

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

    const duration = 2500;
    const start = performance.now();
    let lastPaint = 0;
    const step = (now: number): void => {
      const value = Math.min(1, (now - start) / duration);
      if (value >= 1 || now - lastPaint >= MATTER_FRAME_MS) {
        lastPaint = now;
        paintDedication(book.dedicationCanvas, book.data, value);
        viewer.refreshPage(book.dedicationCanvas);
      }
      dedicationAnimRef.current = value < 1 ? requestAnimationFrame(step) : null;
    };
    paintDedication(book.dedicationCanvas, book.data, 0);
    viewer.refreshPage(book.dedicationCanvas);
    dedicationAnimRef.current = requestAnimationFrame(step);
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

    const duration = 3800;
    const start = performance.now();
    let lastPaint = 0;
    const step = (now: number): void => {
      const value = Math.min(1, (now - start) / duration);
      if (value >= 1 || now - lastPaint >= MATTER_FRAME_MS) {
        lastPaint = now;
        paintClosing(book.closingCanvas, book.data.signature ?? book.data.author, value);
        viewer.refreshPage(book.closingCanvas);
      }
      closingAnimRef.current = value < 1 ? requestAnimationFrame(step) : null;
    };
    paintClosing(book.closingCanvas, book.data.signature ?? book.data.author, 0);
    viewer.refreshPage(book.closingCanvas);
    closingAnimRef.current = requestAnimationFrame(step);
  }, []);

  const markOpened = useCallback((advance: boolean) => {
    if (openedRef.current) return;
    openedRef.current = true;
    setOpened(true);
    if (advance) viewerRef.current?.next();
    if (introTimerRef.current !== null) window.clearTimeout(introTimerRef.current);
    introTimerRef.current = window.setTimeout(() => {
      setIntroGone(true);
      introTimerRef.current = null;
    }, 950);
  }, []);

  const handleTarget = useCallback(
    (next: FolioState) => {
      const previous = lastTargetRef.current;
      setView(next);
      if (previous !== null && previous !== next.spread) {
        playPageTurn();
        // La apertura de la tapa ya tiene su propia animación; el acento
        // empieza con el primer pase de página de verdad.
        if (previous > 0) {
          turnSequenceRef.current += 1;
          setTurnFx({ id: turnSequenceRef.current, forward: next.spread > previous });
        }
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

  const openBook = useCallback(() => {
    void unlockAudio(mutedRef.current);
    markOpened(true);
  }, [markOpened]);

  const choosePov = useCallback((next: PovId) => {
    setPov(next);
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

  // La ficha y las fuentes están listas mientras el lector elige su mirada.
  useEffect(() => {
    if (bootstrap.meta) document.title = bootstrap.meta.title;
    void loadFonts();
  }, [bootstrap.meta]);

  // Carga la historia elegida, sus imágenes y la maqueta.
  useEffect(() => {
    if (!pov || !bootstrap.meta) return;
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
          for (const page of chapter.pages) {
            if (page.type === 'image') imagePaths.push(page.src);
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

  // Crea el libro 3D cuando las páginas ya están pintadas.
  useEffect(() => {
    if (!built || !hostRef.current) return;
    let cancelled = false;
    const host = hostRef.current;
    const frames: number[] = [];

    const run = async (): Promise<void> => {
      try {
        setProgress((current) => Math.max(current, 82));
        const viewer = await createBookViewer(host, built, {
          onChange: handleChange,
          onTarget: handleTarget,
        });
        if (cancelled) {
          viewer.dispose();
          return;
        }
        viewerRef.current = viewer;
        lastTargetRef.current = viewer.state.spread;
        setView(viewer.state);
        setProgress((current) => Math.max(current, 96));

        frames.push(
          requestAnimationFrame(() => {
            frames.push(
              requestAnimationFrame(() => {
                if (cancelled) return;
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
  }, [built, handleChange, handleTarget]);

  // El HUD necesita saber si el libro muestra una página o un pliego para
  // calcular el avance; el visor decide por su propia anchura.
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const update = (): void => setSinglePage(host.clientWidth > 0 && host.clientWidth < 560);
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

  // ScrollTrigger dispara la apertura de la portada al bajar.
  useEffect(() => {
    if (phase !== 'ready' || opened) return;
    const track = trackRef.current;
    if (!track) return;

    const trigger = ScrollTrigger.create({
      trigger: track,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        if (self.progress >= 0.3) openBook();
      },
    });
    return () => trigger.kill();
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
            const single = viewer.element.clientWidth < 560;
            viewer.goToSpread((single ? book.pages.length : book.totalSpreads) - 1);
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

  // En móvil, si la media cae por debajo de 30 FPS, se apagan las sombras.
  useEffect(() => {
    if (!opened || !built?.mobile) return;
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
        const viewer = viewerRef.current;
        if (viewer) {
          viewer.setAppearance(folioAppearance(built, false));
          console.info(`Sombras desactivadas: ${fps.toFixed(1)} FPS en este dispositivo.`);
        }
      }
    };

    frame = requestAnimationFrame(sample);
    return () => cancelAnimationFrame(frame);
  }, [opened, built]);

  useEffect(
    () => () => {
      if (dedicationAnimRef.current !== null) cancelAnimationFrame(dedicationAnimRef.current);
      if (closingAnimRef.current !== null) cancelAnimationFrame(closingAnimRef.current);
      if (introTimerRef.current !== null) window.clearTimeout(introTimerRef.current);
    },
    [],
  );

  return (
    <div className="relative min-h-[100dvh]">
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

      {opened && turnFx && <TurnFx key={turnFx.id} forward={turnFx.forward} />}

      {phase === 'ready' && built && (
        <Hud
          book={built}
          state={view}
          totalSpreads={singlePage ? built.pages.length : built.totalSpreads}
          muted={muted}
          visible={opened}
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
