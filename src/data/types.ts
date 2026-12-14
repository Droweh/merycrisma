/** El contenido editorial del libro. Las rutas de las imágenes se resuelven
 *  con `assetUrl` para que funcionen también bajo la ruta de GitHub Pages. */
export interface BookData {
  title: string;
  author: string;
  dedication: string;
  backCoverQuote?: string;
  signature?: string;
  chapters: ChapterData[];
}

export interface ChapterData {
  title: string;
  pages: PageData[];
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
