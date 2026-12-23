/**
 * The people of a place who stay where they are, as the crowd's renderer
 * takes them (`PlaceCrowdDef.together`): the staff at their posts and the
 * visitors where `crowdPlan.ts` put them, each as the raccoon he was cast as.
 */

import {
  CROWD_MODEL_IDS,
  strangerFor,
  type CharacterId,
  type CrowdModelId,
  type PlaceCrowdDef,
} from '@roomate/content';
import { makeCitizens, type CrowdPerson } from '@roomate/sim';
import { placeVisitors } from './crowdPlan.ts';

const DEG = Math.PI / 180;
/** They live nowhere: a citizen is made only for a build of his own. */
const GROUND = {
  ways: [],
  stations: [{ id: 'home', kind: 'home' as const, x: 0, z: 0, facing: 0, way: 0, at: 0 }],
};

export interface Regulars {
  readonly people: readonly CrowdPerson[];
  /** Who each of them is drawn as. */
  readonly models: ReadonlyMap<string, CrowdModelId>;
}

interface Place {
  readonly id: string;
  readonly model: CharacterId;
  readonly x: number;
  readonly z: number;
  readonly facing: number;
  readonly busy: boolean;
  readonly seatY: number | null;
  readonly floorY?: number | undefined;
}

export function regularsOf(crowd: PlaceCrowdDef, player: CharacterId): Regulars {
  const places: readonly Place[] = [
    ...crowd.posted.map((post) => ({ ...post, seatY: null })),
    ...placeVisitors(crowd).map((placed): Place => {
      const { id, model, busy = false } = placed.visitor;
      return placed.kind === 'seat'
        ? { ...placed.anchor, id, model, busy, seatY: placed.anchor.surfaceY }
        : { id, model, busy, x: placed.x, z: placed.z, facing: placed.facing, seatY: null };
    }),
  ];
  const builds = makeCitizens(crowd.interior.id, GROUND, places.length);
  const models = new Map<string, CrowdModelId>();
  const people = places.flatMap((place, index): CrowdPerson[] => {
    const look = builds[index]?.look;
    const model = CROWD_MODEL_IDS.find((id) => id === strangerFor(place.model, player));
    if (look === undefined || model === undefined) return [];
    models.set(place.id, model);
    return [
      {
        id: place.id,
        index,
        tier: 'middle',
        x: place.x,
        z: place.z,
        facing: place.facing * DEG,
        speed: 0,
        activity: place.seatY === null ? 'standing' : 'sitting',
        look,
        workwear: null,
        seatY: place.seatY,
        reason: place.seatY !== null ? null : place.busy ? 'checking' : 'waiting',
        ...(place.floorY === undefined ? {} : { floorY: place.floorY }),
      },
    ];
  });
  return { people, models };
}
