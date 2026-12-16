import { useEffect, useRef, useState } from 'react';
import { POV_OPTIONS, type PovId } from '../data/stories';
import { supportsWebgl2 } from '../book/assets';
import type { ViewMode } from '../book/folio';

interface PovChoiceProps {
  title: string;
  author: string;
  onChoose: (pov: PovId, view: ViewMode) => void;
}

export function PovChoice({ title, author, onChoose }: PovChoiceProps) {
  const firstOption = useRef<HTMLButtonElement>(null);
  const multiple = POV_OPTIONS.length > 1;
  const canUse3d = supportsWebgl2();
  const [view, setView] = useState<ViewMode>(() => (supportsWebgl2() ? '3d' : '2d'));

  useEffect(() => {
    firstOption.current?.focus({ preventScroll: true });
  }, []);

  return (
    <section
      className="pov-space"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pov-title"
      aria-describedby="pov-copy"
    >
      <div className="pov-space-glow" aria-hidden="true" />

      <div className="pov-content relative z-10 mx-auto flex min-h-viewport w-full max-w-5xl flex-col justify-center">
        <div className="text-center">
          <p className="text-[0.64rem] uppercase tracking-[0.42em] text-gold-400/90">
            {multiple ? 'Una historia, dos miradas' : 'Una historia para ti'}
          </p>
          <h1
            id="pov-title"
            className="mt-4 break-words font-serif text-[clamp(2.7rem,6.4vw,5.2rem)] font-medium leading-[0.98] text-cream-50"
          >
            {title}
          </h1>
          <p className="mt-4 text-xs uppercase tracking-[0.3em] text-gold-300/85">{author}</p>
        </div>

        <div className="mx-auto mt-10 max-w-xl text-center">
          <p id="pov-copy" className="font-serif text-xl leading-relaxed text-cream-100/85 sm:text-2xl">
            Antes de abrir el libro, elige desde qué mirada quieres leer esta historia.
          </p>
          {multiple && (
            <p className="mt-3 font-serif text-base leading-relaxed text-cream-200/60">
              La portada y la dedicatoria son las mismas. Cambia la voz que la cuenta.
            </p>
          )}
        </div>

        <div className="mt-8 flex flex-col items-center gap-2">
          <p id="view-label" className="text-[0.62rem] uppercase tracking-[0.3em] text-gold-300/80">
            Vista del libro
          </p>
          <div
            className="inline-grid grid-cols-2 gap-1 rounded-sm border border-gold-400/30 bg-wine-950/60 p-1"
            role="group"
            aria-labelledby="view-label"
          >
            <button
              type="button"
              data-view="3d"
              aria-pressed={view === '3d'}
              disabled={!canUse3d}
              onClick={() => setView('3d')}
              className={`min-h-[44px] rounded-sm px-5 py-2.5 text-[0.64rem] uppercase tracking-[0.22em] transition-colors ${
                view === '3d'
                  ? 'bg-gold-400/20 text-cream-50'
                  : 'text-cream-200/60 hover:text-cream-100 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:text-cream-200/60'
              }`}
            >
              3D
            </button>
            <button
              type="button"
              data-view="2d"
              aria-pressed={view === '2d'}
              onClick={() => setView('2d')}
              className={`min-h-[44px] rounded-sm px-5 py-2.5 text-[0.64rem] uppercase tracking-[0.22em] transition-colors ${
                view === '2d'
                  ? 'bg-gold-400/20 text-cream-50'
                  : 'text-cream-200/60 hover:text-cream-100'
              }`}
            >
              2D
            </button>
          </div>
          {!canUse3d && (
            <p className="text-center font-serif text-sm leading-snug text-cream-200/60">
              Este dispositivo no tiene WebGL2 disponible; se usará la vista 2D.
            </p>
          )}
        </div>

        <div
          className={`mt-9 grid gap-3 ${multiple ? 'sm:grid-cols-2' : 'mx-auto w-full max-w-sm'}`}
          role="group"
          aria-label="Elige el punto de vista"
        >
          {POV_OPTIONS.map((option, index) => (
            <button
              key={option.id}
              ref={index === 0 ? firstOption : undefined}
              type="button"
              data-pov={option.id}
              onClick={() => onChoose(option.id, view)}
              className="pov-option pressable group min-h-[150px] rounded-sm border border-gold-400/35 bg-wine-900/55 px-6 py-6 text-left hover:border-gold-300/75 hover:bg-wine-800/70"
            >
              <span className="font-serif text-2xl text-cream-50 sm:text-3xl">
                {option.label}
              </span>
              <span className="mt-2 block text-[0.64rem] uppercase tracking-[0.26em] text-gold-300/80">
                {option.hint}
              </span>
              <span className="mt-7 inline-flex items-center gap-3 text-[0.64rem] uppercase tracking-[0.26em] text-cream-200/55 transition-colors group-hover:text-gold-200">
                Elegir esta mirada
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
                  <path d="M5 12h13M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.4" />
                </svg>
              </span>
            </button>
          ))}
        </div>

        <p className="mt-8 text-center text-[0.62rem] uppercase tracking-[0.24em] text-cream-200/45">
          {multiple
            ? 'La mirada y la vista se eligen al empezar. Para cambiarlas, recarga la página.'
            : 'La vista se elige al empezar. Para cambiarla, recarga la página.'}
        </p>
      </div>
    </section>
  );
}
