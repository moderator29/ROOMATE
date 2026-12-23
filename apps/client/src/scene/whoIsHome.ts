/**
 * Which roommates can be seen by now. One whose body comes after the player
 * (`Roommates.tsx`) lives in the flat all the while, and until he is drawn
 * nothing on the floor may give away where he stands.
 */

import type { CharacterId } from '@roomate/content';

const toCome = new Set<CharacterId>();

/** Says somebody lives here and is not drawn yet. Returns what says he is, or has gone. */
export function stillToCome(who: CharacterId): () => void {
  toCome.add(who);
  return () => {
    toCome.delete(who);
  };
}

export function homeAndSeen(who: CharacterId): boolean {
  return !toCome.has(who);
}
