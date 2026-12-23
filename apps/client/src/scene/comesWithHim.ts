/**
 * Whether a roommate is waited for at the door: whoever stands beside him as
 * it opens. The rest come after it, out of his sight.
 */

import { OUT_WHEN_HE_COMES, type CharacterId } from '@roomate/content';

interface Spot {
  readonly x: number;
  readonly z: number;
}

export function comesWithHim(who: CharacterId, at: Spot, him: Spot): boolean {
  if (OUT_WHEN_HE_COMES.who.includes(who)) return false;
  return Math.hypot(at.x - him.x, at.z - him.z) <= OUT_WHEN_HE_COMES.besideM;
}
