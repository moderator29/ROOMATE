/**
 * Where the quarter's light comes from, as a list the ground can read.
 *
 * At night the road is lit by the place, not by the sky: every lamp and
 * bollard throws a pool, and every lamp, sign and lit shop base is doubled
 * in the wet road as a long streak. Both the pools and the streaks are
 * computed in the ground's shader from this one list, so there is no light
 * object in the scene for them and no extra draw call.
 */

import { Color, Vector3 } from 'three';
import {
  QUARTER_BUILDINGS,
  QUARTER_PROPS,
  VENUE_FRONTS,
  nightVenueById,
  quarterHeight,
  type Face,
  type QuarterBuilding,
} from '@roomate/content';

export interface LightSource {
  readonly at: Vector3;
  readonly colour: Color;
  /** Strength of the streak it leaves in the wet road. */
  readonly strength: number;
  /** Radius of the pool it throws on the ground, metres; zero for none. */
  readonly pool: number;
}

const LAMP_HEIGHT = 6.2;
const LAMP_REACH = 1.3;
const LAMP_COLOUR = new Color('#ffb46b');
const BOLLARD_COLOUR = new Color('#ffd7a0');

/** Where a lamp's head hangs: out over the road from its column. */
export function lampHead(lamp: { x: number; z: number; face: Face }): Vector3 {
  const reach: Record<Face, [number, number]> = {
    north: [0, -LAMP_REACH],
    south: [0, LAMP_REACH],
    east: [LAMP_REACH, 0],
    west: [-LAMP_REACH, 0],
  };
  const [dx, dz] = reach[lamp.face];
  return new Vector3(lamp.x + dx, LAMP_HEIGHT, lamp.z + dz);
}

/** A point just in front of a face, along it at `along`, at height `y`. */
export function frontPoint(
  building: QuarterBuilding,
  face: Face,
  along: number,
  y: number,
): Vector3 {
  const out = 0.4;
  switch (face) {
    case 'south':
      return new Vector3(along, y, building.z[1] + out);
    case 'north':
      return new Vector3(along, y, building.z[0] - out);
    case 'east':
      return new Vector3(building.x[1] + out, y, along);
    case 'west':
      return new Vector3(building.x[0] - out, y, along);
  }
}

function buildingById(id: string): QuarterBuilding | undefined {
  return QUARTER_BUILDINGS.find((building) => building.id === id);
}

/** The pools and the streaks, by night. */
export function nightSources(): readonly LightSource[] {
  const out: LightSource[] = [];
  for (const lamp of QUARTER_PROPS.lamps) {
    out.push({ at: lampHead(lamp), colour: LAMP_COLOUR, strength: 1.4, pool: 7.5 });
  }
  for (const bollard of QUARTER_PROPS.bollards) {
    out.push({
      at: new Vector3(bollard.x, 0.85, bollard.z),
      colour: BOLLARD_COLOUR,
      strength: 0.5,
      pool: 1.8,
    });
  }
  for (const front of VENUE_FRONTS) {
    const building = buildingById(front.buildingId);
    const venue = nightVenueById(front.venueId);
    if (building === undefined || venue === undefined) continue;
    const signY = front.onRoof === true ? quarterHeight(building.storeys) - 1 : 4.2;
    out.push({
      at: frontPoint(building, front.face, front.door, signY),
      colour: new Color(venue.palette.secondary),
      strength: 1.6,
      pool: front.onRoof === true ? 0 : 4.5,
    });
    out.push({
      at: frontPoint(building, front.face, front.door, 1.6),
      colour: new Color('#ffb066'),
      strength: 0.9,
      pool: 3.5,
    });
  }
  /* Each street face's wash, low on the wall, doubled in the road. */
  for (const building of QUARTER_BUILDINGS) {
    for (const face of building.street) {
      const [from, to] = face === 'south' || face === 'north' ? building.x : building.z;
      const steps = 2;
      for (let i = 0; i < steps; i += 1) {
        const along = from + ((i + 0.5) / steps) * (to - from);
        out.push({
          at: frontPoint(building, face, along, 6),
          colour: new Color(building.wash),
          strength: 0.55,
          pool: 0,
        });
      }
    }
  }
  return out;
}
