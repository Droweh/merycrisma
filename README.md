# Nuestro libro

Un libro interactivo en 3D para regalar una historia. Se abre como un libro de tapa dura, se puede hojear arrastrando las páginas y guarda la dedicatoria, los capítulos, las fotos y el cierre en un único archivo de texto.

Hecho con React 18, Vite, TypeScript, Three.js y la librería [postext-folio](https://www.npmjs.com/package/postext-folio). Todo se ejecuta en el navegador: no hay servidor, cuentas ni claves de API.

**Demo pública:** <https://droweh.github.io/merycrisma/>

![Portada del libro](docs/portada.png)

| Dedicatoria | Capítulo con foto | Móvil |
| --- | --- | --- |
| ![Dedicatoria](docs/dedicatoria.png) | ![Capítulo con foto](docs/imagen.png) | ![Vista móvil](docs/movil.png) |

## Cómo se lee

- Pulsa **Comenzar a leer** o baja con el scroll para abrir la tapa.
- Arrastra una página por la esquina para pasarla, o desliza con el dedo en el móvil.
- También puedes usar los botones del HUD, las flechas del teclado, `PageUp`/`PageDown`, `Home` y `End`.
- `M` silencia o activa el sonido. El estado se recuerda entre visitas.
- La música ambiental empieza tras el primer gesto (los navegadores no permiten audio automático).

## Personalizarlo

### 1. El texto: `src/data/book.json`

Todo el contenido editable está ahí. No hace falta tocar componentes de React.

```json
{
  "title": "Nuestro libro",
  "author": "Tu nombre",
  "dedication": "[Escribe aquí la dedicatoria].\n\nQue estas páginas guarden los días que todavía nos quedan por vivir.",
  "backCoverQuote": "Hay historias que duran toda la vida.",
  "signature": "Con todo mi cariño,\nTu nombre",
  "chapters": [
    {
      "title": "El comienzo",
      "pages": [
        { "type": "text", "content": "Érase una vez..." },
        {
          "type": "quote",
          "content": "Una frase que signifique algo para los dos",
          "attribution": "Para ti"
        }
      ]
    },
    {
      "title": "Nuestro invierno",
      "pages": [
        {
          "type": "image",
          "src": "/images/nuestra-foto.jpg",
          "caption": "El día que empezó todo",
          "alt": "Descripción de la foto para quien no puede verla"
        }
      ]
    }
  ]
}
```

Los campos `title`, `author`, `dedication`, `backCoverQuote` y `signature` alimentan la portada, el lomo, la dedicatoria, el cierre y la contraportada. El ejemplo usa textos entre corchetes (`[...]`) y `Tu nombre` a propósito: sustitúyelos todos por los vuestros antes de regalarlo.

Cada capítulo admite tantas páginas como quieras, en cualquier orden:

- `text`: párrafos separados por `\n\n`. La primera página de cada capítulo lleva capitular.
- `quote`: frase centrada y atribución opcional.
- `image`: `src` obligatorio, `alt` recomendable (accesibilidad) y `caption` opcional.

La app valida el JSON al cargar y muestra un error claro si falta algo o si un texto no cabe en una página.

### 2. Las fotos: `public/images/`

Copia tus imágenes a `public/images/` y referencia la ruta empezando por `/images/`, por ejemplo:

```json
{ "type": "image", "src": "/images/verano.jpg", "alt": "Nosotros en la playa" }
```

Formatos normales (`jpg`, `png`, `webp`, `svg`). Si una imagen no existe o falla, la página muestra un marco con «Imagen no disponible» y sigue funcionando. La foto de ejemplo es una ilustración SVG original.

### 3. La música: `public/audio/`

Sustituye estos dos archivos manteniendo el nombre:

- `ambient.mp3`: música de fondo en bucle.
- `page-turn.mp3`: sonido corto al pasar página.

La app incluye una ambientación y un roce de papel originales, generados con `npm run generate:audio`; puedes reemplazarlos por una canción que signifique algo para vosotros. Los volúmenes están en `src/book/audio.ts` (ambiente a `0.2`, página a `0.4`).

### 4. Los colores y la tapa

- La paleta, el HUD y las animaciones están en `src/index.css` y `tailwind.config.js`.
- La tapa, el lomo, las guardas y la dedicatoria se pintan en `src/book/paintMatter.ts`.
- El aspecto del libro 3D (cuero, papel, luz, inclinación) está en `src/book/folio.ts`.

No hay texturas externas obligatorias: la tapa y el papel se dibujan en canvas al cargar.

## Desarrollo

Necesitas Node.js 20.19+ o 22.12+ (lo pide Vite 8).

```bash
npm install
npm run dev
```

Otros comandos:

```bash
npm run typecheck   # TypeScript estricto
npm run test        # pruebas de validación, maquetación y tipografía
npm run build       # build de producción en dist/
npm run preview     # sirve dist/ en local
```

El libro está pensado para publicarse en la raíz del repositorio. `vite.config.ts` usa `base: '/merycrisma/'`; si cambias el nombre del repositorio, cambia también esa línea.

## Publicar en GitHub Pages

El repositorio ya incluye `.github/workflows/deploy.yml`. Para publicarlo:

1. Crea un repositorio público llamado `merycrisma` en tu cuenta.
2. Sube el proyecto a la rama `main`.
3. En **Settings → Pages**, elige **GitHub Actions** como origen.
4. El workflow compila y publica en cada push a `main`.

La URL quedará como `https://TU-USUARIO.github.io/merycrisma/`.

Si prefieres publicar en otro sitio, `npm run build` genera una carpeta `dist/` estática que puedes subir a Netlify, Vercel o cualquier hosting. Recuerda ajustar `base` si no se sirve desde la raíz.

## Cómo está hecho

- `src/App.tsx`: carga, apertura por scroll, HUD, teclado, audio, dedicatoria y cierre.
- `src/book/plan.ts`: orden de las páginas (guardas, capítulos, cierre, contraportada y páginas pares).
- `src/book/buildBook.ts`: convierte `book.json` en canvases de 1024×1448 (512×724 en móvil).
- `src/book/paintPage.ts`: tipografía, justificación, capitulares, fotos, citas y números de página.
- `src/book/paintMatter.ts`: tapa, lomo, guardas, dedicatoria con máquina de escribir y partículas del final.
- `src/book/folio.ts`: monta el visor 3D con postext-folio.
- `src/book/audio.ts`: Howler.js con carga diferida y silencio persistente.

El libro se pinta una vez y se reutiliza como textura; no se repinta en cada fotograma. En móvil se muestra una página a la vez y, si la media baja de 30 FPS, se desactivan las sombras complejas. Con `prefers-reduced-motion` se muestran las páginas en HTML y las animaciones se saltan a su estado final.

## Límites conocidos

- No hay backend ni analítica: es una página estática.
- El libro se compone entero al abrir. Para libros de muchas decenas de páginas habría que paginar por demanda.
- La tapa se abre al pasar un umbral del scroll o al pulsar «Comenzar»; no es una animación arrastrada fotograma a fotograma.
- La música necesita un primer gesto del lector.
- Las fotos y la música se cargan desde `public/`; si cambias de nombre un archivo, actualiza la ruta.

## Créditos

- Tipografía [Cormorant Garamond](https://fonts.google.com/specimen/Cormorant+Garamond), licencia SIL OFL (`public/fonts/OFL.txt`).
- Ambiente y roce de papel originales, generados con `scripts/generate-audio.mjs`.
- Ilustración de ejemplo original (`public/images/foto-ejemplo.svg`).

Hecho con calma y cariño. Ojalá os dure.
