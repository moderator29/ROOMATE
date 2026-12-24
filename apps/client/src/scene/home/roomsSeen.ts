/**
 * Which rooms of a home with shut doors can be seen into, whichever way the
 * lens turns. `roomsInView` answers for one way of looking; asked four ways
 * round, it is every room some straight line reaches from the lens.
 */

import { AUTO_DOOR, type InteriorDef, type SightWay } from '@roomate/content';
import { leafAt, type Doorway } from '../autoDoors.ts';
import type { leafHung } from '../camera/doorLeaves.ts';
import type { FloorSpot } from '../leafClear.ts';
import { roomsInView, type Spot } from './roomsInView.ts';

const ROUND = [
  [0, 1],
  [1, 0],
  [0, -1],
  [-1, 0],
] as const;
/** Either side of straight ahead, in radians: a quarter turn and a little, so the four overlap. */
const HALF = Math.PI / 4 + 0.1;
/** The cosine of the turn under which a leaf is still shut. */
const SHUT = Math.cos(0.012);
/**
 * A door opens for whoever comes within `AUTO_DOOR.reach`. From this much
 * further off the room behind it is drawn already: nothing appears in a door,
 * it is there before the leaf has left its frame. Metres.
 */
const BEFOREHAND_M = 0.6;

/**
 * Whether a doorway hides what is behind it, and will the next moment too:
 * every leaf hangs in it, none has begun to turn, and nobody, the lens
 * included, is about to make it.
 */
export function isShut(door: Doorway, hung: typeof leafHung, about: Iterable<FloorSpot>): boolean {
  if (door.cut) return false;
  for (const { x, z } of about)
    if (Math.hypot(x - door.x, z - door.z) < AUTO_DOOR.reach + BEFOREHAND_M) return false;
  for (let index = 0; index < door.leaves; index += 1) {
    const box = hung(`${door.id}#${String(index)}`);
    if (box === undefined) return false;
    const { heading } = leafAt(door, index);
    if (box.cos * Math.cos(heading) + box.sin * Math.sin(heading) < SHUT) return false;
  }
  return true;
}

/** The rooms that can be seen into, or null where the lens stands in none of them. */
export function roomsSeen(
  { rooms }: Pick<InteriorDef, 'rooms'>,
  ways: readonly SightWay[],
  shut: (door: string) => boolean,
  eye: Spot,
  him: Spot,
): ReadonlySet<string> | null {
  const [x, z] = eye;
  if (!rooms.some((r) => x >= r.x[0] && x <= r.x[1] && z >= r.z[0] && z <= r.z[1])) return null;
  const through = ways.filter(({ door }) => door === null || !shut(door));
  return new Set(
    ROUND.flatMap((towards) => [...roomsInView(rooms, through, { eye, towards, half: HALF }, him)]),
  );
}
