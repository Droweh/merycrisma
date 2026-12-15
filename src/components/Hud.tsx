import type { FolioState } from 'postext-folio';
import type { BuiltBook } from '../book/buildBook';
import { spreadLabel } from '../book/buildBook';

interface HudProps {
  book: BuiltBook;
  state: FolioState;
  totalSpreads: number;
  muted: boolean;
  visible: boolean;
  onPrev: () => void;
  onNext: () => void;
  onToggleMute: () => void;
}

function SoundIcon({ muted }: { muted: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
      <path
        d="M4 9.5h3L12 6v12l-5-3.5H4z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      {muted ? (
        <path d="M16 9.5l4 5M20 9.5l-4 5" stroke="currentColor" strokeWidth="1.4" />
      ) : (
        <>
          <path d="M15.5 9.2a4 4 0 010 5.6" stroke="currentColor" strokeWidth="1.4" />
          <path d="M18 7a7 7 0 010 10" stroke="currentColor" strokeWidth="1.2" opacity=".65" />
        </>
      )}
    </svg>
  );
}

function Chevron({ back }: { back: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
      <path
        d={back ? 'M14.5 5.5L8 12l6.5 6.5' : 'M9.5 5.5L16 12l-6.5 6.5'}
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Hud({
  book,
  state,
  totalSpreads,
  muted,
  visible,
  onPrev,
  onNext,
  onToggleMute,
}: HudProps) {
  const total = Math.max(1, totalSpreads);
  const percent = total > 1 ? Math.round((state.spread / (total - 1)) * 100) : 0;
  const atStart = state.spread <= 0;
  const atEnd = state.spread >= total - 1;
  const label = spreadLabel(book, state.pages);

  return (
    <>
      <header className="hud-top">
        <div className="mx-auto flex w-full max-w-[1680px] items-start justify-between gap-4 px-4 py-4 sm:px-6 sm:py-5">
          <div
            className={`min-w-0 transition-opacity duration-500 motion-reduce:transition-none ${
              visible ? 'hud-fade opacity-100' : 'pointer-events-none opacity-0'
            }`}
            aria-hidden={!visible}
          >
            <p className="truncate font-serif text-base text-cream-50 sm:text-lg">
              {book.data.title}
            </p>
            <p
              key={label}
              className="hud-label mt-1 truncate text-[0.6rem] uppercase tracking-[0.24em] text-gold-300/85 sm:text-[0.66rem]"
            >
              {label}
            </p>
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
            title={`${muted ? 'Activar sonido' : 'Silenciar sonido'} (tecla M)`}
            className="pointer-events-auto pressable inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full border border-gold-400/35 bg-wine-900/45 px-3 text-gold-200 hover:border-gold-300/70 hover:bg-wine-800/60"
          >
            <SoundIcon muted={muted} />
            <span className="hidden text-[0.62rem] uppercase tracking-[0.2em] sm:inline">
              {muted ? 'Activar' : 'Silenciar'}
            </span>
            <kbd className="hidden rounded border border-gold-400/25 px-1.5 py-0.5 text-[0.58rem] text-cream-200/60 lg:inline">
              M
            </kbd>
          </button>
        </div>
      </header>

      {visible && (
        <footer className="hud-bottom hud-fade">
          <div className="mx-auto flex w-full max-w-[1680px] items-end justify-between gap-4 px-4 py-4 sm:px-6 sm:py-5">
            <div className="pointer-events-auto flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={onPrev}
                disabled={atStart}
                aria-label="Página anterior"
                className="pressable inline-flex min-h-[48px] min-w-[48px] items-center justify-center gap-2 rounded-full border border-gold-400/40 bg-wine-900/45 px-4 text-gold-200 hover:border-gold-300/70 hover:bg-wine-800/60 disabled:cursor-default disabled:opacity-30"
              >
                <Chevron back />
                <span className="hidden text-[0.62rem] uppercase tracking-[0.2em] sm:inline">
                  Anterior
                </span>
              </button>
              <button
                type="button"
                onClick={onNext}
                disabled={atEnd}
                aria-label="Página siguiente"
                className="pressable inline-flex min-h-[48px] min-w-[48px] items-center justify-center gap-2 rounded-full border border-gold-400/40 bg-wine-900/45 px-4 text-gold-200 hover:border-gold-300/70 hover:bg-wine-800/60 disabled:cursor-default disabled:opacity-30"
              >
                <span className="hidden text-[0.62rem] uppercase tracking-[0.2em] sm:inline">
                  Siguiente
                </span>
                <Chevron back={false} />
              </button>
            </div>

            <div className="shrink-0 text-right" aria-hidden="true">
              <p className="text-[0.58rem] uppercase tracking-[0.24em] text-cream-200/55">Avance</p>
              <div className="mt-1.5 flex items-center justify-end gap-3">
                <div className="h-px w-20 bg-cream-200/20 sm:w-32">
                  <div
                    className="h-full bg-gold-300 transition-[width] duration-500 motion-reduce:transition-none"
                    style={{ width: `${percent}%` }}
                  />
                </div>
                <span className="w-10 font-serif text-lg tabular-nums text-gold-200">{percent}%</span>
              </div>
              <p className="mt-1 text-[0.58rem] uppercase tracking-[0.2em] text-cream-200/50">
                {state.spread + 1} / {total}
              </p>
            </div>
          </div>
        </footer>
      )}
    </>
  );
}
