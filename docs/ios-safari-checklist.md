# Checklist manual de iOS Safari

Objetivo: **iOS 16+ / Safari 16+**. La suite de Playwright usa WebKit, que aproxima el motor de Safari, pero no reproduce el hardware, el audio, la barra de Safari ni el comportamiento real de iOS. Esta lista cubre lo que hay que confirmar en un iPhone (y, si se puede, en un iPad) antes de dar una versión por buena.

Anota al empezar: modelo, versión de iOS/Safari, si es HTTPS y si el dispositivo está en modo de bajo consumo.

## 0. Preparación

- [ ] Publicar una build de producción (`npm run build`) en HTTPS (GitHub Pages u otro hosting estático). No probar con `npm run dev`.
- [ ] Si hay un Mac disponible, conectar el iPhone por Web Inspector para revisar consola y peticiones de red. Sin Mac, la lista se puede completar igualmente a mano.
- [ ] Tener a mano un segundo POV para comprobar que la elección no se mezcla entre visitas.
- [ ] Probar al menos en vertical y en horizontal, y en un modelo con notch/Dynamic Island si es posible.

## 1. Carga inicial y red

- [ ] Al abrir la URL, antes de tocar la pantalla solo se piden HTML, CSS, JS inicial y fuentes. No hay peticiones a `assets/dist-*.js` (visor), `howler-*.js`, `/audio/`, `/images/hombre-retrato.webp` ni canvas WebGL pesado.
- [ ] La pantalla de elección de mirada aparece completa, sin zoom automático ni texto cortado; se puede desplazar si hace falta en horizontal.
- [ ] Elegir **POV hombre**: el progreso avanza, aparece **Comenzar a leer** en un tiempo razonable en 4G/Wi-Fi y no hay errores rojos en consola.
- [ ] Probar **POV mujer**: carga su historia (sin ilustración de apertura) hasta **Comenzar a leer** y no queda contenido de la otra mirada.
- [ ] Elegir un POV y esperar sin interactuar: no hay parpadeos raros, páginas en blanco ni bloqueo de la interfaz.

## 2. Audio

- [ ] Antes del primer toque no suena nada y no se han descargado Howler ni los MP3.
- [ ] Tras el primer toque (elegir POV o **Comenzar a leer**) empieza la música ambiental suave; el botón del HUD muestra **Silenciar**.
- [ ] **Silenciar sonido** corta la música y guarda el estado; recargar la página, elegir POV y confirmar que el HUD muestra **Activar sonido** y no suena música al abrir.
- [ ] Reactivar el sonido lo reanuda sin fallos.
- [ ] Con el interruptor de silencio del iPhone activado, el audio se comporta como espere iOS (puede silenciarse) sin bloquear la lectura ni el paso de páginas.
- [ ] Pasar página produce el roce de papel una sola vez por giro, sin solaparse ni cortarse; con el sonido silenciado no suena.
- [ ] Bloquear el iPhone o cambiar de app y volver: la música no se queda sonando indefinidamente de fondo; al volver no hay errores ni bloqueo. Si la música no se reanuda sola, un gesto posterior (pasar página o tocar sonido) debe recuperar la lectura con normalidad.
- [ ] Una llamada o interrupción de otra app no deja el audio colgado; después se puede seguir pasando páginas y silenciar/activar.

## 3. Portada, POV y zonas seguras

- [ ] En vertical y horizontal, la pantalla de POV y la portada respetan notch/Dynamic Island y la barra inferior: texto y botones no quedan tapados por el home indicator ni por la barra de Safari.
- [ ] **Comenzar a leer** y deslizar hacia abajo sobre la portada abren el libro; la portada no desaparece antes de tiempo ni queda scroll pendiente.
- [ ] Al abrir, el HUD superior e inferior está dentro de la zona segura; título, etiqueta de página, porcentaje y botones Anterior/Siguiente no se solapan con la barra de Safari.
- [ ] Rotar vertical ↔ horizontal en la portada y durante la lectura: el libro se recoloca (página suelta o pliego según el ancho del visor), no hay scroll horizontal, no se cortan botones ni queda una página en blanco; al volver a vertical todo sigue centrado.
- [ ] Con el texto grande de iOS activado, títulos y etiquetas del HUD siguen siendo legibles y no desbordan la pantalla.

## 4. Lectura y gestos

- [ ] En iPhone vertical se ve una página a la vez (el visor mide menos de 560 px); en iPad, escritorio o iPhone horizontal ancho se ve el pliego de dos páginas.
- [ ] Deslizar el dedo hacia la izquierda pasa página y hacia la derecha vuelve; tocar la página avanza/retrocede según el lado; los botones **Anterior/Siguiente** del HUD hacen lo mismo.
- [ ] El giro 3D se ve fluido en el dispositivo; no aparecen páginas duplicadas, sombras raras, canvas en blanco ni superposiciones persistentes tras varios giros rápidos.
- [ ] Al llegar a portada o contraportada, los botones se deshabilitan y no se pasa de los límites.
- [ ] **POV hombre**: la ilustración de apertura («Retrato de Demetrio, el escriba») se ve nítida y en su página.
- [ ] La dedicatoria se escribe al llegar a su página y se completa aunque se navegue rápido; el cierre con la firma aparece al final.
- [ ] Repetir giros muy rápido con botones, flechas (teclado externo en iPad) o deslizamientos no deja overlays, canvas extra ni bloqueos; se puede seguir girando.
- [ ] Mantener pulsada una página no selecciona texto ni abre menús contextuales inesperados.
- [ ] Con teclado externo en iPad (si está disponible): flechas, `PageUp`/`PageDown`, `Home`, `End` y `M` funcionan como en escritorio.

## 5. Movimiento reducido y accesibilidad

- [ ] Ajustes → Accesibilidad → Movimiento → **Reducir movimiento** activado; recargar: la elección de POV no anima su entrada, el HUD no hace fade, el libro no monta giro 3D ni overlay plano y la dedicatoria/cierre aparecen completos.
- [ ] Con movimiento reducido se puede navegar igualmente con botones, toques y deslizamientos; no queda ninguna página bloqueada.
- [ ] VoiceOver: los botones de POV y **Comenzar a leer** tienen nombre claro; el HUD anuncia etiqueta de página/capítulo y botones; las páginas tienen descripción; el foco visible aparece al abrir y al tabular.
- [ ] Los botones táctiles miden al menos 44 pt y se pulsan cómodamente con el pulgar; el contraste del texto sobre el fondo oscuro es legible.

## 6. Memoria, segundo plano y estabilidad

- [ ] Hojear el libro completo de principio a fin (ida y vuelta) y girar varias páginas seguidas no provoca recarga de pestaña por memoria, pantalla negra ni cierre inesperado.
- [ ] Cambiar a otra pestaña/app y volver: si Safari mantiene la página, el libro sigue usable; si descarta la pestaña, al volver se recarga y pide de nuevo el POV sin quedarse en blanco.
- [ ] Con **modo de bajo consumo** activado, los giros siguen siendo aceptables; si la media baja de 30 FPS en móvil, el libro desactiva sombras complejas (en consola: «Sombras desactivadas…») y sigue funcionando.
- [ ] Tras varios minutos de lectura no hay calentamiento ni caída de rendimiento desproporcionados para un libro de este tamaño.

## 7. Cierre de la prueba

- [ ] Sin errores rojos en la consola de Web Inspector (los warnings de GPU/driver de Safari se pueden ignorar si no afectan a la lectura).
- [ ] Anotar modelo, versión de iOS, resultado de cada bloque y cualquier fallo con pasos para reproducirlo.

## Qué cubre la automatización

- `npm test`: validación de las dos historias, Markdown, maquetación, tipografía, comprobaciones estáticas iOS (`100vh`/`100dvh`, `viewport-fit=cover`, `safe-area-inset-*`, `-webkit-text-size-adjust`), existencia de imágenes y presupuesto de memoria de canvas.
- `npm run test:budgets` (tras `npm run build`): tamaños de `dist/` (JS/CSS inicial gzip, chunk diferido de `postext-folio`, Howler, WASM de HarfBuzz, fuentes, audio e imágenes).
- `npm run test:e2e` (Playwright):
  - `smoke.spec.ts`: POV → carga → apertura, marcas de rendimiento, fuentes, audio antes/después del primer gesto, paso siguiente/anterior, persistencia de silencio, sin desbordamiento horizontal, objetivos táctiles ≥44 px, página suelta vs pliego, navegación por teclado hasta ilustración inicial y cierre. En WebKit usa el giro WebGL por defecto; en Chromium fuerza el giro plano 2D porque el WebGL por software de un Chromium headless sin GPU no es representativo y tarda segundos por fotograma.
  - `compat.spec.ts`: WebKit/Chromium en proyectos iPhone, iPhone SE, iPad, Pixel y escritorio; giro plano sin WebGL2 y limpieza tras giros rápidos, `prefers-reduced-motion`, toque/deslizamiento en el fallback sin WebGL, y `viewport-fit=cover`/zonas seguras/estilos iOS.
  - `performance.spec.ts` (Chromium escritorio y Pixel): CPU 4× y red lenta con CDP; usa el giro WebGL por defecto y mide `book:pov-chosen`→`book:ready`, peticiones, tareas largas y huecos entre frames al abrir/girar con umbrales holgados para CI sin GPU. No mide FPS reales de un iPhone.
- En WebKit de Playwright las peticiones de medios no siempre aparecen en `page.on('request')`; por eso el smoke comprueba el intento de reproducción con un probe además de las peticiones de red en Chromium. El audio real, el interruptor de silencio y la suspensión en segundo plano se verifican solo en esta checklist.
