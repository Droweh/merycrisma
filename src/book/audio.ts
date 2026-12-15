import type { Howl as HowlSound, HowlerGlobal } from 'howler';
import { assetUrl } from './assets';

const AMBIENT_VOLUME = 0.2;
const TURN_VOLUME = 0.4;

let ambient: HowlSound | null = null;
let turn: HowlSound | null = null;
let howler: HowlerGlobal | null = null;
let muted = false;
let unlocked = false;
let ambientStarted = false;
let unlockPromise: Promise<void> | null = null;

/** Carga Howler y los dos sonidos solo cuando el lector interactúa por
 *  primera vez, para no descargar audio si nunca llega a abrir el libro. */
async function ensureAudio(): Promise<void> {
  if (unlockPromise) return unlockPromise;

  unlockPromise = (async () => {
    try {
      const mod = await import('howler');
      howler = mod.Howler;
      howler.mute(muted);

      ambient = new mod.Howl({
        src: [assetUrl('/audio/ambient.mp3')],
        loop: true,
        volume: 0,
        preload: true,
        onloaderror: () => console.warn('No se encontró el audio ambiental.'),
        onplayerror: () => {
          // El navegador puede bloquear el primer intento; se reintenta en el
          // siguiente gesto (pasar una página o cambiar el silencio).
          ambientStarted = false;
        },
      });
      turn = new mod.Howl({
        src: [assetUrl('/audio/page-turn.mp3')],
        sprite: { turn: [0, 1000] },
        volume: TURN_VOLUME,
        preload: true,
        onloaderror: () => console.warn('No se encontró el sonido de la página.'),
      });
      unlocked = true;
      startAmbient();
    } catch (error) {
      console.warn('El audio no está disponible; el libro sigue funcionando.', error);
      unlockPromise = null;
    }
  })();

  return unlockPromise;
}

function startAmbient(): void {
  if (muted || !ambient || ambientStarted) return;
  ambientStarted = true;
  ambient.volume(0);
  ambient.play();
  ambient.fade(0, AMBIENT_VOLUME, 2600);
}

export async function unlockAudio(nextMuted: boolean): Promise<void> {
  muted = nextMuted;
  howler?.mute(muted);
  await ensureAudio();
  startAmbient();
}

export function setAudioMuted(next: boolean): void {
  muted = next;
  howler?.mute(next);
  if (!next && unlocked) startAmbient();
}

export function playPageTurn(): void {
  if (muted) return;
  void ensureAudio().then(() => {
    if (muted) return;
    startAmbient();
    if (turn) {
      turn.stop();
      turn.play('turn');
    }
  });
}
