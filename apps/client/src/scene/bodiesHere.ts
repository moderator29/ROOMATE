/**
 * Where every raccoon drawn in the room is standing, for the doors and for
 * each other.
 *
 * The doors used to ask only for the player and the household, so a guest, a
 * visitor, a staged neighbour or another player walked through a shut leaf.
 * Every `CharacterRig` says where it is each frame, so nobody can be missed.
 * Plain module state: written and read inside `useFrame`.
 */

import type { CharacterId } from '@roomate/content';

export interface BodyHere {
  /** Where he is drawn, his step `aside` included: never add it again. */
  x: number;
  z: number;
  /** The floor under his feet, in the world: a kerb, a step, a stage. */
  y: number;
  /** On a seat or in a bed: a leaf keeps off him, but he does not hold a door open. */
  resting: boolean;
  /** Rapping at a door: it stays shut until he has finished. */
  knocking: boolean;
  /** How the others see him, before anybody has stepped aside: see `MakeWay.tsx`. */
  readonly told: { x: number; z: number; facing: number; clip: string | null };
  readonly who: CharacterId;
  /** His own, however many of the same raccoon are in the room. */
  readonly id: string;
  /** He lives here and steps aside; somebody a scene has placed is only gone round. */
  readonly makesWay: boolean;
  /** The step aside he is drawn at, metres, and how fast he is taking it. */
  readonly aside: { x: number; z: number; speed: number };
}

let bodies = 0;

export function bodyAt(
  who: CharacterId,
  makesWay: boolean,
  { x, z, facing }: { readonly x: number; readonly z: number; readonly facing: number },
): BodyHere {
  bodies += 1;
  return {
    id: `${who}-${String(bodies)}`,
    x,
    z,
    y: 0,
    resting: false,
    knocking: false,
    told: { x, z, facing, clip: null },
    who,
    makesWay,
    aside: { x: 0, z: 0, speed: 0 },
  };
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
