/**
 * The buildings you know the city by, given the parts that
 * make each one itself from across the river.
 *
 * Most already stand in a district's own solids; what is here is what a plain
 * footprint cannot say (the terminal's vault, the clock in Meridian
 * Square), and the open places that stand outside a kit district: the
 * terminal, Glasswharf and the three homes on Fern Close. Sizes come from the
 * data those places are built from.
 */

import { QUAY_PLAN, RIVERSIDE_CENTRAL_SITE, STANDS, TAILWAY_STOPS } from '@roomate/content';
import { LANDSIDE } from '../../world/airport/buildings/landsidePlan.ts';
import { REGISTRY } from '../registry.ts';
import { boxOf, roundedBox } from './shapes.ts';
import type {
  CityPoint,
  DrawnArea,
  DrawnLandmark,
  DrawnRoad,
  DrawnSolid,
  DrawnTree,
} from './types.ts';

const CITY = 'mainland/riverside';

/** A place's own middle, in city metres. */
export function placeAt(id: string): CityPoint | null {
  const parts = id.split('/');
  let x = 0;
  let z = 0;
  for (let depth = 2; depth <= parts.length; depth += 1) {
    const place = REGISTRY.places.get(parts.slice(0, depth).join('/'));
    if (place === undefined) return null;
    x += place.position.x;
    z += place.position.z;
  }
  return { x, z };
}

type Part = Partial<DrawnSolid> &
  Pick<DrawnSolid, 'x' | 'z' | 'width' | 'depth' | 'height' | 'wall' | 'roof'>;

function part(group: string, k: number, district: string, given: Part): DrawnSolid {
  return {
    id: `${group}#${String(k)}`,
    group,
    place: null,
    district,
    out: 0,
    base: 0,
    floors: Math.max(1, Math.round(given.height / 3.4)),
    shape: 'box',
    face: 'stone',
    shop: null,
    state: 'open',
    rank: 'landmark',
    ...given,
  };
}

const parts = (group: string, district: string, list: readonly Part[]): readonly DrawnSolid[] =>
  list.map((given, k) => part(group, k, district, given));

/* ---------- Riverside International ---------- */

const AIRPORT = placeAt(`${CITY}/airport-edge`) ?? { x: 1400, z: 150 };
const TERMINAL = `${CITY}/airport-edge/terminal-block/riverside-international`;
const air = (x: number, z: number): CityPoint => ({ x: AIRPORT.x + x, z: AIRPORT.z + z });
const wing = (span: { readonly from: number; readonly to: number }): Part => ({
  ...air((span.from + span.to) / 2, (LANDSIDE.wingZ[0] + LANDSIDE.wingZ[1]) / 2 - 8),
  width: span.to - span.from,
  depth: LANDSIDE.wingZ[1] - LANDSIDE.wingZ[0],
  height: LANDSIDE.wingEaves,
  wall: '#a9d0e2',
  roof: '#eef3f6',
  face: 'glass',
  shape: 'barrel',
});

const AIRPORT_SOLIDS: readonly DrawnSolid[] = [
  ...parts('terminal', 'airport-edge', [
    {
      ...air(65, 20),
      width: 670,
      depth: 12,
      height: 8,
      wall: '#b7d6e4',
      roof: '#e6ecf0',
      face: 'glass',
    },
    wing(LANDSIDE.wings[0]),
    wing(LANDSIDE.wings[1]),
    {
      ...air(25, 32),
      width: 58,
      depth: 40,
      height: 20,
      wall: '#93c6dd',
      roof: '#ffffff',
      face: 'glass',
      shape: 'barrel',
      place: TERMINAL,
    },
  ]),
  ...parts('airport-parking', 'airport-edge', [
    {
      ...air(
        (LANDSIDE.garage.x0 + LANDSIDE.garage.x1) / 2,
        (LANDSIDE.garage.z0 + LANDSIDE.garage.z1) / 2,
      ),
      width: LANDSIDE.garage.x1 - LANDSIDE.garage.x0,
      depth: LANDSIDE.garage.z1 - LANDSIDE.garage.z0,
      height: LANDSIDE.garage.decks * LANDSIDE.garage.storey,
      wall: '#cfd3d6',
      roof: '#aeb6bd',
      rank: 'major',
    },
  ]),
  ...parts('control-tower', 'airport-edge', [
    {
      ...air(LANDSIDE.tower.x, LANDSIDE.tower.z),
      width: 9,
      depth: 9,
      height: LANDSIDE.tower.shaft,
      wall: '#e9ebec',
      roof: '#e9ebec',
      shape: 'drum',
    },
    {
      ...air(LANDSIDE.tower.x, LANDSIDE.tower.z),
      width: 19,
      depth: 19,
      base: LANDSIDE.tower.shaft,
      height: 7,
      wall: '#4f86a6',
      roof: '#f2f5f6',
      shape: 'drum',
      face: 'glass',
    },
  ]),
];

const RUNWAY_SHOWN = { fromX: -330, toX: 390 } as const;
const AIRPORT_AREAS: readonly DrawnArea[] = [
  {
    id: 'airport/apron',
    kind: 'apron',
    ring: roundedBox(
      { minX: AIRPORT.x - 330, maxX: AIRPORT.x + 390, minZ: AIRPORT.z - 160, maxZ: AIRPORT.z + 14 },
      18,
    ),
    state: 'open',
    district: 'airport-edge',
  },
  {
    id: 'airport/runway',
    kind: 'runway',
    ring: roundedBox(
      {
        minX: AIRPORT.x + RUNWAY_SHOWN.fromX - 30,
        maxX: AIRPORT.x + RUNWAY_SHOWN.toX + 20,
        minZ: AIRPORT.z - 333,
        maxZ: AIRPORT.z - 287,
      },
      4,
    ),
    state: 'open',
    district: 'airport-edge',
  },
  {
    id: 'airport/open-park',
    kind: 'yard',
    ring: roundedBox(
      {
        minX: AIRPORT.x + LANDSIDE.openPark.x0,
        maxX: AIRPORT.x + LANDSIDE.openPark.x1,
        minZ: AIRPORT.z + LANDSIDE.openPark.z0,
        maxZ: AIRPORT.z + LANDSIDE.openPark.z1,
      },
      5,
    ),
    state: 'open',
    district: 'airport-edge',
  },
];

const AIRPORT_ROAD: DrawnRoad = {
  id: 'airport/through-road',
  name: null,
  rank: 'main',
  points: [air(LANDSIDE.roadX[0], 68), air(300, 68)],
  width: LANDSIDE.throughRoad[1] - LANDSIDE.kerbRoad[0] - 8,
  pavement: 3,
  state: 'open',
  district: 'airport-edge',
  drivable: false,
};

/** Aircraft at their stands: parked, nose to the glass, as the airfield has them. */
export const PARKED_PLANES: readonly (CityPoint & { readonly big: boolean })[] = STANDS.filter(
  (stand) => stand.x > -330 && stand.x < 390,
).map((stand) => ({
  ...air(stand.x, stand.noseZ - 16),
  big: stand.airframe === 'long-jet' || stand.airframe === 'freighter',
}));

/* ---------- Glasswharf ---------- */

const PLAZA_PLACE = `${CITY}/glasswharf/plaza-block/glasswharf-plaza`;
const PLAZA = placeAt(PLAZA_PLACE) ?? { x: 460, z: 380 };
const showroom = (id: string, wall: string): Part[] => {
  const place = `${CITY}/glasswharf/motor-row/${id}`;
  const at = placeAt(place);
  const size = REGISTRY.places.get(place)?.size ?? { width: 26, depth: 16 };
  return at === null
    ? []
    : [
        {
          ...at,
          width: size.width,
          depth: size.depth,
          height: 8,
          wall,
          roof: '#eef2f3',
          face: 'glass',
          place,
          rank: 'major',
          shop: { board: '#1f2c3a', awning: null },
        },
      ];
};
const GLASSWHARF_SOLIDS: readonly DrawnSolid[] = [
  ...parts('glasswharf', 'glasswharf', [
    {
      ...PLAZA,
      width: REGISTRY.places.get(PLAZA_PLACE)?.size.width ?? 48,
      depth: REGISTRY.places.get(PLAZA_PLACE)?.size.depth ?? 32,
      height: 15,
      wall: '#79c4cd',
      roof: '#e9f4f3',
      face: 'glass',
      place: PLAZA_PLACE,
      shop: { board: '#17474a', awning: null },
    },
    {
      x: PLAZA.x,
      z: PLAZA.z,
      width: 26,
      depth: 16,
      base: 15,
      height: 5,
      wall: '#a5dbe0',
      roof: '#ffffff',
      face: 'glass',
      shape: 'barrel',
    },
  ]),
  ...parts('motor-row', 'glasswharf', [
    ...showroom('keyturn-motors', '#8fb9cc'),
    ...showroom('short-lease-glasswharf', '#a9c7bd'),
  ]),
];

/* ---------- Fern Close ---------- */

function homeOn(place: string, wall: string, roof: string, gable: boolean): Part[] {
  const at = placeAt(place);
  const size = REGISTRY.places.get(place)?.size ?? { width: 12, depth: 9 };
  return at === null
    ? []
    : [
        {
          x: at.x + size.width / 2,
          z: at.z + size.depth / 2,
          width: size.width,
          depth: size.depth,
          height: gable ? 6.4 : 4.6,
          wall,
          roof,
          face: gable ? 'house' : 'glass',
          shape: gable ? 'gable' : 'box',
          place,
          rank: 'major',
        },
      ];
}
const FERN = `${CITY}/larkhill/fern-close`;
const FERN_SOLIDS = parts('fern-close', 'larkhill', [
  ...homeOn(`${FERN}/glasshouse`, '#a7cfd4', '#6f7f78', false),
  ...homeOn(`${FERN}/number-4/f0`, '#e9dcc3', '#a5523d', true),
  ...homeOn(`${FERN}/number-9`, '#dfe3d6', '#7a5a49', true),
]);

/* ---------- Meridian Square's clock ---------- */

const QUAY = placeAt(`${CITY}/tower-quay`) ?? { x: 450, z: 60 };
const CLOCK_AT = { x: QUAY.x + QUAY_PLAN.clock.x, z: QUAY.z + QUAY_PLAN.clock.z };
const CLOCK_SOLIDS = parts('meridian-clock', 'tower-quay', [
  { ...CLOCK_AT, width: 5, depth: 5, height: 1, wall: '#d8d2c4', roof: '#efe9dc', shape: 'drum' },
  {
    ...CLOCK_AT,
    width: 2.6,
    depth: 2.6,
    base: 1,
    height: QUAY_PLAN.clock.height,
    wall: '#4b5f55',
    roof: '#e2c77e',
  },
]);

/* ---------- Riverside Central: on the plan, not yet on the ground ---------- */

const HALL = RIVERSIDE_CENTRAL_SITE;
const planned = (list: readonly DrawnSolid[]): readonly DrawnSolid[] =>
  list.map((solid) => ({ ...solid, state: 'planned' as const }));
const BUS_STATION = TAILWAY_STOPS.find((stop) => stop.id === 'central-bus')?.at ?? {
  x: 200,
  z: 60,
};
const CENTRAL_SOLIDS = planned([
  ...parts('riverside-central', 'ring-road', [
    {
      x: HALL.x + 14,
      z: HALL.z,
      width: 34,
      depth: 66,
      height: 15,
      wall: '#f6f2e9',
      roof: '#ffffff',
      shape: 'barrel',
      out: 0,
      face: 'plain',
    },
    {
      x: HALL.x + 14,
      z: HALL.z + 37,
      width: 24,
      depth: 9,
      height: 9,
      wall: '#f6f2e9',
      roof: '#ffffff',
      face: 'plain',
    },
  ]),
  ...parts('central-bus', 'ring-road', [
    {
      x: BUS_STATION.x + 20,
      z: BUS_STATION.z - 6,
      width: 34,
      depth: 12,
      base: 5,
      height: 1.4,
      wall: '#f6f2e9',
      roof: '#ffffff',
      face: 'plain',
    },
  ]),
]);

export const HERO_SOLIDS: readonly DrawnSolid[] = [
  ...AIRPORT_SOLIDS,
  ...GLASSWHARF_SOLIDS,
  ...FERN_SOLIDS,
  ...CLOCK_SOLIDS,
  ...CENTRAL_SOLIDS,
];
export const HERO_AREAS: readonly DrawnArea[] = [
  ...AIRPORT_AREAS,
  {
    id: 'tower-quay/meridian-square',
    kind: 'square',
    ring: roundedBox(
      {
        minX: QUAY.x + QUAY_PLAN.plaza.minX,
        maxX: QUAY.x + QUAY_PLAN.plaza.maxX,
        minZ: QUAY.z + QUAY_PLAN.plaza.minZ,
        maxZ: QUAY.z + QUAY_PLAN.plaza.maxZ,
      },
      4,
    ),
    state: 'open',
    district: 'tower-quay',
  },
  {
    id: 'tower-quay/quay-walk',
    kind: 'wharf',
    ring: roundedBox(
      boxOf(QUAY.x + 8, QUAY.z + (QUAY_PLAN.quay.fromZ + QUAY_PLAN.quay.edgeZ) / 2, 300, 16),
      3,
    ),
    state: 'open',
    district: 'tower-quay',
  },
];
export const HERO_ROADS: readonly DrawnRoad[] = [AIRPORT_ROAD];

/** Where a landmark's name and place come from; its shape is its solids'. */
interface LandmarkNote {
  readonly group: string;
  readonly place: string | null;
  readonly name: string;
}

const ROW = `${CITY}/market-row`;
const NOTES: readonly LandmarkNote[] = [
  { group: 'number-14', place: `${ROW}/block-a/number-14`, name: 'Number 14' },
  { group: 'market-hall', place: `${ROW}/block-b/market-hall`, name: 'Market hall' },
  { group: 'the-mend', place: `${ROW}/block-i/the-mend`, name: 'The Mend' },
  { group: 'the-overnight', place: `${ROW}/block-j/the-overnight`, name: 'The Overnight' },
  {
    group: 'the-long-night',
    place: `${ROW}/fairlight-square/the-long-night`,
    name: 'The Long Night',
  },
  { group: 'block-3-0-tower', place: null, name: 'Keyhole Tower' },
  { group: 'meridian-clock', place: `${CITY}/tower-quay/meridian-square`, name: 'Meridian Square' },
  { group: 'meridian-tower', place: null, name: 'Meridian Tower' },
  { group: 'glasswharf', place: PLAZA_PLACE, name: 'Glasswharf Plaza' },
  { group: 'terminal', place: TERMINAL, name: 'Riverside International' },
  { group: 'control-tower', place: null, name: 'Control tower' },
  { group: 'riverside-central', place: null, name: 'Riverside Central' },
];

/** The landmarks among a finished list of solids. */
export function landmarksIn(solids: readonly DrawnSolid[]): readonly DrawnLandmark[] {
  return NOTES.flatMap((note): DrawnLandmark[] => {
    const own = solids.filter((solid) => solid.group === note.group);
    const main = own[own.length - 1];
    if (main === undefined) return [];
    return [
      {
        id: note.group,
        place: note.place,
        name: note.name,
        at: { x: main.x, z: main.z },
        top: Math.max(...own.map((solid) => solid.base + solid.height)),
        span: Math.max(...own.map((solid) => Math.max(solid.width, solid.depth))),
        state: main.state,
      },
    ];
  });
}

/** Trees that stand on open ground the map knows: the square, the plaza, the quay. */
export function heroTrees(
  square: { x: number; z: number; width: number; depth: number } | null,
): readonly DrawnTree[] {
  const out: DrawnTree[] = [];
  const add = (x: number, z: number, r: number, kind: DrawnTree['kind'] = 'round'): void => {
    out.push({ x, z, r, kind, tone: ((out.length * 37) % 100) / 100, state: 'open' });
  };
  if (square !== null) {
    for (let k = 0; k < 7; k += 1) {
      add(square.x + 4 + k * ((square.width - 8) / 6), square.z + 4, 2.7);
      add(square.x + 4 + k * ((square.width - 8) / 6), square.z + square.depth - 4, 2.7);
    }
  }
  const { plaza } = QUAY_PLAN;
  for (let k = 0; k < 5; k += 1)
    add(QUAY.x + plaza.minX + 8 + k * 12, QUAY.z + plaza.maxZ - 4, 2.6);
  for (let x = -130; x <= 140; x += 18) {
    if (Math.abs(x + 40) < 12 || Math.abs(x - 50) < 12) continue;
    add(QUAY.x + x, QUAY.z + 8.6, 2.5);
    add(QUAY.x + x, QUAY.z + 31.4, 2.5);
  }
  for (let x = -300; x <= 300; x += 30) add(AIRPORT.x + x, AIRPORT.z + 88, 3.2, 'tall');
  return out;
}
