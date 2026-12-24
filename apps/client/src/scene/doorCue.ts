/** What a door that opens by itself sounds like, quieter the further off it is. */

import { AUTO_DOOR } from '@roomate/content';
import { playSound } from '../audio/index.ts';
import type { Swing } from './autoDoors.ts';

/** The soft sound as a door starts to open and as it settles shut. */
export function doorCue(
  wasShut: boolean,
  swing: Swing,
  x: number,
  z: number,
  px: number,
  pz: number,
): void {
  if (wasShut && swing.open > 0) sound('doorOpen', x, z, px, pz);
  else if (!wasShut && swing.open === 0) sound('doorClose', x, z, px, pz);
}

function sound(id: 'doorOpen' | 'doorClose', x: number, z: number, px: number, pz: number): void {
  const far = Math.hypot(px - x, pz - z);
  if (far > AUTO_DOOR.hearWithin) return;
  playSound(id, { gain: AUTO_DOOR.gain * (1 - far / AUTO_DOOR.hearWithin) });
}
