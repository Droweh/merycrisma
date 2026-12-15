# Nuestro libro

Un libro interactivo en 3D para regalar una historia. Se abre como un libro de tapa dura, se puede hojear arrastrando las páginas y guarda la dedicatoria, los capítulos, las fotos y el cierre en texto editable.

Hecho con React 18, Vite, TypeScript, Three.js y la librería [postext-folio](https://www.npmjs.com/package/postext-folio). Todo se ejecuta en el navegador: no hay servidor, cuentas ni claves de API.

**Demo pública:** <https://droweh.github.io/merycrisma/>

![Portada del libro](docs/portada.png)

| Elección de mirada | Dedicatoria | Capítulo con foto |
| --- | --- | --- |
| ![Elección de POV](docs/pov.png) | ![Dedicatoria](docs/dedicatoria.png) | ![Capítulo con foto](docs/imagen.png) |

| Cierre | Móvil |
| --- | --- |
| ![Cierre](docs/final.png) | ![Vista móvil](docs/movil.png) |

## Cómo se lee

- Antes de abrir el libro, elige la mirada (**POV hombre**). El **POV mujer** está oculto mientras `mujer.md` sea una plantilla; cuando escribas su historia, vuelve a añadirlo a `POV_OPTIONS` en `src/data/stories.ts`.
- Pulsa **Comenzar a leer** o baja con el scroll para abrir la tapa.
- Arrastra una página por la esquina para pasarla, o desliza con el dedo en el móvil. Cada pase gira la hoja en 3D, con su sombra y su sonido.
- También puedes usar los botones del HUD, las flechas del teclado, `PageUp`/`PageDown`, `Home` y `End`.
- `M` silencia o activa el sonido. El estado se recuerda entre visitas.
- La música ambiental empieza tras el primer gesto (los navegadores no permiten audio automático).

## Personalizarlo

### 1. La ficha común: `src/data/book.json`

Ahí van los datos que comparten las dos miradas: portada, autoría, dedicatoria, frase de contraportada y firma. No hace falta tocar componentes de React.

```json
{
  "title": "Nuestro libro",
  "author": "Tu nombre",
  "dedication": "[Escribe aquí la dedicatoria].\n\nQue estas páginas guarden los días que todavía nos quedan por vivir.",
  "backCoverQuote": "Hay historias que duran toda la vida.",
  "signature": "Con todo mi cariño,\nTu nombre"
}
```

El ejemplo usa textos entre corchetes (`[...]`) y `Tu nombre` a propósito: sustitúyelos por los vuestros antes de regalarlo.

### 2. Las historias: `src/data/historias/`

Hay un archivo por mirada:

- `src/data/historias/hombre.md`
- `src/data/historias/mujer.md` (plantilla; su POV está oculto hasta que la escribas)

Son las plantillas que tienes que rellenar. Cada archivo empieza con un capítulo y puede tener tantos capítulos y páginas como quieras:

```md
# El comienzo

[Escribe aquí el primer capítulo desde el punto de vista de él].

Este es un párrafo. Una línea en blanco separa párrafos.

---

[Esta es otra página del mismo capítulo].

# Nuestro invierno

![Descripción de la foto](/images/nuestra-foto.jpg "El día que empezó todo")

---

> Una frase que signifique algo para los dos
> — Para ti
```

Reglas:

- Una línea que empieza por `#` o `##` abre un capítulo. El número de capítulo lo pone la app; escribe solo el título (`# El comienzo`, no `# Capítulo I`).
- Una línea con `---` separa páginas dentro del capítulo.
- Una línea en blanco separa párrafos.
- Una página que solo tenga líneas con `>` será una cita. La última línea `> — Firma` es la atribución.
- Una página que solo tenga una imagen será una página de imagen: `![texto alternativo](/images/foto.jpg "pie de foto")`. El pie es opcional.
- Las imágenes y las citas deben ocupar solas su página.
- Puedes dejar comentarios con `<!-- ... -->`; no se imprimen.
- El Markdown es un subconjunto controlado: no se renderizan negritas, cursivas, enlaces ni listas. Los asteriscos de énfasis se limpian para que no aparezcan en la página.

La app valida los dos archivos al cargar y muestra un error claro si falta un capítulo, si una página queda vacía o si un texto no cabe.

Para el formato exacto, los ejemplos y cuánto texto cabe en cada página, consulta [GUIA-DE-TEXTO.md](GUIA-DE-TEXTO.md).

### 3. Las fotos: `public/images/`

Copia tus imágenes a `public/images/` y referencia la ruta empezando por `/images/`, por ejemplo:

```md
![Nosotros en la playa](/images/verano.jpg "El primer viaje")
```

Formatos normales (`jpg`, `png`, `webp`, `svg`). Si una imagen no existe o falla, la página muestra un marco con «Imagen no disponible» y sigue funcionando. La foto de ejemplo es una ilustración SVG original.

### 4. La música: `public/audio/`

Sustituye estos dos archivos manteniendo el nombre:

- `ambient.mp3`: música de fondo en bucle.
- `page-turn.mp3`: sonido corto al pasar página.

La app incluye una ambientación y un roce de papel originales, generados con `npm run generate:audio`; puedes reemplazarlos por una canción que signifique algo para vosotros. Los volúmenes están en `src/book/audio.ts` (ambiente a `0.2`, página a `0.4`).

### 5. Los colores y la tapa

- La paleta, el HUD, la pantalla de elección y las animaciones están en `src/index.css` y `tailwind.config.js`.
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
npm run test        # validación, Markdown, maquetación y tipografía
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

- `src/App.tsx`: elección de mirada, carga, apertura por scroll, HUD, teclado, audio, dedicatoria y cierre.
- `src/data/markdown.ts`: convierte las historias `.md` en capítulos y páginas.
- `src/data/stories.ts`: importa las dos miradas y construye el libro elegido.
- `src/book/plan.ts`: orden de las páginas (guardas, capítulos, cierre, contraportada y páginas pares).
- `src/book/buildBook.ts`: convierte los datos del libro en canvases de 1024×1448 (768×1086 en móvil).
- `src/book/paintPage.ts`: tipografía, justificación, capitulares, fotos, citas y números de página.
- `src/book/paintMatter.ts`: tapa, lomo, guardas, dedicatoria con máquina de escribir y partículas del final.
- `src/book/folio.ts`: monta el visor 3D con postext-folio.
- `src/book/audio.ts`: Howler.js con carga diferida y silencio persistente.
- `src/components/PovChoice.tsx`: antesala para elegir la mirada.

El libro se pinta una vez y se reutiliza como textura; no se repinta en cada fotograma. En móvil se muestra una página a la vez y, si la media baja de 30 FPS, se desactivan las sombras complejas. La elección de mirada se hace antes de descargar las imágenes y de montar WebGL. Con `prefers-reduced-motion` se muestran las páginas en HTML, el giro 3D se desactiva y las animaciones se saltan a su estado final.

## Límites conocidos

- No hay backend ni analítica: es una página estática.
- El libro se compone entero al abrir. Para libros de muchas decenas de páginas habría que paginar por demanda.
- La tapa se abre al pasar un umbral del scroll o al pulsar «Comenzar»; no es una animación arrastrada fotograma a fotograma.
- La música necesita un primer gesto del lector.
- Las fotos y la música se cargan desde `public/`; si cambias de nombre un archivo, actualiza la ruta.
- Para cambiar de POV hay que recargar la página y elegir la otra mirada.
- El POV mujer está oculto hasta que su historia deje de ser una plantilla.
- La ficha (portada, dedicatoria y contraportada) es común a los dos POV. Solo cambia la historia.
- La animación del pase es el giro 3D de la hoja que dibuja `postext-folio`, no una animación del texto de cada página.

## Créditos

- Tipografía [Cormorant Garamond](https://fonts.google.com/specimen/Cormorant+Garamond), licencia SIL OFL (`public/fonts/OFL.txt`).
- Ambiente y roce de papel originales, generados con `scripts/generate-audio.mjs`.
- Ilustración de ejemplo original (`public/images/foto-ejemplo.svg`).

Hecho con calma y cariño. Ojalá os dure.
