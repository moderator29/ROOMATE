/**
 * Walking over to a roommate, as the walk up to a thing.
 *
 * A roommate moves, so the walk is planned to where he stands and planned
 * again when he has gone somewhere else. Pure: `localGame` drives it.
 */

import type { CharacterId, InteriorObjectDef } from '@roomate/content';
import type { Point } from '@roomate/sim';

/** Near enough to talk without standing on his feet, in metres. */
const CLOSE_METRES = 1.4;
/** How far he may wander before the way to him is worked out again. */
const MOVED_METRES = 0.8;

/** The roommate as somewhere to walk to. */
export function mateAsPlace(id: CharacterId, at: Point): InteriorObjectDef {
  return {
    id: `mate-${id}`,
    kind: 'stool',
    room: '',
    x: at.x,
    z: at.z,
    width: 0.5,
    depth: 0.5,
    height: 1.6,
    rotation: 0,
    solid: false,
  };
}

const apart = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.z - b.z);

/** What the next step of the visit is. */
export function visitStep(me: Point, mate: Point, headingFor: Point): 'there' | 'replan' | 'walk' {
  if (apart(me, mate) <= CLOSE_METRES) return 'there';
  return apart(mate, headingFor) > MOVED_METRES ? 'replan' : 'walk';
}
