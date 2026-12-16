/** Prefija las rutas absolutas del libro con la base de Vite. Así
 *  `/images/foto.webp` funciona en local y en GitHub Pages. */
export function assetUrl(path: string): string {
  if (/^(?:https?:|data:|blob:)/i.test(path)) return path;
  const base = import.meta.env.BASE_URL;
  if (path.startsWith(base)) return path;
  return `${base}${path.replace(/^\/+/, '')}`;
}

const FONT_TEXT = 'Lo que de verdad importa se escribe despacio.';
let fontsPromise: Promise<boolean> | null = null;

/** Registra las fuentes del libro sin depender de una URL fija en CSS. La
 *  promesa se reutiliza para que la pantalla de elección y el libro no
 *  registren las mismas caras dos veces. */
export function loadFonts(): Promise<boolean> {
  if (!fontsPromise) fontsPromise = loadFontFaces();
  return fontsPromise;
}

async function loadFontFaces(): Promise<boolean> {
  if (typeof window === 'undefined' || !('FontFace' in window)) return false;
  const variable = assetUrl('/fonts/CormorantGaramond-Variable.woff2');
  const italic = assetUrl('/fonts/CormorantGaramond-Italic.woff2');
  const faces = [
    new FontFace('Cormorant Garamond', 'url("' + variable + '") format("woff2")', {
      weight: '300 700',
      style: 'normal',
      display: 'swap',
    }),
    new FontFace('Cormorant Garamond', 'url("' + italic + '") format("woff2")', {
      weight: '400 600',
      style: 'italic',
      display: 'swap',
    }),
  ];

  const results = await Promise.allSettled(
    faces.map(async (face) => {
      const loaded = await face.load();
      document.fonts.add(loaded);
      return loaded;
    }),
  );

  if (results.some((result) => result.status === 'rejected')) {
    console.warn('No se pudo cargar alguna variante de la fuente; se usará Georgia.');
  }
  await document.fonts.load('32px "Cormorant Garamond"', FONT_TEXT).catch(() => []);
  return results.some((result) => result.status === 'fulfilled');
}

const imageCache = new Map<string, HTMLImageElement | null>();

/** Carga una imagen y devuelve null si falta. Nunca rompe la escena. */
export function loadImage(src: string): Promise<HTMLImageElement | null> {
  if (!src.trim()) return Promise.resolve(null);
  if (imageCache.has(src)) return Promise.resolve(imageCache.get(src) ?? null);
  const url = assetUrl(src);
  return new Promise((resolve) => {
    const image = new Image();
    if (/^https?:/i.test(url)) image.crossOrigin = 'anonymous';
    image.decoding = 'async';
    image.onload = () => {
      imageCache.set(src, image);
      resolve(image);
    };
    image.onerror = () => {
      console.warn(`No se encontró la imagen "${src}". Se usará un marcador.`);
      imageCache.set(src, null);
      resolve(null);
    };
    image.src = url;
  });
}

/** Precarga todas las imágenes de las páginas, sin bloquear el render si una
 *  falla. El progreso se reparte entre las rutas únicas. */
export async function preloadImages(
  paths: string[],
  onProgress?: (ratio: number) => void,
): Promise<Map<string, HTMLImageElement | null>> {
  const unique = [...new Set(paths)];
  if (unique.length === 0) {
    onProgress?.(1);
    return new Map();
  }

  let finished = 0;
  const result = new Map<string, HTMLImageElement | null>();
  await Promise.all(
    unique.map(async (path) => {
      const image = await loadImage(path);
      result.set(path, image);
      finished += 1;
      onProgress?.(finished / unique.length);
    }),
  );
  return result;
}

export function isMobileViewport(): boolean {
  return window.matchMedia('(max-width: 1023px), (pointer: coarse)').matches;
}

export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

let webgl2: boolean | null = null;

/** WebGL2 con aceleración real. Si solo hay software, el giro 3D da tirones
 *  y conviene el volteo plano. */
export function supportsWebgl2(): boolean {
  if (webgl2 !== null) return webgl2;
  try {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: true });
    webgl2 = context !== null;
    context?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    webgl2 = false;
  }
  return webgl2;
}
