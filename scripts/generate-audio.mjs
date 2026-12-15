// Genera los sonidos originales del libro. El audio no se versiona desde
// una grabación externa: así no hay licencias de terceros y se puede repetir.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Mp3Encoder } from '@breezystack/lamejs';

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(here, '..', 'public', 'audio');
const SR = 44100;

function encodeMp3(left, right, kbps = 128) {
  const count = left.length;
  const l = new Int16Array(count);
  const r = new Int16Array(count);
  for (let i = 0; i < count; i += 1) {
    l[i] = Math.max(-32768, Math.min(32767, Math.round((left[i] ?? 0) * 32767)));
    r[i] = Math.max(-32768, Math.min(32767, Math.round((right[i] ?? 0) * 32767)));
  }

  const encoder = new Mp3Encoder(2, SR, kbps);
  const chunks = [];
  const block = 1152;
  for (let offset = 0; offset < count; offset += block) {
    const data = encoder.encodeBuffer(l.subarray(offset, offset + block), r.subarray(offset, offset + block));
    if (data.length > 0) chunks.push(Buffer.from(data));
  }
  const tail = encoder.flush();
  if (tail.length > 0) chunks.push(Buffer.from(tail));
  return Buffer.concat(chunks);
}

function normalize(channels, peak = 0.8) {
  let max = 0;
  for (const channel of channels) {
    for (let i = 0; i < channel.length; i += 1) max = Math.max(max, Math.abs(channel[i]));
  }
  if (max === 0) return;
  const gain = peak / max;
  for (const channel of channels) {
    for (let i = 0; i < channel.length; i += 1) channel[i] *= gain;
  }
}

function makeRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function ambientTrack({ pad, notes, timbre }) {
  const seconds = 24;
  const count = Math.floor(SR * seconds);
  const left = new Float32Array(count);
  const right = new Float32Array(count);
  const randomLeft = makeRandom(0xa11ce);
  const randomRight = makeRandom(0xb0b1e);
  const noteStep = 1.5;

  let lpLeft = 0;
  let lpRight = 0;

  for (let i = 0; i < count; i += 1) {
    const t = i / SR;
    const lfo = 0.86 + 0.14 * Math.sin(2 * Math.PI * 0.055 * t);

    for (const [freq, gain] of pad) {
      left[i] += gain * lfo * Math.sin(2 * Math.PI * freq * t + 0.35 * Math.sin(2 * Math.PI * 0.07 * t));
      right[i] += gain * lfo * Math.sin(2 * Math.PI * freq * 1.0016 * t + 0.9);
    }

    for (let n = 0; n < notes.length; n += 1) {
      const noteStart = n * noteStep;
      const local = t - noteStart;
      if (local < 0 || local > 3.4) continue;
      const attack = 1 - Math.exp(-local * 45);
      const decay = Math.exp(-local * 1.55);
      const envelope = attack * decay;
      const freq = notes[n];
      const pan = n % 2 === 0 ? 0.62 : 0.38;
      const value = timbre(freq, local) * envelope * 0.05;
      left[i] += value * (1.15 - pan);
      right[i] += value * (0.45 + pan);
    }

    const whiteLeft = randomLeft() * 2 - 1;
    const whiteRight = randomRight() * 2 - 1;
    lpLeft = lpLeft * 0.995 + whiteLeft * 0.005;
    lpRight = lpRight * 0.995 + whiteRight * 0.005;
    left[i] += lpLeft * 0.11;
    right[i] += lpRight * 0.11;

    // Entrada y salida suaves para que el bucle no chasquee.
    const fade = Math.min(1, t / 2.2, (seconds - t) / 2.2);
    left[i] *= fade;
    right[i] *= fade;
  }

  normalize([left, right], 0.78);
  return encodeMp3(left, right, 128);
}

// Parte I (vino): la armonía y el timbre originales.
const WINE_AMBIENT = {
  pad: [
    [110, 0.05],
    [164.81, 0.034],
    [220, 0.028],
    [261.63, 0.02],
  ],
  notes: [220, 329.63, 392, 261.63, 440, 329.63, 246.94, 392, 220, 261.63, 329.63, 440, 392, 246.94, 220, 261.63],
  timbre: (freq, local) =>
    Math.sin(2 * Math.PI * freq * local) +
    0.32 * Math.sin(2 * Math.PI * freq * 2.01 * local) +
    0.12 * Math.sin(2 * Math.PI * freq * 3.99 * local),
};

// Parte II (verde): mismo bucle, pulso, envolvente y volumen; armonía y timbre
// distintos (Re mayor, con armónicos pares más suaves).
const GREEN_AMBIENT = {
  pad: [
    [146.83, 0.05],
    [220, 0.034],
    [293.66, 0.028],
    [369.99, 0.02],
  ],
  notes: [293.66, 369.99, 440, 329.63, 392, 493.88, 293.66, 369.99, 440, 329.63, 293.66, 392, 369.99, 440, 493.88, 329.63],
  timbre: (freq, local) =>
    Math.sin(2 * Math.PI * freq * local) +
    0.18 * Math.sin(2 * Math.PI * freq * 2.002 * local + 0.6) +
    0.2 * Math.sin(2 * Math.PI * freq * 3 * local + 0.2) +
    0.06 * Math.sin(2 * Math.PI * freq * 4.01 * local),
};

function pageTurn() {
  // Una sola pasada de 0,20 s: el sprite de `audio.ts` corta en ese punto.
  const seconds = 0.2;
  const count = Math.floor(SR * seconds);
  const left = new Float32Array(count);
  const right = new Float32Array(count);
  const random = makeRandom(0x9a4e2c);
  let hp = 0;
  let previous = 0;

  for (let i = 0; i < count; i += 1) {
    const t = i / SR;
    const white = random() * 2 - 1;
    hp = 0.965 * (hp + white - previous);
    previous = white;

    const swish = Math.pow(Math.sin(Math.PI * Math.min(1, t / seconds)), 1.25);
    const crinkle =
      (0.35 + 0.65 * Math.abs(Math.sin(2 * Math.PI * 22 * t) * Math.sin(2 * Math.PI * 7.3 * t))) *
      swish;
    const paper = hp * crinkle * 0.55;

    const thump = Math.sin(2 * Math.PI * 82 * t) * Math.exp(-t * 17) * 0.13;
    const flutter = Math.sin(2 * Math.PI * 43 * t) * Math.exp(-t * 6) * 0.02;

    const sample = paper + thump + flutter;
    left[i] = sample;
    right[i] = sample * 0.9;
    if (i > 55) right[i] += paper * 0.1;
  }

  normalize([left, right], 0.58);
  return encodeMp3(left, right, 128);
}

fs.mkdirSync(outDir, { recursive: true });
const ambientData = ambientTrack(WINE_AMBIENT);
const greenData = ambientTrack(GREEN_AMBIENT);
const turnData = pageTurn();
fs.writeFileSync(path.join(outDir, 'ambient.mp3'), ambientData);
fs.writeFileSync(path.join(outDir, 'ambient-verde.mp3'), greenData);
fs.writeFileSync(path.join(outDir, 'page-turn.mp3'), turnData);
console.log(`ambient.mp3: ${(ambientData.length / 1024).toFixed(0)} KB`);
console.log(`ambient-verde.mp3: ${(greenData.length / 1024).toFixed(0)} KB`);
console.log(`page-turn.mp3: ${(turnData.length / 1024).toFixed(0)} KB`);
