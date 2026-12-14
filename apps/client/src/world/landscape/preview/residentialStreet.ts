/**
 * A residential street in the image-2 style, laid out as data and planted
 * entirely through the placement API: the proof that the library's rules
 * can dress the five showcase homes' surroundings (Lane 26 and Lane 10), and
 * the frame the library is judged in beside `ref-modern-duplex-street.jpg`,
 * `ref-curved-villas-street-dusk.jpg` and `ref-villa-pergola-terrace-pool.jpg`.
 *
 * The houses here are stand-in massing for the harness only (Lane 10 owns
 * the real kit); everything that grows is the library's.
 */

import type { ClimateBand } from '@roomate/content';
import {
  hedgeAlong,
  lawn,
  plantAlong,
  plantSlot,
  plantersAt,
  poolPlanting,
  vergeAlong,
  type Keepouts,
  type LawnRecord,
  type PlantRecord,
} from '@roomate/world';
import type { Bounds } from '@roomate/world';

export interface StreetHouse {
  readonly id: string;
  readonly footprint: Bounds;
  readonly door: { readonly x: number; readonly z: number };
  readonly drive: Bounds;
  /** North side of the road (+z) or south. */
  readonly north: boolean;
  readonly storeys: number;
  /** A terrace over the garage, with its planters. */
  readonly terrace: Bounds;
}

export interface ResidentialStreet {
  readonly road: Bounds;
  readonly kerbs: readonly Bounds[];
  readonly pavements: readonly Bounds[];
  readonly verges: readonly Bounds[];
  readonly houses: readonly StreetHouse[];
  readonly pool: Bounds;
  readonly plants: readonly PlantRecord[];
  readonly lawns: readonly LawnRecord[];
  readonly keepouts: Keepouts;
}

/** Metres across the street, from the road's centre line outward. */
const SECTION = {
  road: 3.6,
  kerb: 0.2,
  verge: 1.8,
  pavement: 1.7,
  garden: 7.5,
  houseDepth: 10,
  houseWidth: 12,
  plot: 22,
} as const;

const span = (from: number, to: number): readonly [number, number] => [
  Math.min(from, to),
  Math.max(from, to),
];

export function residentialStreet(band: ClimateBand): ResidentialStreet {
  const road: Bounds = { minX: -90, maxX: 90, minZ: -SECTION.road, maxZ: SECTION.road };
  const sides = [1, -1] as const;
  const edge = (side: 1 | -1, from: number, to: number): Bounds => {
    const [a, b] = span(side * from, side * to);
    return { minX: -90, maxX: 90, minZ: a, maxZ: b };
  };
  const kerbAt = SECTION.road;
  const vergeAt = kerbAt + SECTION.kerb;
  const pavementAt = vergeAt + SECTION.verge;
  const gardenAt = pavementAt + SECTION.pavement;
  const houseAt = gardenAt + SECTION.garden;

  const kerbs = sides.map((side) => edge(side, kerbAt, vergeAt));
  const verges = sides.map((side) => edge(side, vergeAt, pavementAt));
  const pavements = sides.map((side) => edge(side, pavementAt, gardenAt));

  const houses: StreetHouse[] = [];
  for (const side of sides) {
    for (let i = -3; i <= 3; i += 1) {
      const cx = i * SECTION.plot + (side === 1 ? 0 : SECTION.plot / 2);
      const [z0, z1] = span(side * houseAt, side * (houseAt + SECTION.houseDepth));
      const footprint: Bounds = {
        minX: cx - SECTION.houseWidth / 2,
        maxX: cx + SECTION.houseWidth / 2,
        minZ: z0,
        maxZ: z1,
      };
      const driveX = cx + SECTION.houseWidth / 2 - 2.2;
      const [d0, d1] = span(side * gardenAt, side * houseAt);
      const [p0, p1] = span(side * vergeAt, side * gardenAt);
      houses.push({
        id: `house-${side === 1 ? 'n' : 's'}${i + 3}`,
        footprint,
        door: { x: cx - 2.5, z: side * (houseAt - 0.4) },
        /* The driveway runs from the house over the pavement and the verge
           to a dropped kerb: nothing grows on any of it. */
        drive: {
          minX: driveX - 1.8,
          maxX: driveX + 1.8,
          minZ: Math.min(d0, p0),
          maxZ: Math.max(d1, p1),
        },
        north: side === 1,
        storeys: 2 + ((i + 5) % 3 === 0 ? 1 : 0),
        terrace: { minX: driveX - 2.2, maxX: driveX + 2.2, minZ: z0, maxZ: z1 },
      });
    }
  }

  /* A pool in the side garden of the house nearest the camera on the north. */
  const pool: Bounds = { minX: -58, maxX: -52, minZ: houseAt + 1, maxZ: houseAt + 8.5 };

  const keepouts: Keepouts = {
    roads: [road, ...kerbs],
    footprints: [...houses.map((house) => house.footprint), pool],
    doors: houses.map((house) => house.door),
    /* Paths to each door, the drives and the pavements are walked on. */
    openings: [
      ...pavements,
      ...houses.map((house) => house.drive),
      ...houses.map((house): Bounds => {
        const [a, b] = span(house.door.z, house.north ? gardenAt : -gardenAt);
        return { minX: house.door.x - 0.8, maxX: house.door.x + 0.8, minZ: a, maxZ: b };
      }),
    ],
  };

  const plants: PlantRecord[] = [];
  const lawns: LawnRecord[] = [];
  for (const side of sides) {
    const s = side === 1 ? 'n' : 's';
    const line = side * (vergeAt + SECTION.verge / 2);
    /* Street trees in the verge, a little under ten metres apart. */
    plants.push(
      ...plantAlong(
        { id: `street-${s}`, band, setting: 'residential', keepouts },
        { x: -88, z: line },
        { x: 88, z: line },
        {
          spacing: 9.5,
        },
      ),
    );
    /* Verge grasses and flowering shrubs between them. */
    plants.push(
      ...vergeAlong(
        { id: `verge-${s}`, band, setting: 'verge', keepouts },
        { x: -88, z: line },
        { x: 88, z: line },
        1.2,
      ).filter(
        (record) =>
          !plants.some(
            (tree) =>
              tree.container === undefined &&
              Math.hypot(tree.x - record.x, tree.z - record.z) < 1.6,
          ),
      ),
    );
    /* The front boundary: a clipped hedge along the back of the pavement,
       broken for every drive and every path. */
    const boundary = side * (gardenAt + 0.55);
    plants.push(
      ...hedgeAlong(
        { id: `boundary-${s}`, band, setting: 'front-garden', keepouts },
        { x: -88, z: boundary },
        { x: 88, z: boundary },
      ),
    );
  }
  for (const side of sides) {
    const [a, b] = span(side * (gardenAt + 1.1), side * (houseAt + SECTION.houseDepth + 8));
    lawns.push(
      lawn(`gardens-${side === 1 ? 'n' : 's'}`, { minX: -90, maxX: 90, minZ: a, maxZ: b }),
    );
    lawns.push(lawn(`verge-${side === 1 ? 'n' : 's'}`, verges[side === 1 ? 0 : 1] ?? road));
  }
  for (const house of houses) {
    const side = house.north ? 1 : -1;
    const [g0, g1] = span(side * (gardenAt + 1.1), side * houseAt);
    const garden: Bounds = {
      minX: house.footprint.minX - 3.2,
      maxX: house.footprint.maxX + 3.2,
      minZ: g0,
      maxZ: g1,
    };
    /* One or two young trees in the front garden, and a bed under the windows. */
    plants.push(
      /* Two garden trees on the garden's centre line, evenly spaced: a
         neat street, as the founder asked, not a random scatter. */
      ...plantAlong(
        { id: `${house.id}-tree`, band, setting: 'front-garden', keepouts },
        { x: garden.minX, z: (garden.minZ + garden.maxZ) / 2 },
        { x: garden.maxX, z: (garden.minZ + garden.maxZ) / 2 },
        { spacing: 8 },
      ),
    );
    const bedZ = side * (houseAt - 0.9);
    plants.push(
      ...vergeAlong(
        { id: `${house.id}-bed`, band, setting: 'front-garden', keepouts },
        { x: house.footprint.minX + 0.5, z: bedZ },
        { x: house.footprint.maxX - 4.5, z: bedZ },
        0.9,
      ),
    );
    /* Planters on the terrace over the garage, and a balcony box. */
    const terraceY = 3.1;
    const tz = side * (houseAt + 0.6);
    plants.push(
      ...plantersAt({ id: `${house.id}-terrace`, band, setting: 'roof-terrace', keepouts }, [
        { x: house.terrace.minX + 0.6, z: tz, y: terraceY },
        { x: house.terrace.maxX - 0.6, z: tz, y: terraceY },
      ]),
    );
    plants.push(
      ...plantSlot(
        'pot',
        {
          id: `${house.id}-door-pot`,
          x: house.door.x + 1.4,
          z: house.door.z + side * 0.9,
          width: 0.6,
          depth: 0.6,
        },
        band,
        keepouts,
      ).plants,
    );
  }
  plants.push(
    ...poolPlanting(
      { id: 'pool', band, setting: 'pool', keepouts },
      pool,
      ['minX', 'maxX', 'maxZ'],
      1.3,
    ),
  );

  return { road, kerbs, pavements, verges, houses, pool, plants, lawns, keepouts };
}
