import { useEffect, useRef } from 'react';
import { POV_OPTIONS, type PovId } from '../data/stories';

interface PovChoiceProps {
  title: string;
  author: string;
  onChoose: (pov: PovId) => void;
}

export function PovChoice({ title, author, onChoose }: PovChoiceProps) {
  const firstOption = useRef<HTMLButtonElement>(null);
  const multiple = POV_OPTIONS.length > 1;

  useEffect(() => {
    firstOption.current?.focus();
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

      <div className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-5xl flex-col justify-center px-5 py-12 sm:px-8">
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
              onClick={() => onChoose(option.id)}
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

        {multiple && (
          <p className="mt-8 text-center text-[0.62rem] uppercase tracking-[0.24em] text-cream-200/45">
            La elección se hace al empezar. Para cambiar de mirada, recarga la página.
          </p>
        )}
      </div>
    </section>
  );
}
