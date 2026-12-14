/**
 * Where activities happen at the Overnight: the anchor contract with Lane 18
 * (`docs/design/ACTIVITIES.md` §5).
 *
 * Lane 27 owns the places, Lane 18 the activities that run in them. An
 * activity never places a prop; it asks for an anchor by kind and takes the
 * first free one of a numbered set. Each anchor says where the raccoon walks
 * to (`approach`, always on the floor and reachable from the place's way
 * in), where and how it then performs (`at`, `pose`), the prop it uses, and
 * how many can use it at once.
 *
 * Only what is built is listed. The Overnight has no gym or spa yet, so it
 * offers none of their anchors; they arrive with Stillwater Lodge
 * (`docs/design/LEISURE.md` §9) and are added here, not invented early.
 */

import { OVERNIGHT_LOBBY, OVERNIGHT_ROOF, OVERNIGHT_ROOM_904 } from '../city/places.js';
import { OVERNIGHT_IDS, OVERNIGHT_POOL, OVERNIGHT_ROOF_INTERIOR } from './overnight.js';

export type AnchorPose = 'stand' | 'sit' | 'lie' | 'swim';

/** The anchor kinds a leisure place can offer, as ACTIVITIES.md §5 names them. */
export type LeisureAnchorKind =
  | 'roof-lift'
  | 'roof-terrace'
  | 'amphitheatre-step'
  | 'pool-steps'
  | 'pool-lane'
  | 'pool-ladder'
  | 'pool-lounger'
  | 'pool-shower'
  | 'locker'
  | 'changing-cubicle'
  | 'shower'
  | 'bar-counter'
  | 'bar-stool'
  | 'hotel-desk'
  | 'hotel-bed';

export interface PlaceAnchorDef {
  /** Unique in the game: the kind, numbered when there is a set (`pool-lane-2`). */
  readonly id: string;
  readonly kind: LeisureAnchorKind;
  /** The place id (`city/places.ts`) the anchor stands in. */
  readonly place: string;
  /** Where the raccoon walks to first: on the floor, reachable from the door. */
  readonly approach: { readonly x: number; readonly z: number };
  /** Where it performs, in the place's own metres; facing in degrees, 0 is +Z. */
  readonly at: { readonly x: number; readonly z: number; readonly facing: number };
  readonly pose: AnchorPose;
  /** The object id of the prop it uses, or null for open floor or water. */
  readonly prop: string | null;
  /** How many raccoons at once. A numbered set gives one each. */
  readonly capacity: number;
}

/** What Lane 18's proposed place refs map onto, until the registry holds them. */
export const OVERNIGHT_ANCHOR_PLACES = {
  /** `ACTIVITIES.md` §5's `tower-quay/roof-terrace`: the Overnight's roof. */
  'tower-quay/roof-terrace': OVERNIGHT_ROOF,
  /** The hotel's pool, also on the roof. */
  'the-overnight/pool': OVERNIGHT_ROOF,
} as const;

const ROOF = OVERNIGHT_ROOF_INTERIOR;
const object = (id: string) => ROOF.objects.find((candidate) => candidate.id === id);

/** A seat anchor read off an object's own rest anchors, with a stand spot in front. */
function seats(
  kind: LeisureAnchorKind,
  objectId: string,
  approachOffset: { readonly dx: number; readonly dz: number },
): readonly PlaceAnchorDef[] {
  const prop = object(objectId);
  return (prop?.restAt ?? []).map((rest, i, all) => ({
    id: all.length > 1 ? `${kind}-${String(i + 1)}` : kind,
    kind,
    place: OVERNIGHT_ROOF,
    approach: { x: rest.x + approachOffset.dx, z: rest.z + approachOffset.dz },
    at: { x: rest.x, z: rest.z, facing: rest.facing },
    pose: rest.pose,
    prop: objectId,
    capacity: 1,
  }));
}

const POOL_NORTH = OVERNIGHT_POOL.z - OVERNIGHT_POOL.depth / 2;
const POOL_SOUTH = OVERNIGHT_POOL.z + OVERNIGHT_POOL.depth / 2;
const POOL_WEST = OVERNIGHT_POOL.x - OVERNIGHT_POOL.width / 2;

/** Three lanes along the pool, each entered from the south edge. */
const LANES = [0, 1, 2].map((i): PlaceAnchorDef => {
  const z = POOL_NORTH + 1.0 + i * 1.3;
  return {
    id: `pool-lane-${String(i + 1)}`,
    kind: 'pool-lane',
    place: OVERNIGHT_ROOF,
    approach: { x: OVERNIGHT_POOL.x - 2 + i * 2, z: POOL_SOUTH + 0.6 },
    at: { x: OVERNIGHT_POOL.x, z, facing: 90 },
    pose: 'swim',
    prop: 'overnight-pool',
    capacity: 1,
  };
});

/** The south row of loungers, each approached from the walkway by the pool. */
const LOUNGERS = [0, 1, 2, 3, 4].map((i): PlaceAnchorDef => {
  const id = `overnight-lounger-south-${String(i)}`;
  const rest = object(id)?.restAt?.[0];
  const x = rest?.x ?? 0;
  const z = rest?.z ?? 0;
  return {
    id: `pool-lounger-${String(i + 1)}`,
    kind: 'pool-lounger',
    place: OVERNIGHT_ROOF,
    approach: { x: x + 0.65, z: 12.2 },
    at: { x, z, facing: rest?.facing ?? 180 },
    pose: rest?.pose ?? 'sit',
    prop: id,
    capacity: 1,
  };
});

function standAt(
  id: string,
  kind: LeisureAnchorKind,
  place: string,
  at: { readonly x: number; readonly z: number; readonly facing: number },
  prop: string | null,
  capacity = 1,
): PlaceAnchorDef {
  return { id, kind, place, approach: { x: at.x, z: at.z }, at, pose: 'stand', prop, capacity };
}

const lift = object(OVERNIGHT_IDS.liftRoofA)?.interactAt;
const bar = object(OVERNIGHT_IDS.bar)?.interactAt;

/** The roof's anchors, before the bar stools are numbered as one set. */
const ROOF_ANCHORS: readonly PlaceAnchorDef[] = [
  standAt(
    'roof-lift',
    'roof-lift',
    OVERNIGHT_ROOF,
    { x: lift?.x ?? 1.2, z: lift?.z ?? 5.9, facing: lift?.facing ?? 180 },
    OVERNIGHT_IDS.liftRoofA,
  ),
  standAt('roof-terrace', 'roof-terrace', OVERNIGHT_ROOF, { x: 12.0, z: 12.0, facing: 0 }, null, 6),
  ...seats('amphitheatre-step', 'overnight-steps', { dx: 0, dz: -0.9 }).map((anchor) => ({
    ...anchor,
    /* Every step is climbed from the deck in front of the bottom tier. */
    approach: { x: anchor.at.x, z: 13.0 },
  })),
  {
    id: 'pool-steps',
    kind: 'pool-steps',
    place: OVERNIGHT_ROOF,
    approach: { x: POOL_WEST - 0.5, z: OVERNIGHT_POOL.z },
    at: { x: POOL_WEST + 0.75, z: OVERNIGHT_POOL.z, facing: 90 },
    pose: 'swim',
    prop: 'overnight-pool',
    capacity: 2,
  },
  ...LANES,
  {
    id: 'pool-ladder',
    kind: 'pool-ladder',
    place: OVERNIGHT_ROOF,
    approach: { x: 17.4, z: POOL_NORTH - 0.6 },
    at: { x: 17.4, z: POOL_NORTH + 0.5, facing: 180 },
    pose: 'swim',
    prop: 'overnight-pool-ladder',
    capacity: 1,
  },
  ...LOUNGERS,
  standAt(
    'pool-shower',
    'pool-shower',
    OVERNIGHT_ROOF,
    { x: 6.0, z: 6.75, facing: 180 },
    'overnight-pool-shower',
  ),
  standAt(
    'locker-1',
    'locker',
    OVERNIGHT_ROOF,
    { x: 1.1, z: 8.0, facing: -90 },
    'overnight-locker-a',
  ),
  standAt(
    'locker-2',
    'locker',
    OVERNIGHT_ROOF,
    { x: 1.1, z: 11.0, facing: -90 },
    'overnight-locker-b',
  ),
  standAt(
    'changing-cubicle-1',
    'changing-cubicle',
    OVERNIGHT_ROOF,
    { x: 2.95, z: 7.3, facing: 90 },
    null,
  ),
  standAt(
    'changing-cubicle-2',
    'changing-cubicle',
    OVERNIGHT_ROOF,
    { x: 2.95, z: 10.3, facing: 90 },
    null,
  ),
  standAt(
    'shower-1',
    'shower',
    OVERNIGHT_ROOF,
    { x: 3.85, z: 7.85, facing: 180 },
    'overnight-cabin-shower-a',
  ),
  standAt(
    'shower-2',
    'shower',
    OVERNIGHT_ROOF,
    { x: 3.85, z: 10.85, facing: 180 },
    'overnight-cabin-shower-b',
  ),
  standAt(
    'bar-counter',
    'bar-counter',
    OVERNIGHT_ROOF,
    { x: bar?.x ?? 10.8, z: bar?.z ?? 3.45, facing: bar?.facing ?? 180 },
    OVERNIGHT_IDS.bar,
    2,
  ),
  ...seats('bar-stool', 'overnight-bar-stool-0', { dx: 0, dz: 0.6 }),
  ...seats('bar-stool', 'overnight-bar-stool-1', { dx: 0, dz: 0.6 }),
  ...seats('bar-stool', 'overnight-bar-stool-2', { dx: 0, dz: 0.6 }),
];

/** Every anchor the Overnight's roof offers, the three stools numbered as one set. */
export const OVERNIGHT_ANCHORS: readonly PlaceAnchorDef[] = ROOF_ANCHORS.map((anchor, i, all) => {
  /* Three stools, one seat each: number them as one set. */
  if (anchor.kind !== 'bar-stool') return anchor;
  const n = all.slice(0, i + 1).filter((other) => other.kind === 'bar-stool').length;
  return { ...anchor, id: `bar-stool-${String(n)}` };
});

/** The hotel's own anchors on its other floors: the desk and the bed. */
export const OVERNIGHT_SERVICE_ANCHORS: readonly PlaceAnchorDef[] = [
  standAt(
    'hotel-desk',
    'hotel-desk',
    OVERNIGHT_LOBBY,
    { x: 4.6, z: 2.9, facing: 180 },
    OVERNIGHT_IDS.desk,
    2,
  ),
  {
    id: 'hotel-bed',
    kind: 'hotel-bed',
    place: OVERNIGHT_ROOM_904,
    approach: { x: 4.45, z: 5.45 },
    at: { x: 3.53, z: 4.0, facing: 90 },
    pose: 'lie',
    prop: OVERNIGHT_IDS.bed,
    capacity: 1,
  },
];

/** The first free anchor of a kind in a place, given the ids already taken. */
export function freeAnchor(
  place: string,
  kind: LeisureAnchorKind,
  taken: readonly string[],
): PlaceAnchorDef | null {
  return (
    [...OVERNIGHT_ANCHORS, ...OVERNIGHT_SERVICE_ANCHORS].find(
      (anchor) => anchor.place === place && anchor.kind === kind && !taken.includes(anchor.id),
    ) ?? null
  );
}
