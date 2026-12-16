# Guía de texto: cómo escribir para que entre bien en el libro

Esta guía explica cómo rellenar las dos historias (`hombre.md` y `mujer.md`) y la ficha común (`book.json`) para que el libro quede bien maquetado: letra grande, páginas limpias y sin avisos de que un texto no cabe.

> **Regla de oro:** una idea por página. Si dudas, corta con `---` en una pausa natural. Es mejor una página corta que una página apretada.

Si ya tienes el texto escrito en Word o en un borrador, salta a la sección 4: ahí está la conversión paso a paso.

## 1. Dónde va cada texto

| Archivo | Qué se escribe ahí | ¿Cambia según la mirada? |
| --- | --- | --- |
| `src/data/book.json` | Título, autoría, dedicatoria, frase de contraportada y firma | No: es igual para las dos |
| `src/data/historias/hombre.md` | Capítulos y páginas del POV hombre | Sí |
| `src/data/historias/mujer.md` | Capítulos y páginas del POV mujer | Sí |
| `public/images/` | Las fotos que se citan en los `.md` | Puede cambiar |
| `public/audio/` | La música y el sonido de página | No |

La portada, el lomo, la dedicatoria, el cierre y la contraportada se generan solos. Tú solo escribes la ficha y la historia.

### La ficha: `book.json`

```json
{
  "title": "Nuestro libro",
  "author": "Tu nombre",
  "dedication": "Para ti, que llegaste sin avisar.\n\nQue estas páginas guarden los días que nos quedan.",
  "backCoverQuote": "Hay historias que duran toda la vida.",
  "signature": "Con todo mi cariño,\nTu nombre"
}
```

- `title` y `author` se ven en la cubierta y el lomo. Mejor cortos.
- `dedication` admite varios párrafos separados por una línea en blanco (`\n\n`). Es la página «Para ti».
- `backCoverQuote` es la frase de la contraportada. Si la dejas vacía, se usa una por defecto.
- `signature` aparece en el cierre y en la contraportada. Respeta los saltos de línea (`\n`) para hacer dos líneas cortas.

## 2. Las piezas del Markdown

Cada archivo de historia es Markdown, pero solo se usan unas pocas marcas. No hace falta saber Markdown entero.

### Capítulo

```md
# El primer invierno
```

- Una línea que empieza por `#` abre un capítulo.
- La app pone el número (`Capítulo I`, `Capítulo II`…). Escribe solo el título, nunca `# Capítulo I`.
- Un capítulo empieza siempre en página nueva. No hace falta poner `---` antes.
- Si el capítulo quedaría en una página izquierda, la app añade una página en blanco (o la ilustración de apertura, si la hay) para que empiece a la derecha, como en un libro impreso.

### Parte

```md
## Parte II
```

- Una línea que empieza por `##` abre una parte nueva: inserta una portadilla con ese título en página recto (añade un blanco antes si hace falta) y asigna los capítulos `#` siguientes a esa parte hasta el próximo `##`.
- La portadilla no cuenta como capítulo ni altera la numeración romana de los capítulos.
- En la portadilla y en toda su parte el HUD, el fondo de la escena, el marco del libro y las capitulares de capítulo se tiñen de verde, y suena la música verde; al volver a la parte anterior o llegar al cierre recuperan el vino y la música original. Las páginas interiores conservan siempre el papel crema.
- No hace falta repetir `##` en cada capítulo de la misma parte: solo cuando empiece otra parte.
- El título de la parte se reduce y reparte en hasta tres líneas; si aun así no cabe, la app avisa y pide acortarlo.

### Página

```md
Primera página.

---

Segunda página.
```

- Una línea con exactamente `---` separa una página de la siguiente. Debe ir sola en su línea.
- Cada bloque entre separadores es **una página física**. La app no reparte el texto automáticamente: si no cabe, avisa y hay que dividirlo.
- No añadas páginas vacías: dos `---` seguidos se ignoran.

### Párrafo

- Una línea en blanco separa párrafos.
- Un salto de línea simple dentro de un párrafo no se dibuja: el texto se une y se reparte solo. Puedes escribir cada párrafo en una sola línea larga o partirlo en varias para editarlo cómodamente; en el libro se verá igual.
- La app sangra los párrafos a partir del segundo y no guiona las palabras: si una palabra es larguísima, la parte sin guion. Usa palabras normales.
- La primera página de un capítulo lleva capitular (letra grande) en la primera letra del primer párrafo de texto. Si el primer párrafo es una fecha como `Martes 23 de octubre, 18:00`, la fecha se queda tal cual y la capitular abre el párrafo siguiente.

### Cita

```md
> Hay días que se quedan con nosotros para siempre.
> — Para ti
```

- Todas las líneas de la página deben empezar por `>`.
- La cita ocupa la página entera: no mezcles texto normal ni imágenes en esa página.
- La última línea que empieza por una raya (`—`, `–` o `--`) se convierte en la atribución y se muestra en mayúsculas. Un guion normal (`-`) no se reconoce.
- La atribución se reduce y reparte en hasta dos líneas; si aun así no cabe, la app avisa y pide acortarla.
- Es una página de respiro: una o tres frases cortas, no un párrafo largo.
- Si necesitas dos párrafos dentro de la cita, la app los une; no cuentes con un hueco visible.

### Imagen

```md
![La playa en invierno](/images/playa.jpg "El primer viaje juntos")
```

- La imagen debe ocupar sola su página. Para poner texto y foto, usa dos páginas separadas por `---`.
- La descripción entre corchetes (`La playa en invierno`) es el texto alternativo: no se imprime, pero lo leen los lectores de pantalla. Escríbela siempre.
- El pie entre comillas (`"El primer viaje juntos"`) sí se imprime. Es opcional.
- La ruta empieza por `/images/`, no lleva espacios y el archivo debe estar en `public/images/`. Usa nombres en minúsculas y guiones: `nuestra-playa.jpg`.
- Usa comillas rectas (`"` o `'`), no comillas tipográficas.
- Si la imagen no existe o falla, la página muestra un marco con «Imagen no disponible» y el libro sigue funcionando.
- Mejor horizontal: 3:2 o 4:3, con al menos 1500 px de ancho. Las verticales también entran, pero se ven más pequeñas. No se recortan: se ajustan enteras.
- El pie imprime como máximo tres líneas; si es más largo, se corta. Una o dos líneas es lo ideal.

### Imagen de apertura

```md
![Retrato de Demetrio](/images/demetrio.jpg)

# Las manos
```

- Una imagen sola antes del primer `#` se convierte en la ilustración de la página izquierda que queda frente a la primera página del capítulo.
- Solo se admite una, y solo antes del primer capítulo.
- No lleva folio ni encabezado. El pie entre comillas se imprime debajo, igual que en una página de imagen normal.

### Comentarios

```md
<!-- Esta nota es para mí: no se imprime. -->
```

Los comentarios HTML se ignoran. Van bien para dejar recordatorios dentro del archivo.

### Lo que no se usa

- Negritas, cursivas, enlaces, listas y tablas: no se renderizan. Los asteriscos de énfasis se limpian para que no aparezcan sueltos, pero no esperes estilos.
- `###`, `####`… no abren capítulos ni partes. Usa solo `#` para capítulos y `##` para partes.
- No empieces una línea normal con `#`, `##`, `>`, `![` o `---`: la app lo interpretará como capítulo, parte, cita, imagen o salto de página.
- No escribas texto antes del primer capítulo. El archivo debe empezar por un capítulo o por la imagen de apertura (los comentarios y las líneas en blanco sí se permiten).

## 3. Ejemplo completo

```md
<!-- Historia del POV hombre. Cambia los textos entre corchetes. -->

# El primer invierno

[Escribe aquí la primera página del capítulo. Una idea, dos o tres párrafos.]

La primera vez que te vi, pensé que aquella tarde iba a quedarse conmigo para siempre. No sabía todavía tu nombre, pero ya me estaba inventando un futuro en el que cupiéramos los dos.

Aquella tarde volvimos a casa en silencio, con la sensación de haber empezado algo que no sabíamos nombrar.

---

[Segunda página del mismo capítulo.]

Los días siguientes fueron pequeños: un mensaje a medianoche, un café que se alargaba, una excusa para volver a verte. Nada extraordinario, y aun así todo distinto.

Aprendí que querer a alguien también es esto: quedarse un rato más cuando ya toca despedirse.

---

> Hay días que se quedan con nosotros para siempre.
> — Para ti

## Parte II

# La casa de la playa

![La playa en invierno](/images/playa.jpg "El primer viaje juntos")

---

Aquel invierno volvimos a la casa de la playa. El mar estaba gris y la casa olía a madera húmeda, pero los dos sabíamos que ya no éramos los mismos que habían llegado el verano anterior.
```

Las tres primeras páginas son del primer capítulo: texto, texto y cita. `## Parte II` añade su portadilla; la imagen abre el segundo capítulo (ya en la Parte II) y la última página continúa ese capítulo. Fíjate en que no hay `---` antes de `# La casa de la playa`: el capítulo nuevo ya empieza página.

## 4. Si ya tienes el texto escrito

Si vienes de Word o de un borrador con un párrafo por línea, no pegues el texto tal cual. La app no adivina capítulos ni páginas: hay que marcar cuatro cosas.

> **El texto de `hombre.md` ya sigue este formato.** Sirve de ejemplo real: capítulos con `#`, párrafos separados por líneas en blanco y páginas con `---`.

### Antes (borrador)

```text
Parte I — Roma · versión Demetrio
1. Las manos
Aulo nos alineó contra la pared del pórtico...
Porque había aprendido, en casa de mi último amo...
```

### Después (formato del libro)

```md
<!-- Parte I — Roma · versión Demetrio -->

# Las manos

Aulo nos alineó contra la pared del pórtico...

Porque había aprendido, en casa de mi último amo...

---

[...]
```

### Los cuatro cambios

1. **Capítulos con `#`.** Cada línea que era `1. Las manos`, `2. Como ordenes`… pasa a `# Las manos`, `# Como ordenes`… Quita el número: la app añade «Capítulo I», «Capítulo II»… Los títulos de parte (`Parte I — Roma`, `Parte II`) pueden ir con `## Parte II` si quieres portadilla y cambio de ambiente; si no, déjalos en un comentario `<!-- ... -->` o elimínalos. La etiqueta «versión Demetrio» también sobra: el archivo ya es la versión de él.
2. **Una línea en blanco entre párrafos.** El borrador tiene un párrafo por línea, pero sin líneas vacías. Si no las pones, la app une todos los párrafos en uno solo. Cada párrafo debe quedar separado por una línea en blanco.
3. **Páginas con `---`.** Un capítulo de 3.000 caracteres ocupa unas 4 páginas. Coloca `---` entre grupos de párrafos de unos 600–900 caracteres (o 400–700 en la primera página del capítulo). No pongas un `---` después de cada párrafo: tendrías páginas de una sola línea. No dejes el capítulo entero en una página: la app avisará de que no cabe.
4. **Los interludios y las partes.** `Interludio 1` puede ser un capítulo más (`# Interludio 1`) y la app lo numerará como el siguiente; o una página normal dentro del capítulo anterior, escribiendo el rótulo como primer párrafo (sin estilo de título). Las partes se marcan con `## Parte II` antes del primer capítulo que pertenece a ella; desde ahí el HUD y la música cambian hasta el cierre o la siguiente parte.

### Cómo repartir un capítulo largo

- Cuenta los caracteres del capítulo (con espacios) y divídelo entre 800: te da una idea de las páginas que necesitará.
- Ve agrupando párrafos completos hasta acercarte a 800 caracteres; entonces pon `---`.
- La primera página del capítulo, con el título y la capitular, lleva menos: 400–700.
- Si un párrafo solo ya pasa de 900 caracteres, déjalo solo en su página; la app reducirá la letra. Si pasa de unos 1.800, divide el párrafo en dos en un punto y seguido.
- No cortes una frase con `---`: el corte debe caer entre párrafos.
- Los diálogos cortos pueden ir varios en la misma página; no les pongas un `---` a cada uno.

## 5. Cuánto texto cabe en una página

La app prueba primero la letra grande (38 px) y la va reduciendo por página (36, 34, 32, 30, 28) si el texto no cabe. Si ni a 28 px cabe, se detiene y muestra un error con el número de página.

Por eso hay dos objetivos distintos:

1. **Que quepa**: que no salte el aviso.
2. **Que todas las páginas se parezcan**: si una página necesita 28 px y la siguiente cabe a 38 px, el libro cambia de tamaño al pasar. Para evitarlo, mantén cada página dentro de la franja «cómoda».

Las cifras son caracteres **contando espacios**. En español, 100 caracteres son unas 18 palabras.

### Páginas de la historia

| Tipo de página | Recomendado | Cabe (la letra se ajusta) | No cabe (aviso) |
| --- | --- | --- | --- |
| Página normal, sin título | 600–900 caracteres | 900–1 800 | más de ~1 800 |
| Primera página de un capítulo | 400–700 caracteres | 700–1 450 | más de ~1 450 |
| Cita en una página normal | 100–300 caracteres | 300–1 350 | más de ~1 350 |
| Cita que abre un capítulo | 100–250 caracteres | 250–1 100 | más de ~1 100 |
| Pie de foto | hasta 100 caracteres | 100–240 | más de ~240 (se corta a 3 líneas) |

- Las cifras de «Recomendado» son de lectura; las de «Cabe» son el límite real medido sobre la caja de texto. La app baja la letra dentro de esa franja para que el texto entre.
- Una cita de 400 caracteres cabe, pero ocupa casi toda la página y deja de parecer una cita: mejor 100–300.
- Una cita que abre capítulo tiene menos alto porque comparte la página con el título. Por eso su límite es más bajo.
- La primera página del capítulo lleva el título, el adorno y la capitular, así que deja sitio: por eso su franja es más corta.
- Si el título del capítulo ocupa dos líneas, resta unos 50–100 caracteres a esa primera página.
- En una página normal, 600–900 caracteres suelen ser **3 o 4 párrafos de 2 a 5 líneas**. Es la proporción que mejor se ve.
- Los límites dependen de las palabras: no ocupa lo mismo `sí` que `extraordinariamente`. Si una página se acerca al límite, divídela.
- La app no reparte texto entre páginas. Si al leerlo en el navegador ves que una página queda muy llena o muy vacía, mueve el `---`.

### La ficha y los títulos

| Texto | Ideal | Qué pasa si te pasas |
| --- | --- | --- |
| Título del libro (cubierta y lomo) | hasta 40 caracteres | Se reduce de 98 a 58 px. Más de ~100 caracteres ya no caben en tres líneas y puede invadir el adorno. |
| Autoría | hasta 35 caracteres | Se reduce hasta 16 px. Si es muy larga, puede salirse del ancho de la cubierta. |
| Título de capítulo | 2–6 palabras, hasta 45 caracteres | Se reduce de 56 a 40 px. Más de tres líneas (~140 caracteres) no cabe bien y quita sitio al texto. |
| Dedicatoria | 150–400 caracteres | Se reduce de 42 a 30 px. Por encima de ~800 caracteres (dos párrafos) no cabe y la app avisa. |
| Frase de contraportada | 80–250 caracteres | Se reduce de 46 a 31 px en un máximo de 9 líneas. Por encima de ~500 puede invadir la firma. |
| Firma | 1 o 2 líneas de hasta 35 caracteres | No se parte sola: una línea muy larga puede salirse. Usa dos líneas cortas. |

- La dedicatoria se valida al cargar: si no cabe, la app lo dice y señala `book.json`. La frase de contraportada se ajusta, pero si es muy larga puede invadir la firma; mantenla corta.

## 6. Ritmo: cómo se reparte la historia

- **Una escena o una idea por página.** El lector pasa la página con la mano; dale un buen sitio para hacerlo.
- **Página de apertura de capítulo:** corta (400–700 caracteres), para que el título respire.
- **Páginas siguientes:** 600–900 caracteres, en tres o cuatro párrafos.
- **Citas e imágenes:** úsalas como pausas. Una cita cada dos o tres páginas funciona mejor que una en cada página.
- **Final de página:** termina en punto. Evita dejar una sola línea de un párrafo para la página siguiente.
- **Una página corta no es un error.** A veces una sola frase de despedida es lo que pide el momento.
- **Palabras largas:** la app las parte sin guion si no caben. Mejor evita palabras de más de 20 letras seguidas.
- **Mayúsculas:** ocupan más. Resérvalas para títulos cortos.
- **Acentos, ñ y signos:** no hay problema; el archivo se lee en UTF-8.

## 7. Cómo comprobarlo

1. Ejecuta `npm run dev` y abre la dirección que indica la terminal.
2. Elige una mirada, abre el libro y revisa **cada pliego**: texto, citas, fotos, cambios de capítulo y de parte (portadilla incluida).
3. Repite con la otra mirada.
4. Estrecha la ventana o usa el móvil: en pantallas pequeñas se ve una página a la vez.
5. Si la app avisa de que una página no cabe, busca el capítulo y la página que indica y divide el texto con `---` en una pausa natural.
6. Antes de regalar, busca en `book.json` y en las dos historias los textos entre corchetes (`[`), `Tu nombre` y las rutas de ejemplo que no correspondan a tus fotos, y sustitúyelos.

No hace falta que cambies React ni el CSS para escribir la historia. Si editas el código, `npm run test` valida las dos plantillas y `npm run build` comprueba que todo compila.

## 8. Lista final antes de regalar

- [ ] `hombre.md` y `mujer.md` tienen la historia real, sin textos entre corchetes.
- [ ] `book.json` tiene el título, la autoría, la dedicatoria y la firma reales.
- [ ] Cada capítulo empieza por `#` y, si hay partes, cada parte por `##`; todos los capítulos tienen al menos una página.
- [ ] Ninguna página supera la franja cómoda de caracteres.
- [ ] Cada cita ocupa sola su página y lleva su atribución con raya (`—`).
- [ ] Cada imagen ocupa sola su página, la ruta existe en `public/images/` y el pie tiene una o dos líneas.
- [ ] Las dos miradas se han abierto y revisado en el navegador.
- [ ] Se ha probado en una ventana estrecha o en el móvil.
- [ ] La música (`ambient.mp3`, `ambient-verde.mp3`) y el sonido de página (`page-turn.mp3`) están en `public/audio/`.
- [ ] El proyecto se ha publicado con los cambios.
