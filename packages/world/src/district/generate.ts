/**
 * Growing a district from its description.
 *
 * Deterministic from first line to last: every roll comes from the seeded
 * mulberry32 in `packages/sim`, threaded through by hand, so the same seed
 * gives the same street on every device. That is not tidiness, it is the
 * condition for multiplayer — two players standing on one pavement have to
 * be standing on the same pavement.
 *
 * Nothing here knows about three.js or about a country.
 */

import { MARKINGS } from '@roomate/content';
import { createRng, nextRandom, seedFromString, type RngState } from '@roomate/sim';
import type {
  Bounds,
  BuildingArchetype,
  BuildingRecord,
  DistrictDef,
  DistrictLayout,
  DressingKind,
  DressingRecord,
  Facing,
  KerbZone,
  LandmarkDef,
  LotRecord,
  PavilionDef,
  Rect,
  SquareRecord,
  StreetSegment,
} from './types.js';

/** How tall each family stands, and how many floors it is allowed. */
const ARCHETYPE = {
  shophouse: { minFloors: 2, maxFloors: 4, floorHeight: 3.3 },
  tenement: { minFloors: 3, maxFloors: 6, floorHeight: 3.1 },
  tower: { minFloors: 6, maxFloors: 12, floorHeight: 3.0 },
  kiosk: { minFloors: 1, maxFloors: 1, floorHeight: 3.0 },
  hall: { minFloors: 1, maxFloors: 2, floorHeight: 5.0 },
  yard: { minFloors: 0, maxFloors: 0, floorHeight: 0 },
} as const satisfies Record<
  BuildingArchetype,
  { minFloors: number; maxFloors: number; floorHeight: number }
>;

interface Roll {
  state: RngState;
  value: number;
}

function roll(state: RngState): Roll {
  const next = nextRandom(state);
  return { state: next.state, value: next.value };
}

function between(state: RngState, min: number, max: number): Roll {
  const next = roll(state);
  return { state: next.state, value: min + next.value * (max - min) };
}

function intBetween(state: RngState, min: number, max: number): Roll {
  const next = between(state, min, max + 1);
  return { state: next.state, value: Math.min(max, Math.floor(next.value)) };
}

function choose<T>(
  state: RngState,
  items: readonly T[],
  fallback: T,
): { state: RngState; value: T } {
  if (items.length === 0) return { state, value: fallback };
  const next = roll(state);
  const index = Math.min(items.length - 1, Math.floor(next.value * items.length));
  return { state: next.state, value: items[index] ?? fallback };
}

function chance(state: RngState, probability: number): { state: RngState; value: boolean } {
  const next = roll(state);
  return { state: next.state, value: next.value < probability };
}

function pickArchetype(
  state: RngState,
  mix: DistrictDef['mix'],
): { state: RngState; value: BuildingArchetype } {
  let total = 0;
  for (const entry of mix) total += Math.max(0, entry.weight);
  if (total <= 0) return { state, value: 'shophouse' };
  const next = roll(state);
  let cursor = next.value * total;
  for (const entry of mix) {
    cursor -= Math.max(0, entry.weight);
    if (cursor < 0) return { state: next.state, value: entry.archetype };
  }
  return { state: next.state, value: mix[mix.length - 1]?.archetype ?? 'shophouse' };
}

/** Local +Z is a building's front, so a facing is a quarter turn about Y. */
export function rotationOf(facing: Facing): number {
  return (facing * Math.PI) / 2;
}

/** The unit vector a building of this facing looks along. */
export function frontOf(facing: Facing): { x: number; z: number } {
  const angle = rotationOf(facing);
  return { x: Math.sin(angle), z: Math.cos(angle) };
}

function districtSize(def: DistrictDef): { width: number; depth: number } {
  const { blocksX, blocksZ, blockWidth, blockDepth, streetWidth } = def.grid;
  return {
    width: blocksX * blockWidth + (blocksX + 1) * streetWidth,
    depth: blocksZ * blockDepth + (blocksZ + 1) * streetWidth,
  };
}

function buildStreets(def: DistrictDef, bounds: Bounds): StreetSegment[] {
  const { blocksX, blocksZ, blockWidth, blockDepth, streetWidth } = def.grid;
  const streets: StreetSegment[] = [];
  for (let i = 0; i <= blocksX; i += 1) {
    const x = bounds.minX + streetWidth / 2 + i * (blockWidth + streetWidth);
    streets.push({
      id: `street-n${i}`,
      axis: 'z',
      from: { x, z: bounds.minZ },
      to: { x, z: bounds.maxZ },
      width: streetWidth,
    });
  }
  for (let j = 0; j <= blocksZ; j += 1) {
    const z = bounds.minZ + streetWidth / 2 + j * (blockDepth + streetWidth);
    streets.push({
      id: `street-e${j}`,
      axis: 'x',
      from: { x: bounds.minX, z },
      to: { x: bounds.maxX, z },
      width: streetWidth,
    });
  }
  return streets;
}

function buildBlocks(def: DistrictDef, bounds: Bounds): (Rect & { id: string })[] {
  const { blocksX, blocksZ, blockWidth, blockDepth, streetWidth } = def.grid;
  const blocks: (Rect & { id: string })[] = [];
  for (let j = 0; j < blocksZ; j += 1) {
    for (let i = 0; i < blocksX; i += 1) {
      blocks.push({
        id: `block-${i}-${j}`,
        x: bounds.minX + streetWidth + i * (blockWidth + streetWidth),
        z: bounds.minZ + streetWidth + j * (blockDepth + streetWidth),
        width: blockWidth,
        depth: blockDepth,
      });
    }
  }
  return blocks;
}

/** Splits one block edge into lots of random width, the remainder absorbed. */
function splitEdge(
  state: RngState,
  length: number,
  min: number,
  max: number,
): { state: RngState; value: readonly { offset: number; width: number }[] } {
  const parts: { offset: number; width: number }[] = [];
  let cursor = 0;
  let rng = state;
  while (length - cursor >= min) {
    const next = between(rng, min, max);
    rng = next.state;
    let width = next.value;
    if (length - cursor - width < min) width = length - cursor;
    parts.push({ offset: cursor, width });
    cursor += width;
  }
  return { state: rng, value: parts };
}

function lotsOfBlock(
  state: RngState,
  block: Rect & { id: string },
  def: DistrictDef,
): { state: RngState; value: LotRecord[] } {
  const depth = Math.min(def.lots.depth, Math.min(block.width, block.depth) / 2 - 0.5);
  const lots: LotRecord[] = [];
  let rng = state;

  const sides: readonly { facing: Facing; along: 'x' | 'z'; start: number; length: number }[] = [
    { facing: 0, along: 'x', start: block.x, length: block.width },
    { facing: 2, along: 'x', start: block.x, length: block.width },
    { facing: 1, along: 'z', start: block.z + depth, length: block.depth - depth * 2 },
    { facing: 3, along: 'z', start: block.z + depth, length: block.depth - depth * 2 },
  ];

  for (const side of sides) {
    if (side.length < def.lots.minWidth) continue;
    const split = splitEdge(rng, side.length, def.lots.minWidth, def.lots.maxWidth);
    rng = split.state;
    split.value.forEach((part, index) => {
      const id = `${block.id}-s${side.facing}-l${index}`;
      if (side.along === 'x') {
        lots.push({
          id,
          blockId: block.id,
          facing: side.facing,
          x: side.start + part.offset,
          width: part.width,
          z: side.facing === 0 ? block.z + block.depth - depth : block.z,
          depth,
        });
      } else {
        lots.push({
          id,
          blockId: block.id,
          facing: side.facing,
          z: side.start + part.offset,
          depth: part.width,
          x: side.facing === 1 ? block.x + block.width - depth : block.x,
          width: depth,
        });
      }
    });
  }

  return { state: rng, value: lots };
}

function lotCentre(lot: LotRecord): { x: number; z: number } {
  return { x: lot.x + lot.width / 2, z: lot.z + lot.depth / 2 };
}

/** The lot a landmark claims: the nearest one wide enough to hold it. */
function claimLot(lots: readonly LotRecord[], landmark: LandmarkDef): LotRecord | null {
  const want = landmark.minWidth ?? 0;
  let best: LotRecord | null = null;
  let bestScore = Number.POSITIVE_INFINITY;
  for (const lot of lots) {
    const along = lot.facing === 0 || lot.facing === 2 ? lot.width : lot.depth;
    const centre = lotCentre(lot);
    const distance = Math.hypot(centre.x - landmark.anchor.x, centre.z - landmark.anchor.z);
    const penalty = along < want ? (want - along) * 20 : 0;
    const score = distance + penalty;
    if (score < bestScore) {
      bestScore = score;
      best = lot;
    }
  }
  return best;
}

/** Widens a lot along its own edge, swallowing the neighbours it covers. */
function widenLot(lots: LotRecord[], lot: LotRecord, want: number): LotRecord {
  const alongX = lot.facing === 0 || lot.facing === 2;
  const have = alongX ? lot.width : lot.depth;
  if (have >= want) return lot;
  /*
   * It grows both ways, but never past the ends of its own side of the block:
   * a lot on a corner takes all of it from its neighbours. Grown evenly, the
   * market hall stood across the pavement with its east wall 12 cm out in the
   * road (22 December).
   */
  const side = lots.filter((other) => other.blockId === lot.blockId && other.facing === lot.facing);
  const from = Math.min(...side.map((other) => (alongX ? other.x : other.z)));
  const to = Math.max(
    ...side.map((other) => (alongX ? other.x + other.width : other.z + other.depth)),
  );
  const start = alongX ? lot.x : lot.z;
  const at = Math.max(from, Math.min(start - (want - have) / 2, to - want));
  const widened: LotRecord = alongX
    ? { ...lot, x: at, width: want }
    : { ...lot, z: at, depth: want };

  for (let i = lots.length - 1; i >= 0; i -= 1) {
    const other = lots[i];
    if (other === undefined || other.id === lot.id) continue;
    if (other.blockId !== lot.blockId || other.facing !== lot.facing) continue;
    const overlaps = alongX
      ? other.x < widened.x + widened.width && other.x + other.width > widened.x
      : other.z < widened.z + widened.depth && other.z + other.depth > widened.z;
    if (overlaps) lots.splice(i, 1);
  }
  return widened;
}

const INSET = 0.35;

function buildingOnLot(
  state: RngState,
  lot: LotRecord,
  def: DistrictDef,
  landmark: LandmarkDef | null,
): { state: RngState; value: BuildingRecord } {
  let rng = state;

  let archetype: BuildingArchetype;
  if (landmark !== null) {
    archetype = landmark.archetype;
  } else {
    const picked = pickArchetype(rng, def.mix);
    rng = picked.state;
    archetype = picked.value;
  }

  const shape = ARCHETYPE[archetype];
  let floors = landmark?.floors ?? 0;
  if (landmark === null) {
    const picked = intBetween(rng, shape.minFloors, shape.maxFloors);
    rng = picked.state;
    floors = picked.value;
  }

  const facadePick = choose(rng, def.palette.facades, def.palette.trim);
  rng = facadePick.state;
  const roofPick = choose(rng, def.palette.roofs, def.palette.trim);
  rng = roofPick.state;

  const wantsAwning = archetype === 'shophouse' || archetype === 'kiosk' || archetype === 'hall';
  const awningRoll = chance(rng, wantsAwning ? 0.72 : 0);
  rng = awningRoll.state;
  const awningPick = choose(rng, def.palette.awnings, def.palette.trim);
  rng = awningPick.state;

  const signRoll = chance(rng, wantsAwning ? 0.85 : 0.12);
  rng = signRoll.state;
  const signPick = choose(rng, def.palette.awnings, def.palette.trim);
  rng = signPick.state;

  const balconyRoll = chance(
    rng,
    archetype === 'tenement' ? 0.65 : archetype === 'tower' ? 0.3 : 0,
  );
  rng = balconyRoll.state;

  const width = Math.max(
    1.5,
    (lot.facing === 0 || lot.facing === 2 ? lot.width : lot.depth) - INSET * 2,
  );
  const depth = Math.max(
    1.5,
    (lot.facing === 0 || lot.facing === 2 ? lot.depth : lot.width) - INSET * 2,
  );
  const centre = lotCentre(lot);
  const front = frontOf(lot.facing);

  return {
    state: rng,
    value: {
      id: landmark?.id ?? `b-${lot.id}`,
      lotId: lot.id,
      archetype,
      x: centre.x,
      z: centre.z,
      width,
      depth,
      facing: lot.facing,
      floors,
      floorHeight: shape.floorHeight,
      facade: landmark?.facade ?? facadePick.value,
      roof: landmark?.roof ?? roofPick.value,
      trim: def.palette.trim,
      awning: awningRoll.value && landmark?.ownFront === undefined ? awningPick.value : null,
      sign: signRoll.value && landmark?.ownFront === undefined ? signPick.value : null,
      balconies: balconyRoll.value,
      windowCols: Math.max(1, Math.round(width / 2.4)),
      entrance: {
        x: centre.x + front.x * (depth / 2 + 1.1),
        z: centre.z + front.z * (depth / 2 + 1.1),
        facing: ((lot.facing + 2) % 4) as Facing,
      },
      landmarkId: landmark?.id ?? null,
      name: landmark?.name ?? null,
      place: landmark?.place ?? null,
      venue: landmark?.venue ?? null,
    },
  };
}

interface RingPoint {
  readonly x: number;
  readonly z: number;
  /** Which way the pavement runs here. A car parks along it, not across it. */
  readonly axis: 'x' | 'z';
}

/** Points all the way round a block, `offset` metres outside its edge. */
export function perimeter(block: Rect, offset: number, step: number): RingPoint[] {
  const minX = block.x - offset;
  const maxX = block.x + block.width + offset;
  const minZ = block.z - offset;
  const maxZ = block.z + block.depth + offset;
  const points: RingPoint[] = [];
  for (let x = minX; x < maxX; x += step) points.push({ x, z: minZ, axis: 'x' });
  for (let z = minZ; z < maxZ; z += step) points.push({ x: maxX, z, axis: 'z' });
  for (let x = maxX; x > minX; x -= step) points.push({ x, z: maxZ, axis: 'x' });
  for (let z = maxZ; z > minZ; z -= step) points.push({ x: minX, z, axis: 'z' });
  return points;
}

/**
 * Half a parked car's length, and how far across the kerb a zone reaches.
 * A parked car's centre is the pavement's width and a little more out from
 * the block, and a stop's kerb point a little inside the kerb edge, so four
 * metres across takes in the bay beside one and never the far side's.
 */
const PARKED_HALF_LENGTH = 2.6;
const ZONE_ACROSS = 4;

/**
 * How far from the middle of a block's side a parked car's middle stands. The
 * zebra is there (`districtNetwork.ts` in the client paints it): half its
 * length, half a car, and a pace for whoever waits at its kerb.
 */
const ZEBRA_CLEAR = MARKINGS.zebra.length / 2 + PARKED_HALF_LENGTH + 0.6;

/** The same kerb point, moved along its kerb until the zebra is free of it. */
function offTheZebra(block: Rect, point: RingPoint): RingPoint {
  const middle = point.axis === 'x' ? block.x + block.width / 2 : block.z + block.depth / 2;
  const from = point[point.axis] - middle;
  if (Math.abs(from) >= ZEBRA_CLEAR) return point;
  return { ...point, [point.axis]: middle + (from < 0 ? -ZEBRA_CLEAR : ZEBRA_CLEAR) };
}

/** True when a parked car at this kerb point would stand in the zone. */
function inKerbZone(zone: KerbZone, point: RingPoint): boolean {
  const alongX = point.axis === 'x';
  const along = Math.abs(alongX ? point.x - zone.x : point.z - zone.z);
  const across = Math.abs(alongX ? point.z - zone.z : point.x - zone.x);
  return across < ZONE_ACROSS && along < zone.length / 2 + PARKED_HALF_LENGTH;
}

/**
 * The parking line beside a loading bay: the nearest block edge, pushed out
 * to where the street's parked cars stand. Null when no block is near.
 */
function loadingSpot(zone: KerbZone, blocks: readonly Rect[], offset: number): RingPoint | null {
  let best: RingPoint | null = null;
  let bestGap = Number.POSITIVE_INFINITY;
  for (const block of blocks) {
    const withinX = zone.x > block.x && zone.x < block.x + block.width;
    const withinZ = zone.z > block.z && zone.z < block.z + block.depth;
    const edges: readonly { gap: number; point: RingPoint }[] = [
      withinX
        ? { gap: Math.abs(zone.z - block.z), point: { x: zone.x, z: block.z - offset, axis: 'x' } }
        : null,
      withinX
        ? {
            gap: Math.abs(zone.z - (block.z + block.depth)),
            point: { x: zone.x, z: block.z + block.depth + offset, axis: 'x' },
          }
        : null,
      withinZ
        ? { gap: Math.abs(zone.x - block.x), point: { x: block.x - offset, z: zone.z, axis: 'z' } }
        : null,
      withinZ
        ? {
            gap: Math.abs(zone.x - (block.x + block.width)),
            point: { x: block.x + block.width + offset, z: zone.z, axis: 'z' },
          }
        : null,
    ].filter((edge): edge is { gap: number; point: RingPoint } => edge !== null);
    for (const edge of edges) {
      if (edge.gap < bestGap) {
        bestGap = edge.gap;
        best = edge.point;
      }
    }
  }
  return bestGap <= offset + ZONE_ACROSS ? best : null;
}

/** True when a point stands within a rectangle of the district. */
function inside(bounds: Bounds, point: { readonly x: number; readonly z: number }): boolean {
  return (
    point.x >= bounds.minX &&
    point.x <= bounds.maxX &&
    point.z >= bounds.minZ &&
    point.z <= bounds.maxZ
  );
}

/** True when a point is close enough to a block's corner to be in the junction. */
function nearCorner(block: Rect, point: RingPoint, clear: number): boolean {
  const fromX = Math.min(Math.abs(point.x - block.x), Math.abs(point.x - (block.x + block.width)));
  const fromZ = Math.min(Math.abs(point.z - block.z), Math.abs(point.z - (block.z + block.depth)));
  return fromX < clear && fromZ < clear;
}

function dressBlocks(
  state: RngState,
  blocks: readonly (Rect & { id: string })[],
  def: DistrictDef,
  doors: readonly { readonly x: number; readonly z: number }[],
  /** The square's block, which grows its own planting and wants no yard trees. */
  squareBlockId: string | null,
  /** Frontages dressed by hand, which the rolled furniture keeps off. */
  ownFronts: readonly Bounds[],
): { state: RngState; value: DressingRecord[] } {
  const out: DressingRecord[] = [];
  let rng = state;
  const pavementOffset = def.grid.pavement * 0.55;
  /*
   * Where a parked car's centre line sits, measured out from the block.
   *
   * 1.2 m past the kerb puts a 2.2 m hauler's flank a tenth of a metre
   * clear of the pavement — in the gutter, which is where a parked car
   * is — and leaves the carriageway to the traffic.
   */
  const kerbOffset = def.grid.pavement + 1.2;

  const kinds: readonly { kind: DressingKind; per100m: number; offset: number }[] = [
    { kind: 'tree', per100m: def.dressing.trees, offset: pavementOffset },
    { kind: 'lamp', per100m: def.dressing.lamps, offset: pavementOffset },
    { kind: 'bench', per100m: def.dressing.benches, offset: pavementOffset * 0.6 },
    { kind: 'bin', per100m: def.dressing.bins, offset: pavementOffset * 0.6 },
    { kind: 'planter', per100m: def.dressing.planters, offset: pavementOffset * 0.6 },
    { kind: 'car', per100m: def.dressing.cars, offset: kerbOffset },
  ];

  /*
   * How far from a block's corner nothing may park.
   *
   * A junction is where the crossings are, and a car standing on a zebra
   * crossing is the single thing that made the founder's frame of
   * 8 December read as a pile-up rather than a street. Half a car length
   * plus the pavement's own width keeps the corner clear for the people
   * crossing it, which is what the references show.
   */
  const CORNER_CLEAR = def.grid.pavement + 5.5;
  /*
   * And nothing parks across a door.
   *
   * A shopfront's counter stands a couple of paces out from its entrance
   * and the customer stands a pace beyond that — in the gutter line, which
   * is exactly where the dressing parks. The first frame of the dealer on
   * the Row had a saloon standing on the spot the player buys from, with
   * the raccoon inside the bonnet. The pavement's width and a car's width
   * is enough to keep the whole serving spot clear.
   */
  const DOOR_CLEAR = def.grid.pavement + 4;
  const zones = def.kerbZones ?? [];

  for (const block of blocks) {
    // The middle of a block is a courtyard, not an empty slab: a handful of
    // trees in it is what stops the district reading as a model from above.
    // Except on the square, where the middle is the square and the planting
    // is laid out by hand rather than rolled.
    const courtyard =
      block.id === squareBlockId
        ? []
        : perimeter(
            { x: block.x + 9, z: block.z + 9, width: block.width - 18, depth: block.depth - 18 },
            0,
            9,
          );
    for (let i = 0; i < courtyard.length; i += 1) {
      const point = courtyard[i];
      if (point === undefined) continue;
      const scale = between(rng, 0.8, 1.25);
      rng = scale.state;
      const colourPick = choose(rng, def.palette.foliage, def.palette.trim);
      rng = colourPick.state;
      out.push({
        id: `${block.id}-tree-yard${i}`,
        kind: 'tree',
        x: point.x,
        z: point.z,
        rotationY: 0,
        scale: scale.value,
        colour: colourPick.value,
      });
    }

    const run = (block.width + block.depth) * 2;
    for (const entry of kinds) {
      const count = Math.round((run / 100) * entry.per100m);
      if (count <= 0) continue;
      const step = run / count;
      const ring = perimeter(block, entry.offset, step);
      for (let i = 0; i < Math.min(count, ring.length); i += 1) {
        const rolled = ring[i];
        if (rolled === undefined) continue;
        const point = entry.kind === 'car' ? offTheZebra(block, rolled) : rolled;
        const jitter = between(rng, -0.6, 0.6);
        rng = jitter.state;
        const scale = between(rng, 0.85, 1.2);
        rng = scale.state;
        const colourPick = choose(
          rng,
          entry.kind === 'tree' || entry.kind === 'planter'
            ? def.palette.foliage
            : def.palette.awnings,
          def.palette.trim,
        );
        rng = colourPick.state;
        /*
         * Nothing parks in a junction. Trees, lamps and bins may stand at a
         * corner; a car may not, because the corner is the crossing.
         */
        if (entry.kind === 'car' && nearCorner(block, point, CORNER_CLEAR)) continue;
        /*
         * Nor on a bus stop's marking, nor in a loading bay: the stop is
         * the coach's and the bay is the van's (MKT-050, MKT-051).
         */
        if (entry.kind === 'car' && zones.some((zone) => inKerbZone(zone, point))) continue;
        /*
         * And nothing rolled stands on a hand-dressed front. A landmark
         * that draws its own canopy, sign and kerb blade has had the paving
         * in front of it measured for those; a tree two paces off its door,
         * a bench across it and a lamp inside the canopy are what the
         * founder's photograph of the Mend is actually full of. The block
         * keeps its lamps, trees and benches everywhere else.
         */
        if (ownFronts.some((front) => inside(front, point))) continue;
        if (
          entry.kind === 'car' &&
          doors.some((door) => Math.hypot(door.x - point.x, door.z - point.z) < DOOR_CLEAR)
        ) {
          continue;
        }
        /*
         * Jitter runs **along** the kerb, never across it.
         *
         * This was `point.z === ring[0]?.z || true`, which is always true,
         * so every piece was nudged on X whichever way its pavement ran —
         * and on the two runs where the kerb goes along Z that pushed cars
         * sideways off the kerb and into the road.
         */
        const alongX = point.axis === 'x';
        /* Nothing is nudged: parked cars stand one to a bay on an even pitch,
           and trees, planters, lamps, benches and bins keep the block's even
           rhythm. A neat street is the founder's 14 December ruling. The roll
           is still taken above, so nothing after it moves. */
        const nudge = 0;
        out.push({
          id: `${block.id}-${entry.kind}-${i}`,
          kind: entry.kind,
          x: point.x + (alongX ? nudge : 0),
          z: point.z + (alongX ? 0 : nudge),
          /*
           * A bench, a bin or a lamp faces the street, which is the way out
           * of the block. A car is the one piece that does not: it stands
           * **along** the kerb it is parked at, and `RingPoint.axis` has
           * said which way that is since the day the ring was written
           * without anything ever reading it. Half of them are turned to
           * face the other way in `parked.ts`, which is what a real row of
           * parked cars looks like.
           */
          rotationY:
            entry.kind === 'car'
              ? alongX
                ? Math.PI / 2
                : 0
              : Math.atan2(
                  point.x - (block.x + block.width / 2),
                  point.z - (block.z + block.depth / 2),
                ),
          scale: entry.kind === 'car' ? 1 : scale.value,
          colour: colourPick.value,
        });
      }
    }
  }

  /* The delivery van, in each loading bay and nowhere else. */
  for (const zone of zones) {
    if (zone.use !== 'loading') continue;
    const spot = loadingSpot(zone, blocks, kerbOffset);
    if (spot === null) continue;
    /* A bay drawn over a door or into a junction is a data mistake; the
       van stays away rather than stand there, and the test says so. */
    if (blocks.some((block) => nearCorner(block, spot, CORNER_CLEAR))) continue;
    if (doors.some((door) => Math.hypot(door.x - spot.x, door.z - spot.z) < DOOR_CLEAR)) continue;
    out.push({
      id: `${zone.id}-van`,
      kind: 'car',
      x: spot.x,
      z: spot.z,
      rotationY: spot.axis === 'x' ? Math.PI / 2 : 0,
      scale: 1,
      colour: def.palette.trim,
      bay: 'loading',
    });
  }

  return { state: rng, value: out };
}

/**
 * The one building allowed to stand on a square.
 *
 * Built by hand rather than from a lot, because a square has no lots — and
 * built as a full `BuildingRecord` all the same, so the portal path, the
 * obstacle boxes and the renderer treat it as exactly what it is: a
 * building with a door on it.
 */
function pavilionOn(square: SquareRecord, def: PavilionDef, palette: string): BuildingRecord {
  const x = square.x + square.width / 2 + def.offset.x;
  const z = square.z + square.depth / 2 + def.offset.z;
  const front = frontOf(def.facing);
  return {
    id: def.id,
    lotId: `${square.blockId}-pavilion`,
    archetype: def.archetype,
    x,
    z,
    width: def.width,
    depth: def.depth,
    facing: def.facing,
    floors: def.floors,
    floorHeight: ARCHETYPE[def.archetype].floorHeight,
    facade: def.facade,
    roof: def.roof,
    trim: palette,
    awning: def.awning,
    sign: def.sign,
    balconies: false,
    windowCols: Math.max(1, Math.round(def.width / 2.4)),
    entrance: {
      x: x + front.x * (def.depth / 2 + 1.1),
      z: z + front.z * (def.depth / 2 + 1.1),
      facing: ((def.facing + 2) % 4) as Facing,
    },
    landmarkId: def.id,
    name: def.name,
    place: def.place,
    venue: def.venue ?? null,
  };
}

/**
 * The whole district, from its description. Pure, seeded, and the same on
 * every device that runs it.
 */
export function generateDistrict(def: DistrictDef): DistrictLayout {
  const size = districtSize(def);
  const bounds: Bounds = {
    minX: -size.width / 2,
    maxX: size.width / 2,
    minZ: -size.depth / 2,
    maxZ: size.depth / 2,
  };

  let rng = createRng(seedFromString(`${def.id}:${def.seed}`));

  const streets = buildStreets(def, bounds);
  const blocks = buildBlocks(def, bounds);

  /*
   * The square takes a whole block out of the build before any lot is cut.
   * Doing it here rather than deleting buildings afterwards keeps the
   * generator deterministic in the only way that matters: the dice are
   * rolled the same number of times whatever is standing where.
   */
  const squareDef = def.square;
  let square: SquareRecord | null = null;
  if (squareDef !== undefined) {
    let best = blocks[0] ?? null;
    let bestScore = Number.POSITIVE_INFINITY;
    for (const block of blocks) {
      const score = Math.hypot(
        block.x + block.width / 2 - squareDef.anchor.x,
        block.z + block.depth / 2 - squareDef.anchor.z,
      );
      if (score < bestScore) {
        bestScore = score;
        best = block;
      }
    }
    if (best !== null) {
      square = {
        id: squareDef.id,
        name: squareDef.name,
        blockId: best.id,
        x: best.x,
        z: best.z,
        width: best.width,
        depth: best.depth,
      };
    }
  }

  const lots: LotRecord[] = [];
  for (const block of blocks) {
    const split = lotsOfBlock(rng, block, def);
    rng = split.state;
    /*
     * The square's lots are rolled and thrown away rather than never rolled.
     *
     * That looks wasteful and is not: the generator threads one seeded
     * stream through every block in order, so skipping a block's roll
     * shifts every roll after it and the shops at the far end of the Row
     * move to different lots. Rolling and discarding keeps the rest of the
     * district byte-identical to the street that is already screenshotted,
     * which is what `shopLots.test.ts` holds us to.
     */
    if (square !== null && block.id === square.blockId) continue;
    lots.push(...split.value);
  }

  // Landmarks take their lots first, so the dice never move the market hall.
  const claimed = new Map<string, LandmarkDef>();
  for (const landmark of def.landmarks) {
    const free = lots.filter((lot) => !claimed.has(lot.id));
    const lot = claimLot(free, landmark);
    if (lot === null) continue;
    const widened = widenLot(lots, lot, landmark.minWidth ?? 0);
    const index = lots.findIndex((candidate) => candidate.id === lot.id);
    if (index >= 0) lots[index] = widened;
    claimed.set(widened.id, landmark);
  }

  const buildings: BuildingRecord[] = [];
  for (const lot of lots) {
    const built = buildingOnLot(rng, lot, def, claimed.get(lot.id) ?? null);
    rng = built.state;
    if (built.value.floors <= 0) continue;
    buildings.push(built.value);
  }

  /* The pavilion goes on the end rather than the front, so the order of
     everything the street already draws is untouched. */
  if (square !== null && squareDef?.pavilion !== undefined) {
    buildings.push(pavilionOn(square, squareDef.pavilion, def.palette.trim));
  }

  /* Every door that is somebody's: a shopfront's, or the player's own. A
     lot with nothing but a facade on it is not one you walk out of. */
  const doors = buildings
    .filter((building) => building.place !== null)
    .map((building) => ({ x: building.entrance.x, z: building.entrance.z }));
  /*
   * The paving a hand-dressed landmark has measured for itself: out from
   * its own front wall, across the middle of its frontage. Its own front is
   * drawn into this box, so nothing rolled may stand in it.
   */
  const ownFronts: Bounds[] = [];
  for (const building of buildings) {
    const landmark = def.landmarks.find((entry) => entry.id === building.landmarkId);
    const own = landmark?.ownFront;
    if (own === undefined) continue;
    const front = frontOf(building.facing);
    const alongX = building.facing === 0 || building.facing === 2;
    const wall = (alongX ? building.depth : building.width) / 2;
    const centreX = building.x + front.x * (wall + own.depth / 2);
    const centreZ = building.z + front.z * (wall + own.depth / 2);
    const halfX = (alongX ? own.width : own.depth) / 2;
    const halfZ = (alongX ? own.depth : own.width) / 2;
    ownFronts.push({
      minX: centreX - halfX,
      maxX: centreX + halfX,
      minZ: centreZ - halfZ,
      maxZ: centreZ + halfZ,
    });
  }
  const dressed = dressBlocks(rng, blocks, def, doors, square?.blockId ?? null, ownFronts);
  rng = dressed.state;

  const boxes: Bounds[] = buildings.map((building) => {
    const alongX = building.facing === 0 || building.facing === 2;
    const halfX = (alongX ? building.width : building.depth) / 2;
    const halfZ = (alongX ? building.depth : building.width) / 2;
    return {
      minX: building.x - halfX,
      maxX: building.x + halfX,
      minZ: building.z - halfZ,
      maxZ: building.z + halfZ,
    };
  });

  const pedestrianPath = blocks.flatMap((block) =>
    perimeter(block, def.grid.pavement * 0.5, 7).map((point) => ({ x: point.x, z: point.z })),
  );

  return {
    def,
    bounds,
    streets,
    blocks,
    lots,
    buildings,
    square,
    dressing: dressed.value,
    obstacles: { boxes, arena: bounds },
    pedestrianPath,
  };
}
