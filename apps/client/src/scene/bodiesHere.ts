/**
 * Where every raccoon drawn in the room is standing, for the doors.
 *
 * The doors used to ask only for the player and the household, so a guest, a
 * visitor, a staged neighbour or another player walked through a shut leaf.
 * Every `CharacterRig` says where it is each frame, so nobody can be missed.
 * Plain module state: written and read inside `useFrame`.
 */

export interface BodyHere {
  x: number;
  z: number;
  /** On a seat or in a bed: a leaf keeps off him, but he does not hold a door open. */
  resting: boolean;
  /** Rapping at a door: it stays shut until he has finished. */
  knocking: boolean;
}

const here = new Set<BodyHere>();

/** Adds one body, which its owner then moves; the answer takes it away again. */
export function bodyHere(body: BodyHere): () => void {
  here.add(body);
  return () => {
    here.delete(body);
  };
}

export function bodiesHere(): ReadonlySet<BodyHere> {
  return here;
}
