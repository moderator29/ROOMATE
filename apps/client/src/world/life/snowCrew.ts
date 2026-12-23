/**
 * Clearing the steps when it snows (`SNOW_CREW`): a raccoon in hi-vis out
 * in front of some of the shop, cafe and market doors, brushing the snow
 * off the step, turned along the pavement. Which doors is seeded by the
 * district, so the same shops are cleared every time; only the ones near
 * the player are handed to the renderer.
 */

import { SNOW_CREW } from '@roomate/content';
import {
  createRng,
  makeCitizens,
  nextRandom,
  outOfBlocks,
  seedFromString,
  type CrowdGround,
  type CrowdPerson,
} from '@roomate/sim';

const CLEARED_KINDS = new Set(['cafe', 'browse', 'market', 'errand']);

export interface SnowCrew {
  /** Everybody on the crew: the crowd's spare instances. */
  readonly capacity: number;
  /** The workers near `viewer`, written into `out` (cleared first). */
  near(viewer: { readonly x: number; readonly z: number }, out: CrowdPerson[]): void;
}

/** The two neighbours over one heap, face to face, brooms going (`SNOW_CREW.feud`). */
function feud(seed: string, ground: CrowdGround): readonly CrowdPerson[] {
  const { x, z, reachM, turn } = SNOW_CREW.feud;
  const looks = makeCitizens(`${seed}:snow-feud`, ground, 2);
  return looks.map(({ look }, i): CrowdPerson => {
    const side = i === 0 ? 1 : -1;
    const dx = side * reachM * Math.cos(turn);
    const dz = -side * reachM * Math.sin(turn);
    return {
      id: `snow-feud:${String(i)}`,
      index: 31_000 + i,
      tier: 'middle',
      x: x + dx,
      z: z + dz,
      facing: Math.atan2(-dx, -dz),
      speed: 0,
      activity: 'standing',
      look,
      workwear: null,
      seatY: null,
      reason: null,
      carry: 'sweeping',
    };
  });
}

export function createSnowCrew(seed: string, ground: CrowdGround): SnowCrew {
  const doors = ground.stations.filter(
    (station) =>
      CLEARED_KINDS.has(station.kind) &&
      nextRandom(createRng(seedFromString(`${seed}:snow:${station.id}`))).value <
        SNOW_CREW.doorShare,
  );
  const looks = makeCitizens(`${seed}:snow-crew`, ground, Math.max(1, doors.length));
  const crew: CrowdPerson[] = doors.flatMap((door, i) => {
    const look = looks[i]?.look;
    if (look === undefined) return [];
    /* A door's facing looks back at the building: out from it is the other way. */
    const at = outOfBlocks(
      ground.blocks,
      door.x - Math.sin(door.facing) * SNOW_CREW.doorStepM,
      door.z - Math.cos(door.facing) * SNOW_CREW.doorStepM,
    );
    const person: CrowdPerson = {
      id: `snow-crew:${door.id}`,
      index: 30_000 + i,
      tier: 'middle',
      x: at.x,
      z: at.z,
      facing: door.facing + Math.PI / 2,
      speed: 0,
      activity: 'standing',
      look,
      workwear: SNOW_CREW.workwear,
      seatY: null,
      reason: null,
      carry: 'sweeping',
    };
    return [person];
  });
  crew.push(...feud(seed, ground));
  return {
    capacity: crew.length,
    near(viewer, out) {
      out.length = 0;
      for (const person of crew) {
        if (Math.hypot(person.x - viewer.x, person.z - viewer.z) <= SNOW_CREW.drawWithinM) {
          out.push(person);
        }
      }
    },
  };
}
