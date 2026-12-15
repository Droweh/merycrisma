import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const DIST = 'dist';
const KIB = 1024;

if (!existsSync(join(DIST, 'index.html'))) {
  console.error('No hay dist/index.html. Ejecuta "npm run build" antes de "npm run test:budgets".');
  process.exit(1);
}

const failures = [];
let checks = 0;

function check(label, bytes, limitKiB) {
  checks += 1;
  const limit = limitKiB * KIB;
  const ok = bytes <= limit;
  if (!ok) failures.push(`${label}: ${kib(bytes)} supera ${limitKiB} KiB`);
  const state = ok ? 'OK   ' : 'FALLO';
  console.log(`  ${state} ${label.padEnd(42)} ${kib(bytes).padStart(10)} / ${String(limitKiB).padStart(5)} KiB`);
}

function kib(bytes) {
  return `${(bytes / KIB).toFixed(1)} KiB`;
}

function gzip(file) {
  return gzipSync(readFileSync(file), { level: 9 }).length;
}

function raw(file) {
  return statSync(file).size;
}

function filesIn(directory, extension) {
  const full = join(DIST, directory);
  if (!existsSync(full)) return [];
  return readdirSync(full)
    .filter((name) => name.endsWith(extension))
    .sort()
    .map((name) => ({ name, path: join(full, name) }));
}

function assetPath(url) {
  const marker = 'assets/';
  const index = url.indexOf(marker);
  if (index < 0) throw new Error(`No se reconoce la ruta del recurso: ${url}`);
  return join(DIST, url.slice(index));
}

const html = readFileSync(join(DIST, 'index.html'), 'utf8');
const entryScripts = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map((match) => match[1]);
const preloads = [...html.matchAll(/<link[^>]+rel="modulepreload"[^>]+href="([^"]+)"/g)].map(
  (match) => match[1],
);
const stylesheets = [...html.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"/g)].map(
  (match) => match[1],
);

if (entryScripts.length === 0 || stylesheets.length === 0) {
  console.error('dist/index.html no referencia el JS o el CSS de entrada.');
  process.exit(1);
}

const initialScripts = [...new Set([...entryScripts, ...preloads])].map((url) => ({
  url,
  path: assetPath(url),
}));
const initialNames = new Set(initialScripts.map((script) => script.path));
const allScripts = readdirSync(join(DIST, 'assets'))
  .filter((name) => name.endsWith('.js'))
  .map((name) => join(DIST, 'assets', name));
const lazyScripts = allScripts
  .filter((file) => !initialNames.has(file))
  .map((file) => ({ file, gzip: gzip(file), raw: raw(file) }));

const howler = lazyScripts.find((entry) => entry.file.includes('howler-'));
if (!howler) throw new Error('No se encontró el chunk diferido de Howler.');
const folioChunks = lazyScripts
  .filter((entry) => entry !== howler)
  .sort((a, b) => b.raw - a.raw);
if (folioChunks.length === 0) throw new Error('No se encontró el chunk diferido de postext-folio.');
const folio = folioChunks[0];

console.log('Presupuestos de dist/');
check(
  'JS inicial (gzip)',
  initialScripts.reduce((sum, script) => sum + gzip(script.path), 0),
  110,
);
check(
  'CSS inicial (gzip)',
  stylesheets.reduce((sum, url) => sum + gzip(assetPath(url)), 0),
  8,
);
check('Chunk visor postext-folio (gzip)', folio.gzip, 850);
check('Chunk visor postext-folio (sin comprimir)', folio.raw, 2304);
for (const chunk of folioChunks.slice(1)) {
  check(`Chunk extra ${chunk.file.split(/[\\/]/).pop()} (gzip)`, chunk.gzip, 60);
}
check('Chunk diferido Howler (gzip)', howler.gzip, 15);

const wasm = filesIn('assets', '.wasm');
if (wasm.length === 0) throw new Error('No se encontró el WASM de HarfBuzz en dist/assets.');
check('WASM HarfBuzz (gzip)', wasm.reduce((sum, file) => sum + gzip(file.path), 0), 200);
check('WASM HarfBuzz (sin comprimir)', wasm.reduce((sum, file) => sum + raw(file.path), 0), 450);

const fonts = filesIn('fonts', '.woff2');
if (fonts.length === 0) throw new Error('No se encontraron fuentes en dist/fonts.');
check('Fuentes woff2', fonts.reduce((sum, file) => sum + raw(file.path), 0), 65);

const audio = filesIn('audio', '.mp3');
const ambient = audio.find((file) => file.name === 'ambient.mp3');
const ambientGreen = audio.find((file) => file.name === 'ambient-verde.mp3');
const pageTurn = audio.find((file) => file.name === 'page-turn.mp3');
if (!ambient || !ambientGreen || !pageTurn) {
  throw new Error('Faltan ambient.mp3, ambient-verde.mp3 o page-turn.mp3 en dist/audio.');
}
check('Audio ambiental', raw(ambient.path), 390);
check('Audio ambiental verde', raw(ambientGreen.path), 390);
check('Sonido de página', raw(pageTurn.path), 20);
check('Audio total', audio.reduce((sum, file) => sum + raw(file.path), 0), 800);

const images = readdirSync(join(DIST, 'images')).map((name) => ({
  name,
  path: join(DIST, 'images', name),
}));
if (images.length === 0) throw new Error('No hay imágenes en dist/images.');
for (const image of images) {
  const isVector = image.name.endsWith('.svg');
  check(`Imagen ${image.name}`, raw(image.path), isVector ? 16 : 180);
}
check('Imágenes total', images.reduce((sum, file) => sum + raw(file.path), 0), 200);

if (failures.length > 0) {
  console.error(`\n${failures.length} presupuesto(s) incumplido(s):`);
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}
console.log(`\n${checks} presupuestos OK.`);
