/**
 * The seed world: the places that exist, and where they are.
 *
 * `world → country → city → district → block → building → floor → unit →
 * room`, as `docs/world/SCHEMA.md` sets out. Ids are plain strings here and
 * are validated on the way into the world graph: `packages/content` cannot
 * import `@roomate/world` without making a cycle, so the shapes are declared
 * locally and checked structurally where they meet.
 *
 * Everything is invented and country-neutral. No real country, city,
 * currency, landmark or brand appears here or ever may: countries arrive
 * later as packs, and the engine never learns which one it is holding.
 */

import { FLAT_3B } from '../apartment/flat-3b.js';

export interface SeedArrival {
  readonly x: number;
  readonly z: number;
  /** Radians about Y, 0 is +Z: the same angle `MoverState.facing` carries. */
  readonly facing: number;
}

export interface SeedPlace {
  readonly id: string;
  readonly name: string;
  /** Twelve words or fewer. Never "coming soon". */
  readonly line: string;
  readonly position: { readonly x: number; readonly y: number; readonly z: number };
  readonly size: { readonly width: number; readonly depth: number };
  readonly arrival: SeedArrival;
  readonly status: 'open' | 'closed' | 'listed';
  readonly venue?: { readonly kind: string; readonly ref: string };
  readonly districtRef?: string;
}

/** Facing the four ways, in the angle the simulation uses. */
const NORTH = Math.PI;
const EAST = Math.PI / 2;
const SOUTH = 0;

/** Where the player's building and the market hall stand, in district metres. */
export const MARKET_ROW_ANCHORS = {
  home: { x: -40, z: 20 },
  market: { x: 36, z: -16 },
} as const;

export const SEED_COUNTRY = 'mainland';
export const SEED_CITY = `${SEED_COUNTRY}/riverside`;
export const SEED_DISTRICT = `${SEED_CITY}/market-row`;
export const HOME_BLOCK = `${SEED_DISTRICT}/block-a`;
export const HOME_BUILDING = `${HOME_BLOCK}/number-14`;
export const HOME_FLOOR = `${HOME_BUILDING}/f3`;
export const HOME_UNIT = `${HOME_FLOOR}/flat-3b`;
export const MARKET_BLOCK = `${SEED_DISTRICT}/block-b`;
export const MARKET_BUILDING = `${MARKET_BLOCK}/market-hall`;

const FLOOR_HEIGHT = 3.1;

/** The flat's own rooms, straight off the apartment the game already walks in. */
const FLAT_ROOMS: readonly SeedPlace[] = FLAT_3B.rooms.map((room) => ({
  id: `${HOME_UNIT}/${room.id}`,
  name: room.name,
  line: 'Part of the flat.',
  position: {
    x: (room.x[0] + room.x[1]) / 2,
    y: 0,
    z: (room.z[0] + room.z[1]) / 2,
  },
  size: { width: room.x[1] - room.x[0], depth: room.z[1] - room.z[0] },
  arrival: { x: 0, z: 0, facing: SOUTH },
  status: 'open' as const,
}));

/**
 * Every place a player can address today. The flat slots in as a unit on the
 * third floor of a building on a block of a district, without a line of the
 * apartment data changing.
 */
export const SEED_PLACES: readonly SeedPlace[] = [
  {
    id: SEED_COUNTRY,
    name: 'The Mainland',
    line: 'One coast, many cities, and rent everywhere.',
    position: { x: 0, y: 0, z: 0 },
    size: { width: 0, depth: 0 },
    arrival: { x: 0, z: 0, facing: SOUTH },
    status: 'open',
  },
  {
    id: SEED_CITY,
    name: 'Riverside',
    line: 'Where the raccoons live, work and argue.',
    position: { x: 0, y: 0, z: 0 },
    size: { width: 2400, depth: 2400 },
    arrival: { x: 0, z: 0, facing: SOUTH },
    status: 'open',
  },
  {
    id: SEED_DISTRICT,
    name: 'Market Row',
    line: 'Shops below, flats above, stalls at the end.',
    position: { x: 0, y: 0, z: 0 },
    size: { width: 236, depth: 150 },
    arrival: { x: MARKET_ROW_ANCHORS.home.x, z: MARKET_ROW_ANCHORS.home.z + 12, facing: NORTH },
    status: 'open',
    districtRef: 'market-row',
  },
  {
    id: HOME_BLOCK,
    name: 'The north block',
    line: 'Four streets round a courtyard nobody sweeps.',
    position: { x: MARKET_ROW_ANCHORS.home.x, y: 0, z: MARKET_ROW_ANCHORS.home.z },
    size: { width: 44, depth: 34 },
    arrival: { x: 0, z: 12, facing: NORTH },
    status: 'open',
  },
  {
    id: HOME_BUILDING,
    name: 'Number 14',
    line: 'Six floors, one lift, and it is broken.',
    position: { x: 0, y: 0, z: 0 },
    size: { width: 16, depth: 12 },
    arrival: { x: 0, z: 8, facing: NORTH },
    status: 'open',
  },
  {
    id: HOME_FLOOR,
    name: 'Third floor',
    line: 'Two doors, a landing, somebody else’s post.',
    position: { x: 0, y: FLOOR_HEIGHT * 3, z: 0 },
    size: { width: 16, depth: 12 },
    arrival: { x: 0, z: 2, facing: SOUTH },
    status: 'open',
  },
  {
    id: HOME_UNIT,
    name: FLAT_3B.name,
    line: 'Home. Four raccoons, one kitchen, rent every week.',
    position: { x: -FLAT_3B.width / 2, y: 0, z: -FLAT_3B.depth / 2 },
    size: { width: FLAT_3B.width, depth: FLAT_3B.depth },
    /* Just inside the front door, looking into the hall. */
    arrival: { x: 1, z: 2.7, facing: EAST },
    status: 'open',
    venue: { kind: 'home', ref: FLAT_3B.id },
  },
  ...FLAT_ROOMS,
  {
    id: MARKET_BLOCK,
    name: 'The market block',
    line: 'Stalls, crates and the smell of yesterday.',
    position: { x: MARKET_ROW_ANCHORS.market.x, y: 0, z: MARKET_ROW_ANCHORS.market.z },
    size: { width: 44, depth: 34 },
    arrival: { x: 0, z: 12, facing: NORTH },
    status: 'open',
  },
  {
    id: MARKET_BUILDING,
    name: 'Market hall',
    line: 'Cheapest food in the city. Bring your own bag.',
    position: { x: 0, y: 0, z: 0 },
    size: { width: 24, depth: 14 },
    arrival: { x: 0, z: 9, facing: NORTH },
    status: 'open',
    venue: { kind: 'market', ref: 'market-row-market' },
  },
];
