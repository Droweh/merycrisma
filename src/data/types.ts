/** La ficha común a las dos miradas: portada, autoría, dedicatoria y cierre. */
export interface BookMeta {
  title: string;
  author: string;
  dedication: string;
  backCoverQuote?: string;
  signature?: string;
}

/** El contenido editorial del libro. Las rutas de las imágenes se resuelven
 *  con `assetUrl` para que funcionen también bajo la ruta de GitHub Pages. */
export interface BookData extends BookMeta {
  chapters: ChapterData[];
}

export interface ChapterData {
  title: string;
  /** Parte a la que pertenece el capítulo (p. ej. «Parte II»). */
  part?: string;
  pages: PageData[];
  /** Ilustración que ocupa la página izquierda frente a la apertura. */
  openingImage?: ImagePageData;
}

export type PageData = TextPageData | ImagePageData | QuotePageData;

export interface TextPageData {
  type: 'text';
  content: string;
}

export interface ImagePageData {
  type: 'image';
  src: string;
  caption?: string;
  alt?: string;
}

export interface QuotePageData {
  type: 'quote';
  content: string;
  attribution?: string;
}
