# Checklist manual de iOS Safari

Objetivo: **iOS 16+ / Safari 16+**. La suite de Playwright usa WebKit, que aproxima el motor de Safari, pero no reproduce el hardware, el audio, la barra de Safari ni el comportamiento real de iOS. Esta lista cubre lo que hay que confirmar en un iPhone (y, si se puede, en un iPad) antes de dar una versión por buena.

Anota al empezar: modelo, versión de iOS/Safari, si es HTTPS y si el dispositivo está en modo de bajo consumo.

## 0. Preparación

- [ ] Publicar una build de producción (`npm run build`) en HTTPS (GitHub Pages u otro hosting estático). No probar con `npm run dev`.
- [ ] Si hay un Mac disponible, conectar el iPhone por Web Inspector para revisar consola y peticiones de red. Sin Mac, la lista se puede completar igualmente a mano.
- [ ] Tener a mano un segundo POV para comprobar que la elección no se mezcla entre visitas.
- [ ] Probar al menos en vertical y en horizontal, y en un modelo con notch/Dynamic Island si es posible.

## 1. Carga inicial y red

- [ ] Al abrir la URL, antes de tocar la pantalla solo se piden HTML, CSS, JS inicial y fuentes. No hay peticiones a `assets/dist-*.js` (visor), `howler-*.js`, `/audio/`, `/images/` ni canvas WebGL pesado.
- [ ] La pantalla de elección de mirada aparece completa, con el título visible y el selector **Vista del libro** (`3D` / `2D`), sin zoom automático ni texto cortado ni scroll inicial inesperado; se puede desplazar si hace falta.
- [ ] Con WebGL2 disponible, **3D** viene marcado por defecto; si no lo hay, **2D** viene marcado y **3D** queda deshabilitado con el aviso correspondiente.
- [ ] Elegir **POV hombre**: el progreso avanza, aparece **Comenzar a leer** en un tiempo razonable en 4G/Wi-Fi y no hay errores rojos en consola.
- [ ] Probar **POV mujer**: carga su historia (sin ilustración de apertura) hasta **Comenzar a leer** y no queda contenido de la otra mirada.
- [ ] Elegir un POV y esperar sin interactuar: no hay parpadeos raros, páginas en blanco ni bloqueo de la interfaz.

## 2. Audio

- [ ] Antes del primer toque no suena nada y no se han descargado Howler ni los MP3.
- [ ] Tras el primer toque (elegir POV o **Comenzar a leer**) empieza la música ambiental suave; el botón del HUD muestra **Silenciar**. Se cargan `ambient.mp3` y `ambient-verde.mp3`.
- [ ] Al llegar a la portadilla **Parte II** la música cambia con un fundido a la variante verde, sin cortar el pulso ni el volumen; al retroceder a la Parte I vuelve la original y al llegar al cierre vuelve la de vino.
- [ ] Con el sonido silenciado, cruzar a la Parte II y volver no suena nada; al reactivar suena la pista de la parte visible.
- [ ] **Silenciar sonido** corta la música y guarda el estado; recargar la página, elegir POV y confirmar que el HUD muestra **Activar sonido** y no suena música al abrir.
- [ ] Reactivar el sonido lo reanuda sin fallos.
- [ ] Con el interruptor de silencio del iPhone activado, el audio se comporta como espere iOS (puede silenciarse) sin bloquear la lectura ni el paso de páginas.
- [ ] Pasar página produce un único roce de papel de 0,20 s por giro, sin solaparse ni cortarse; con el sonido silenciado no suena.
- [ ] Bloquear el iPhone o cambiar de app y volver: la música no se queda sonando indefinidamente de fondo; al volver no hay errores ni bloqueo. Si la música no se reanuda sola, un gesto posterior (pasar página o tocar sonido) debe recuperar la lectura con normalidad.
- [ ] Una llamada o interrupción de otra app no deja el audio colgado; después se puede seguir pasando páginas y silenciar/activar.

## 3. Portada, POV y zonas seguras

- [ ] En vertical y horizontal, la pantalla de POV y la portada respetan notch/Dynamic Island y la barra inferior: texto y botones no quedan tapados por el home indicator ni por la barra de Safari.
- [ ] **Comenzar a leer** y deslizar hacia abajo sobre la portada abren el libro; la portada no desaparece antes de tiempo ni queda scroll pendiente.
- [ ] Al abrir, la intro desaparece rápido y el HUD superior e inferior queda dentro de la zona segura, en un marco fuera de la página: título, etiqueta, porcentaje y botones Anterior/Siguiente no tapan la cabecera, el título del capítulo, la capitular ni las primeras líneas, tampoco con las barras de Safari visibles.
- [ ] En la portadilla **Parte II** y en todos los capítulos de esa parte (hasta `Interludio 2`) el HUD, el fondo de la escena y el marco/tapa del libro se tiñen de verde, y las capitulares de capítulo pasan de vino a verde; en la Parte I, tapas, guardas, dedicatoria y cierre vuelven a vino/dorado. Las páginas interiores mantienen el papel crema.
- [ ] Sin las bandas de degradado del HUD, título, etiqueta, porcentaje y botones siguen legibles sobre la escena y sobre las páginas claras (llevan sombra propia); el HUD verde y el fondo mantienen contraste; con **Reducir movimiento** el cambio de color es inmediato, sin transición.
- [ ] Rotar vertical ↔ horizontal en la portada y durante la lectura: el libro se recoloca (página suelta o pliego según el ancho útil del visor), no hay scroll horizontal, no se cortan botones ni queda una página en blanco; en apaisado corto el HUD pasa a rieles laterales y la página sigue legible; al volver a vertical todo sigue centrado.
- [ ] Con el texto grande de iOS activado, títulos y etiquetas del HUD siguen siendo legibles y no desbordan la pantalla.

## 4. Lectura y gestos

- [ ] En iPhone vertical se ve una página a la vez (el visor mide menos de 560 px); en iPad, escritorio o iPhone horizontal ancho se ve el pliego de dos páginas; en horizontal estrecho, con los rieles del HUD, puede quedar una página suelta.
- [ ] Deslizar el dedo hacia la izquierda pasa página y hacia la derecha vuelve; tocar la página avanza/retrocede según el lado; los botones **Anterior/Siguiente** del HUD hacen lo mismo.
- [ ] En vista **3D**, el giro se ve fluido en el dispositivo; no aparecen páginas duplicadas, sombras raras, canvas en blanco ni superposiciones persistentes tras varios giros rápidos.
- [ ] Al recargar y elegir **2D**, no se monta el canvas WebGL ni aparece `is-gl`; las páginas se ven y el giro plano se limpia tras varios pases y giros rápidos.
- [ ] Al llegar a portada o contraportada, los botones se deshabilitan y no se pasa de los límites.
- [ ] Entre `Interludio 1` y `La sala` aparece la portadilla **Parte II** en página derecha (en móvil, página completa), sin número de capítulo; el capítulo XI (`La sala`) empieza después en página recto.
- [ ] **POV hombre**: la ilustración de apertura («Retrato de Demetrio, el escriba») se ve nítida en su página, o el marco «Imagen no disponible» si la ruta está vacía.
- [ ] La portadilla de parte muestra su título en la zona alta y la dedicatoria se escribe al llegar a su página y se completa en poco más de un segundo aunque se navegue rápido; el cierre con la firma aparece al final.
- [ ] Repetir giros muy rápido con botones, flechas (teclado externo en iPad) o deslizamientos no deja overlays, canvas extra ni bloqueos; se puede seguir girando.
- [ ] Mantener pulsada una página no selecciona texto ni abre menús contextuales inesperados.
- [ ] Con teclado externo en iPad (si está disponible): flechas, `PageUp`/`PageDown`, `Home`, `End` y `M` funcionan como en escritorio.

## 5. Movimiento reducido y accesibilidad

- [ ] Ajustes → Accesibilidad → Movimiento → **Reducir movimiento** activado; recargar: la elección de vista/POV no anima su entrada, el HUD no hace fade y el cambio de color del HUD, del fondo y de la tapa no tiene transición, el libro no monta giro 3D ni overlay plano aunque se elija 3D, y la dedicatoria/cierre aparecen completos.
- [ ] Con movimiento reducido se puede navegar igualmente con botones, toques y deslizamientos; no queda ninguna página bloqueada.
- [ ] VoiceOver: el selector de vista, los botones de POV y **Comenzar a leer** tienen nombre claro; el HUD anuncia etiqueta de página/capítulo y botones; las páginas tienen descripción; el foco visible aparece al abrir y al tabular.
- [ ] Los botones táctiles miden al menos 44 pt y se pulsan cómodamente con el pulgar; el contraste del texto sobre el fondo oscuro es legible.

## 6. Memoria, segundo plano y estabilidad

- [ ] Hojear el libro completo de principio a fin (ida y vuelta) y girar varias páginas seguidas no provoca recarga de pestaña por memoria, pantalla negra ni cierre inesperado. Con las dos partes se pintan ~100 páginas (~336 MiB de canvas en móvil): vigilar especialmente la memoria y la fluidez en un iPhone real.
- [ ] Cambiar a otra pestaña/app y volver: si Safari mantiene la página, el libro sigue usable; si descarta la pestaña, al volver se recarga y pide de nuevo el POV sin quedarse en blanco.
- [ ] Con **modo de bajo consumo** activado, los giros siguen siendo aceptables; si la media baja de 30 FPS en móvil, el libro desactiva sombras complejas (en consola: «Sombras desactivadas…») y sigue funcionando.
- [ ] Tras varios minutos de lectura no hay calentamiento ni caída de rendimiento desproporcionados para un libro de este tamaño.

## 7. Cierre de la prueba

- [ ] Sin errores rojos en la consola de Web Inspector (los warnings de GPU/driver de Safari se pueden ignorar si no afectan a la lectura).
- [ ] Anotar modelo, versión de iOS, resultado de cada bloque y cualquier fallo con pasos para reproducirlo.

## Qué cubre la automatización

- `npm test`: validación de las dos historias y sus dos partes, Markdown, maquetación, tipografía, HUD vino/verde, aspecto verde del folio (tapa y escritorio), decisión de giro 3D/2D, capitulares vino/verde, comprobaciones estáticas iOS (`100vh`/`100dvh`, `viewport-fit=cover`, `safe-area-inset-*`, `-webkit-text-size-adjust`), existencia de imágenes y presupuesto de memoria de canvas.
- `npm run test:budgets` (tras `npm run build`): tamaños de `dist/` (JS/CSS inicial gzip, chunk diferido de `postext-folio`, Howler, WASM de HarfBuzz, fuentes, ambos audios ambientales, sonido de página e imágenes).
- `npm run test:e2e` (Playwright):
  - `smoke.spec.ts`: POV → carga → apertura, marcas de rendimiento, fuentes, audio antes/después del primer gesto, paso siguiente/anterior, persistencia de silencio, sin desbordamiento horizontal, objetivos táctiles ≥44 px, página suelta vs pliego, navegación por teclado hasta ilustración inicial y cierre. En WebKit usa el giro WebGL por defecto; en Chromium fuerza el giro plano 2D porque el WebGL por software de un Chromium headless sin GPU no es representativo y tarda segundos por fotograma.
  - `compat.spec.ts`: WebKit/Chromium en proyectos iPhone, iPhone SE, iPad, Pixel y escritorio; selector de vista, giro plano sin WebGL2 y al elegir 2D, limpieza tras giros rápidos, `prefers-reduced-motion`, toque/deslizamiento en el fallback sin WebGL, canvas móvil en teléfono apaisado y `viewport-fit=cover`/zonas seguras/estilos iOS.
  - `mobile.spec.ts` (proyectos de teléfono): POV sin scroll automático ni título recortado, etiquetas 3D/2D, HUD fuera del visor en vertical corto y apaisado (2D en Chromium/WebKit y 3D en WebKit), páginas legibles sin solapes ni desbordamiento horizontal, objetivos táctiles ≥44 px, y apertura rápida con dedicatoria completa a los 1,5 s.
  - `parts.spec.ts` (chromium-desktop y webkit-iphone): con movimiento reducido recorre la Parte II en ambos POV, comprueba portadilla en recto, HUD y fondo verdes, petición/reproducción del audio verde, vuelta al vino al retroceder y en el cierre.
  - `performance.spec.ts` (Chromium escritorio y Pixel): CPU 4× y red lenta con CDP; usa el giro WebGL por defecto y mide `book:pov-chosen`→`book:ready`, peticiones, tareas largas y huecos entre frames al abrir/girar con umbrales holgados para CI sin GPU. No mide FPS reales de un iPhone.
  - En GitHub Actions el E2E obligatorio (smoke en Chromium escritorio y compatibilidad/móvil en WebKit iPhone) bloquea la publicación; el resto de la suite corre en paralelo sin bloquear porque puede agotar el runner. Revísala igualmente en local antes de tocar el libro.
- En WebKit de Playwright las peticiones de medios no siempre aparecen en `page.on('request')`; por eso el smoke comprueba el intento de reproducción con un probe además de las peticiones de red en Chromium. El audio real, el interruptor de silencio y la suspensión en segundo plano se verifican solo en esta checklist.
