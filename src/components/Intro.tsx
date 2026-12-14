interface IntroProps {
  title: string;
  author: string;
  opening: boolean;
  onOpen: () => void;
}

export function Intro({ title, author, opening, onOpen }: IntroProps) {
  return (
    <div className={`intro-space ${opening ? 'is-open' : ''}`} aria-hidden={opening}>
      <div className="intro-copy">
        <p className="text-[0.66rem] uppercase tracking-[0.36em] text-gold-300/90">
          Una historia para ti
        </p>
        <h1 className="mt-4 break-words font-serif text-[clamp(2.9rem,6.2vw,5.6rem)] font-medium leading-[0.98] text-cream-50">
          {title}
        </h1>
        <p className="mt-4 text-xs uppercase tracking-[0.3em] text-gold-300/85">{author}</p>

        <div className="mt-8 hidden items-center gap-3 text-gold-400/70 lg:flex" aria-hidden="true">
          <span className="h-px w-14 bg-current" />
          <span className="h-1.5 w-1.5 rotate-45 border border-current" />
          <span className="h-px w-14 bg-current" />
        </div>

        <p className="mt-7 hidden max-w-sm font-serif text-lg leading-relaxed text-cream-100/80 lg:block">
          Hay historias que merecen abrirse despacio, como una carta guardada entre las páginas.
        </p>

        <button
          type="button"
          onClick={onOpen}
          disabled={opening}
          tabIndex={opening ? -1 : 0}
          className="intro-action pressable mt-8 inline-flex min-h-[50px] items-center gap-3 rounded-full border border-gold-400/80 bg-wine-900/70 px-7 text-sm uppercase tracking-[0.22em] text-gold-200 hover:bg-gold-400/10"
        >
          Comenzar a leer
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
            <path d="M5 12h13M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.4" />
          </svg>
        </button>

        <div className="intro-hint mt-7 flex items-center gap-3 text-[0.66rem] uppercase tracking-[0.26em] text-cream-200/55">
          <span className="scroll-thread" aria-hidden="true" />
          Desliza para abrir el libro
        </div>
      </div>
    </div>
  );
}
