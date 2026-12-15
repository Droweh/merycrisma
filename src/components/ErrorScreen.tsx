interface ErrorScreenProps {
  message: string;
}

export function ErrorScreen({ message }: ErrorScreenProps) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-wine-950 px-6 py-12">
      <div className="w-full max-w-xl text-center">
        <p className="text-[0.68rem] uppercase tracking-[0.34em] text-gold-400/85">
          Algo se quedó entre las páginas
        </p>
        <h1 className="mt-4 font-serif text-4xl text-cream-50">No he podido abrir el libro</h1>
        <p
          role="alert"
          className="mt-6 rounded-sm border border-gold-500/25 bg-wine-900/60 px-5 py-4 text-left font-serif text-base leading-relaxed text-cream-100/90"
        >
          {message}
        </p>
        <p className="mt-5 font-serif text-sm leading-relaxed text-cream-200/70">
          Revisa <code className="text-gold-300">src/data/book.json</code> y los archivos de
          <code className="text-gold-300"> src/data/historias</code>: los capítulos no pueden quedar
          vacíos, cada imagen necesita su ruta y cada capítulo empieza con
          <code className="text-gold-300"> # Título</code>. Si el texto no cabe, la app lo indica con
          la página exacta.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="pressable mt-8 min-h-[48px] rounded-full border border-gold-400/70 px-8 text-sm uppercase tracking-[0.2em] text-gold-200 hover:bg-gold-400/10"
        >
          Volver a intentarlo
        </button>
      </div>
    </div>
  );
}
