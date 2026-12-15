import type { CSSProperties } from 'react';

interface TurnFxProps {
  forward: boolean;
}

interface Mote {
  x: number;
  y: number;
  dx: number;
  dy: number;
  delay: number;
  size: number;
}

const MOTES: readonly Mote[] = [
  { x: 46, y: 58, dx: -90, dy: -120, delay: 0, size: 5 },
  { x: 53, y: 60, dx: 80, dy: -140, delay: 40, size: 3.5 },
  { x: 49, y: 52, dx: -60, dy: -180, delay: 90, size: 4.5 },
  { x: 57, y: 48, dx: 120, dy: -90, delay: 10, size: 3 },
  { x: 42, y: 46, dx: -130, dy: -80, delay: 70, size: 4 },
  { x: 60, y: 62, dx: 60, dy: -160, delay: 120, size: 6 },
  { x: 39, y: 63, dx: -100, dy: -60, delay: 110, size: 3 },
  { x: 52, y: 42, dx: 30, dy: -190, delay: 30, size: 5 },
  { x: 45, y: 68, dx: -70, dy: -110, delay: 150, size: 3.5 },
  { x: 55, y: 70, dx: 100, dy: -110, delay: 80, size: 3 },
  { x: 48, y: 44, dx: -30, dy: -200, delay: 160, size: 4 },
  { x: 58, y: 52, dx: 140, dy: -70, delay: 20, size: 3.5 },
];

/** Acento decorativo del pase: una luz dorada y unas motas, sin tocar el
 *  canvas del libro. Se reinicia con la `key` que le pone App. */
export function TurnFx({ forward }: TurnFxProps) {
  return (
    <div className={`turn-fx ${forward ? 'is-forward' : 'is-back'}`} aria-hidden="true">
      <div className="turn-fx-sweep" />
      {MOTES.map((mote, index) => {
        const style = {
          '--x': `${mote.x}%`,
          '--y': `${mote.y}%`,
          '--dx': `${forward ? mote.dx : -mote.dx}px`,
          '--dy': `${mote.dy}px`,
          '--delay': `${mote.delay}ms`,
          '--size': `${mote.size}px`,
        } as CSSProperties;
        return <span key={index} className="turn-fx-mote" style={style} />;
      })}
    </div>
  );
}
