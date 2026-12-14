interface LoaderProps {
  progress: number;
  done: boolean;
}

export function Loader({ progress, done }: LoaderProps) {
  return (
    <div
      className={`fixed inset-0 z-50 grid place-items-center bg-wine-950 px-6 text-center transition-opacity duration-700 ${
        done ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
      role="status"
      aria-live="polite"
      aria-hidden={done}
      aria-label={`Preparando el libro, ${progress}%`}
    >
      <div className="w-full max-w-sm">
        <div className="loader-ornament mx-auto mb-8 grid h-16 w-16 place-items-center rounded-full border border-gold-500/50">
          <svg viewBox="0 0 48 48" className="h-8 w-8 text-gold-300" fill="none" aria-hidden="true">
            <path d="M6 12h13c3 0 5 2 5 5v19c0-3-2-5-5-5H6z" stroke="currentColor" strokeWidth="1.3" />
            <path d="M42 12H29c-3 0-5 2-5 5v19c0-3 2-5 5-5h13z" stroke="currentColor" strokeWidth="1.3" />
            <path d="M24 17v19" stroke="currentColor" strokeWidth="1" opacity=".5" />
          </svg>
        </div>

        <p className="text-[0.68rem] uppercase tracking-[0.34em] text-gold-400/90">Un momento</p>
        <p className="mt-2 font-serif text-3xl text-cream-50">Preparando el libro</p>

        <div className="mx-auto mt-8 h-px w-56 overflow-hidden bg-cream-200/15">
          <div
            className="loader-line h-full bg-gold-300"
            style={{ transform: `scaleX(${Math.max(0, Math.min(100, progress)) / 100})` }}
          />
        </div>
        <p className="mt-4 font-serif text-sm tabular-nums tracking-[0.22em] text-cream-200/75">
          {Math.round(progress)}%
        </p>
      </div>
    </div>
  );
}
