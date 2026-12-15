import type { Howl as HowlSound, HowlerGlobal } from 'howler';
import { assetUrl } from './assets';

const AMBIENT_VOLUME = 0.2;
const TURN_VOLUME = 0.4;
const FADE_IN_MS = 2600;
const CROSSFADE_MS = 1400;

type Track = 'wine' | 'green';

let sounds: Record<Track, HowlSound | null> = { wine: null, green: null };
let requested: Record<Track, boolean> = { wine: false, green: false };
const stopTimers: Record<Track, number | null> = { wine: null, green: null };
let turn: HowlSound | null = null;
let howler: HowlerGlobal | null = null;
let muted = false;
let unlocked = false;
let current: Track = 'wine';
let unlockPromise: Promise<void> | null = null;

function clearStopTimer(track: Track): void {
  const timer = stopTimers[track];
  if (timer !== null) {
    window.clearTimeout(timer);
    stopTimers[track] = null;
  }
}

function fadeIn(track: Track, duration: number): void {
  const sound = sounds[track];
  if (!sound) return;
  clearStopTimer(track);
  if (!requested[track] || !sound.playing()) {
    requested[track] = true;
    sound.volume(0);
    sound.play();
    sound.fade(0, AMBIENT_VOLUME, duration);
    return;
  }
  sound.fade(sound.volume(), AMBIENT_VOLUME, duration);
}

function fadeOut(track: Track, duration: number): void {
  const sound = sounds[track];
  if (!sound) return;
  clearStopTimer(track);
  if (!sound.playing()) {
    requested[track] = false;
    return;
  }
  if (duration <= 0) {
    requested[track] = false;
    sound.stop();
    return;
  }
  sound.fade(sound.volume(), 0, duration);
  stopTimers[track] = window.setTimeout(() => {
    stopTimers[track] = null;
    requested[track] = false;
    sound.stop();
  }, duration + 50);
}

function applyAmbient(duration: number): void {
  if (muted || !unlocked) return;
  (['wine', 'green'] as const).forEach((track) => {
    if (track === current) fadeIn(track, duration);
    else fadeOut(track, duration);
  });
}

function ensureCurrentAudible(): void {
  if (muted || !unlocked) return;
  const sound = sounds[current];
  if (sound && (!requested[current] || !sound.playing())) applyAmbient(FADE_IN_MS);
}

/** Carga Howler y los sonidos solo cuando el lector interactúa por
 *  primera vez, para no descargar audio si nunca llega a abrir el libro. */
async function ensureAudio(): Promise<void> {
  if (unlockPromise) return unlockPromise;

  unlockPromise = (async () => {
    try {
      const mod = await import('howler');
      howler = mod.Howler;
      howler.mute(muted);

      const makeAmbient = (file: string, track: Track): HowlSound =>
        new mod.Howl({
          src: [assetUrl(`/audio/${file}`)],
          loop: true,
          volume: 0,
          preload: true,
          onloaderror: () => console.warn(`No se encontró el audio ambiental (${file}).`),
          onplayerror: () => {
            // El navegador puede bloquear el primer intento; se reintenta en el
            // siguiente gesto (pasar una página o cambiar el silencio).
            requested[track] = false;
          },
        });

      sounds = {
        wine: makeAmbient('ambient.mp3', 'wine'),
        green: makeAmbient('ambient-verde.mp3', 'green'),
      };
      turn = new mod.Howl({
        src: [assetUrl('/audio/page-turn.mp3')],
        // El codificador MP3 añade ~25 ms de silencio; el sprite arranca ahí
        // para que el roce dure 200 ms exactos y termine en silencio.
        sprite: { turn: [25, 200] },
        volume: TURN_VOLUME,
        preload: true,
        onloaderror: () => console.warn('No se encontró el sonido de la página.'),
      });
      unlocked = true;
    } catch (error) {
      console.warn('El audio no está disponible; el libro sigue funcionando.', error);
      unlockPromise = null;
    }
  })();

  return unlockPromise;
}

export async function unlockAudio(nextMuted: boolean): Promise<void> {
  muted = nextMuted;
  howler?.mute(muted);
  await ensureAudio();
  if (!muted) applyAmbient(FADE_IN_MS);
}

export function setAudioMuted(next: boolean): void {
  muted = next;
  howler?.mute(next);
  if (!next) applyAmbient(FADE_IN_MS);
}

/** Cambia el ambiente según la parte visible: vino en Parte I y cierre, verde
 *  en Parte II, con un crossfade para no cortar el pulso de la música. */
export function setAmbientPart(green: boolean): void {
  const track: Track = green ? 'green' : 'wine';
  if (track === current) return;
  current = track;
  applyAmbient(CROSSFADE_MS);
}

export function playPageTurn(): void {
  if (muted) return;
  void ensureAudio().then(() => {
    if (muted) return;
    ensureCurrentAudible();
    if (turn) {
      turn.stop();
      turn.play('turn');
    }
  });
}
