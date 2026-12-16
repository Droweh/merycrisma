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

- Antes de abrir el libro, elige la vista (**3D** o **2D**) y la mirada (**POV hombre** o **POV mujer**). Cada POV tiene su propia historia.
- Pulsa **Comenzar a leer** o baja con el scroll para abrir la tapa.
- Arrastra una página por la esquina para pasarla, o desliza con el dedo en el móvil. En 3D la hoja gira con su sombra; en 2D el giro es plano. El sonido de página suena en ambos modos.
- También puedes usar los botones del HUD, las flechas del teclado, `PageUp`/`PageDown`, `Home` y `End`.
- `M` silencia o activa el sonido. El estado se recuerda entre visitas.
- La música ambiental empieza tras el primer gesto (los navegadores no permiten audio automático).
- Al entrar en la **Parte II** aparece su portadilla en papel crema, el HUD, el fondo de la escena y el marco del libro se tiñen de verde, las capitulares de sus capítulos pasan a verde, y la música cambia con un fundido; al volver a la Parte I, a las tapas o al cierre recuperan el vino, el fondo original y la música de vino.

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
- `src/data/historias/mujer.md`

Son las plantillas que tienes que rellenar. Cada archivo empieza con un capítulo y puede tener tantos capítulos y páginas como quieras:

```md
# El comienzo

[Escribe aquí el primer capítulo desde el punto de vista de él].

Este es un párrafo. Una línea en blanco separa párrafos.

---

[Esta es otra página del mismo capítulo].

## Parte II

# Nuestro invierno

![Descripción de la foto](/images/nuestra-foto.jpg "El día que empezó todo")

---

> Una frase que signifique algo para los dos
> — Para ti
```

Reglas:

- Una línea que empieza por `#` abre un capítulo. El número de capítulo lo pone la app; escribe solo el título (`# El comienzo`, no `# Capítulo I`).
- Una línea que empieza por `##` abre una parte (`## Parte II`): añade una portadilla en página recto y asigna los capítulos siguientes a esa parte hasta el próximo `##`. La portadilla y toda su parte tiñen de verde el HUD, el fondo de la escena, el marco del libro y las capitulares de capítulo, y cambian la música.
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

Formatos normales (`jpg`, `png`, `webp`, `svg`). Si una imagen no existe o falla, la página muestra un marco con «Imagen no disponible» y sigue funcionando. La imagen de ejemplo es un retrato en WebP optimizado (`public/images/hombre-retrato.webp`).

### 4. La música: `public/audio/`

Sustituye estos tres archivos manteniendo el nombre:

- `ambient.mp3`: música de fondo en bucle para la Parte I y el cierre.
- `ambient-verde.mp3`: música de la Parte II, con el mismo pulso y volumen.
- `page-turn.mp3`: roce de papel de 0,20 s al pasar página.

La app incluye una ambientación y un roce de papel originales, generados con `npm run generate:audio`; puedes reemplazarlos por una canción que signifique algo para vosotros. La música hace un fundido cruzado entre `ambient.mp3` y `ambient-verde.mp3` al entrar o salir de la Parte II. El roce de página se reproduce una sola vez por giro y dura 0,20 s (sprite en `src/book/audio.ts`). Los volúmenes están en `src/book/audio.ts` (ambiente a `0.2`, página a `0.4`).

### 5. Los colores y la tapa

- La paleta, el HUD vino/verde, la capa verde de la escena y las animaciones están en `src/index.css` y `tailwind.config.js`.
- La tapa, el lomo, las guardas y la dedicatoria se pintan en `src/book/paintMatter.ts`.
- El aspecto del libro 3D (cuero, papel, luz, inclinación y el verde de la Parte II) está en `src/book/folio.ts`.

No hay texturas externas obligatorias: la tapa y el papel se dibujan en canvas al cargar.

## Desarrollo

Necesitas Node.js 20.19+ o 22.12+ (lo pide Vite 8).

```bash
npm install
npm run dev
```

Otros comandos:

```bash
npm run typecheck        # TypeScript estricto
npm test                 # Vitest: validación, Markdown, maquetación, partes, HUD, capitulares, aspecto del folio, tipografía, iOS estático y memoria de canvas
npm run build            # build de producción en dist/ (incluye typecheck)
npm run preview          # sirve dist/ en local
npm run test:budgets     # requiere build previo; valida tamaños de dist/
npm run test:e2e:smoke   # build + smoke en Chromium escritorio y compat/móvil en WebKit iPhone
npm run test:e2e         # build + Playwright (Chromium y WebKit)
npx playwright install chromium webkit   # una vez, descarga los navegadores de Playwright
```

`npm run test:e2e` levanta `vite preview` en `http://localhost:4173/merycrisma/` y recorre seis proyectos: `webkit-iphone` (390×844 táctil), `webkit-iphone-se` (375×667 táctil), `webkit-ipad` (810×1080 táctil), `chromium-pixel` (412×839 táctil), `chromium-desktop` y `webkit-desktop` (1280×720). Para lanzar uno solo:

```bash
npx playwright test --project=webkit-iphone
npx playwright test --project=chromium-desktop tests/e2e/performance.spec.ts
```

Las pruebas E2E están en `tests/e2e/`: humo (flujo completo, audio, silencio persistente, teclado, layout), compatibilidad (sin WebGL2, movimiento reducido, toque/deslizamiento, zonas seguras), móvil (POV sin scroll automático, HUD fuera de la página en vertical corto y apaisado, 2D/3D, giro, apertura y dedicatoria), partes (portadilla, HUD y fondo verdes, vuelta al vino y POV mujer) y rendimiento en Chromium (CPU 4× y red lenta con marcas `book:*`, peticiones, tareas largas y frames). Los tests funcionales de Chromium usan el giro plano 2D porque el WebGL por software de un Chromium headless sin GPU tarda segundos por fotograma; el flujo WebGL se cubre en los proyectos WebKit y en `performance.spec.ts`. Los umbrales de rendimiento son holgados a propósito para no ser frágiles en CI sin GPU; detectan bloqueos o regresiones grandes, no miden FPS de un dispositivo real. El workflow de GitHub Actions publica en Pages tras pasar tests, build, presupuestos y el E2E obligatorio (smoke en Chromium de escritorio y compatibilidad/móvil en WebKit iPhone); el resto de la suite E2E corre en paralelo como comprobación no bloqueante porque la suite completa puede agotar el runner de GitHub.

Playwright WebKit aproxima Safari, pero no sustituye a un iPhone: audio, WebGL real, interruptor de silencio, barra de Safari y rotación se comprueban a mano con [docs/ios-safari-checklist.md](docs/ios-safari-checklist.md).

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
- `src/book/plan.ts`: orden de las páginas (guardas, portadillas de parte, capítulos, cierre, contraportada y páginas pares).
- `src/book/buildBook.ts`: convierte los datos del libro en canvases de 1024×1448 (768×1086 en móvil) y calcula la parte visible del pliego.
- `src/book/paintPage.ts`: tipografía, justificación, capitulares, portadillas de parte, fotos, citas y números de página.
- `src/book/paintMatter.ts`: tapa, lomo, guardas, dedicatoria con máquina de escribir y partículas del final.
- `src/book/folio.ts`: monta el visor con postext-folio en 3D (WebGL) o 2D, precarga su chunk al elegir POV y usa un único import dinámico para no engordar el bundle.
- `src/book/flatTurn.ts`: giro plano para la vista 2D y para equipos sin WebGL2 compatible.
- `src/book/audio.ts`: Howler.js con carga diferida tras el primer gesto, dos ambientes con fundido cruzado según la parte y silencio persistente.
- `src/index.css`: estilos globales, HUD vino/verde, marco reservado del HUD en móvil (bandas verticales y rieles en apaisado corto), zonas seguras iOS, respaldo `100vh`/`100dvh` y reglas de movimiento reducido.
- `src/components/PovChoice.tsx`: antesala para elegir la vista y la mirada.

El libro se pinta una vez y se reutiliza como textura; no se repinta en cada fotograma. La elección de vista y mirada se hace antes de descargar sus imágenes y de montar WebGL; el chunk del visor se empieza a pedir en cuanto se elige POV y Howler/audio solo tras el primer gesto. La vista 2D no crea renderer WebGL y usa las páginas DOM con el giro plano; si se elige 3D sin WebGL2 compatible, cae automáticamente a 2D. En móvil, tablet y pantallas táctiles se usan canvas a media resolución (768×1086), el HUD reserva un marco fuera de la página para no tapar el texto y se muestra una página a la vez cuando el ancho útil del visor baja de 560 px; si la media baja de 30 FPS en 3D, se desactivan las sombras complejas. Con `prefers-reduced-motion`, las páginas se muestran en HTML, el giro se desactiva y las animaciones se saltan a su estado final.

## Límites conocidos

- No hay backend ni analítica: es una página estática.
- El libro se compone entero al abrir. Con las dos partes son ~100 páginas: los canvas ocupan ~336 MiB en móvil y ~588 MiB en escritorio, así que si añades más texto conviene paginar por demanda antes de acercarse al límite de memoria de Safari en iOS.
- La tapa se abre al pasar un umbral del scroll o al pulsar «Comenzar»; no es una animación arrastrada fotograma a fotograma.
- La música necesita un primer gesto del lector.
- Las fotos y la música se cargan desde `public/`; si cambias de nombre un archivo, actualiza la ruta.
- Para cambiar de POV o de vista (3D/2D) hay que recargar la página y elegir de nuevo.
- La ficha (portada, dedicatoria y contraportada) es común a los dos POV. Solo cambia la historia.
- La animación del pase es el giro 3D de la hoja que dibuja `postext-folio` (o el giro plano en 2D), no una animación del texto de cada página.
- La vista 2D no usa WebGL, pero sigue descargando el chunk del visor porque `postext-folio` incluye `three.js` en el mismo módulo.
- Playwright WebKit aproxima Safari, pero no reproduce el hardware, el audio ni la barra de iOS: las comprobaciones reales se hacen con [docs/ios-safari-checklist.md](docs/ios-safari-checklist.md).
- Los presupuestos de rendimiento E2E usan CPU 4× y red lenta con umbrales holgados para CI sin GPU; detectan bloqueos o regresiones grandes, no miden FPS en un dispositivo concreto.

## Créditos

- Tipografía [Cormorant Garamond](https://fonts.google.com/specimen/Cormorant+Garamond), licencia SIL OFL (`public/fonts/OFL.txt`).
- Ambiente y roce de papel originales, generados con `scripts/generate-audio.mjs`.

Hecho con calma y cariño. Ojalá os dure.
