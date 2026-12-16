/**
 * The frontage pass, planned (`FRONTAGE` in content, `docs/SMALL-DETAILS.md`
 * §7 to §9): what each shop on the film streets puts out on its own strip of
 * pavement, and the bikes leant on the road kit's hoops. Pure and seeded by
 * building id, so every device dresses the street the same and a change to
 * one shop moves nothing next door. Tested in `plan.test.ts`.
 */

import { DINING_FRONTAGE, FRONTAGE, FRONTAGE_AREAS, FRONTAGE_SCALE } from '@roomate/content';
import type { BuildingRecord, DistrictLayout } from '@roomate/world';
import type { StreetPiece } from '../road/furnish.ts';

/** A model from the gallery, stood at a point and turned. */
export interface ModelPlace {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly facing: number;
  readonly scale: number;
}

/** Something built in code, by kind, at a point, turned to face `facing` (radians, 0 = +Z). */
export interface BuiltPlace {
  readonly kind:
    | 'parasol'
    | 'heater'
    | 'crates'
    | 'planters'
    | 'lockers'
    | 'bike'
    | 'tableware'
    | 'festoon';
  readonly x: number;
  readonly z: number;
  readonly facing: number;
  /** 0 to 1: picks a colour or a variant, the same on every device. */
  readonly pick: number;
  /** A festoon's length along the front, metres. */
  readonly span?: number;
}

/** Someone sat at a terrace table, facing it. `seatY` is the seat, district metres. */
export interface SeatPlace {
  readonly x: number;
  readonly z: number;
  readonly facing: number;
  readonly seatY: number;
}

export interface FrontagePlan {
  readonly tables: readonly ModelPlace[];
  readonly chairs: readonly ModelPlace[];
  readonly boards: readonly ModelPlace[];
  readonly built: readonly BuiltPlace[];
  /** The raccoons at the restaurants' terrace tables. */
  readonly seats: readonly SeatPlace[];
  /** What a raccoon walks round, district metres. */
  readonly blocks: readonly {
    readonly minX: number;
    readonly maxX: number;
    readonly minZ: number;
    readonly maxZ: number;
  }[];
}

/** 0 to 1 from a name and a salt, the same on every device. */
export function pickOf(name: string, salt: number): number {
  let hash = 2_166_136_261 ^ salt;
  for (let i = 0; i < name.length; i += 1) {
    hash ^= name.charCodeAt(i);
    hash = Math.imul(hash, 16_777_619);
  }
  return ((hash >>> 0) % 10_000) / 10_000;
}

export function inFrontageAreas(x: number, z: number): boolean {
  return FRONTAGE_AREAS.some((a) => x >= a.minX && x <= a.maxX && z >= a.minZ && z <= a.maxZ);
}

/** A building's front: its middle on the wall, the way out, and the way along. */
function frontOfBuilding(b: BuildingRecord): {
  readonly x: number;
  readonly z: number;
  readonly out: { readonly x: number; readonly z: number };
  readonly along: { readonly x: number; readonly z: number };
  readonly half: number;
  readonly facing: number;
} {
  const facing = (b.facing * Math.PI) / 2;
  const out = { x: Math.sin(facing), z: Math.cos(facing) };
  const along = { x: out.z, z: -out.x };
  const half = b.depth / 2;
  return { x: b.x + out.x * half, z: b.z + out.z * half, out, along, half, facing };
}

function square(x: number, z: number, r: number): FrontagePlan['blocks'][number] {
  return { minX: x - r, maxX: x + r, minZ: z - r, maxZ: z + r };
}

/** Every shop's strip on the film streets, and bikes on the hoops there. */
export function planFrontage(
  layout: DistrictLayout,
  hoops: readonly StreetPiece[],
  keepClear: (x: number, z: number) => boolean = () => false,
  /** Lots that dress their own front: the club's rope and canopy. */
  skip: ReadonlySet<string> = new Set(),
  /** Lots whose shop serves food: a full terrace, wherever on the Row they stand. */
  dining: ReadonlySet<string> = new Set(),
): FrontagePlan {
  const tables: ModelPlace[] = [];
  const chairs: ModelPlace[] = [];
  const boards: ModelPlace[] = [];
  const built: BuiltPlace[] = [];
  const seats: SeatPlace[] = [];
  const blocks: FrontagePlan['blocks'][number][] = [];
  const F = FRONTAGE;
  const y = F.surfaceY;
  let shop = 0;
  for (const b of layout.buildings) {
    if (b.archetype === 'yard' || skip.has(b.id)) continue;
    const front = frontOfBuilding(b);
    const eats = dining.has(b.id);
    if (!eats && !inFrontageAreas(front.x, front.z)) continue;
    /* The door's place along the front, from the entrance the generator gave it. */
    const door =
      (b.entrance.x - front.x) * front.along.x + (b.entrance.z - front.z) * front.along.z;
    const at = (u: number, v: number): { x: number; z: number } => ({
      x: front.x + front.along.x * u + front.out.x * v,
      z: front.z + front.along.z * u + front.out.z * v,
    });
    const half = b.width / 2 - 0.6;
    const free = (u: number): boolean => Math.abs(u - door) > F.doorClearM && Math.abs(u) < half;
    const pick = pickOf(b.id, 1);
    shop += 1;
    if (keepClear(front.x, front.z)) continue;
    if (eats) {
      diningTerrace(b.id, front.facing, door, half, at, free, {
        tables,
        chairs,
        boards,
        built,
        seats,
        blocks,
      });
    } else if (shop % F.terraceEvery === 0 && b.width >= 7) {
      /* A café terrace: tables in a row along the glass, two chairs each, a parasol, a heater. */
      const t = F.terrace;
      const side = door > 0 ? -1 : 1;
      for (let k = 0; k < t.tables; k += 1) {
        const u = door + side * (F.doorClearM + 1.1 + k * t.pitchM);
        if (!free(u)) continue;
        const c = at(u, t.outM);
        tables.push({ x: c.x, y, z: c.z, facing: front.facing, scale: FRONTAGE_SCALE });
        for (const s of [-1, 1]) {
          const ch = at(u + s * 0.62, t.outM);
          chairs.push({
            x: ch.x,
            y,
            z: ch.z,
            facing: front.facing + (s * Math.PI) / 2,
            scale: FRONTAGE_SCALE,
          });
        }
        built.push({
          kind: 'parasol',
          x: c.x,
          z: c.z,
          facing: front.facing,
          pick: pickOf(b.id, 10 + k),
        });
        blocks.push(square(c.x, c.z, 0.75));
      }
      const h = at(door + side * (F.doorClearM + 1.1 + t.tables * t.pitchM - 0.6), t.outM - 0.3);
      if (free(door + side * (F.doorClearM + 1.1 + t.tables * t.pitchM - 0.6))) {
        built.push({ kind: 'heater', x: h.x, z: h.z, facing: front.facing, pick });
        blocks.push(square(h.x, h.z, 0.3));
      }
    } else {
      /* A board by the door, and crates or a pair of planters the other side. */
      const boardU = door + (pick > 0.5 ? 1 : -1) * F.board.sideM;
      if (free(boardU)) {
        const p = at(boardU, F.board.outM);
        boards.push({
          x: p.x,
          y,
          z: p.z,
          facing: front.facing + Math.PI / 2,
          scale: FRONTAGE_SCALE,
        });
        blocks.push(square(p.x, p.z, 0.35));
      }
      const otherU = door - (pick > 0.5 ? 1 : -1) * (F.doorClearM + 0.5);
      if (free(otherU)) {
        const p = at(otherU, 0.45);
        built.push({
          kind: pickOf(b.id, 2) < 0.55 ? 'crates' : 'planters',
          x: p.x,
          z: p.z,
          facing: front.facing,
          pick: pickOf(b.id, 3),
        });
        blocks.push(square(p.x, p.z, 0.45));
      }
    }
    /* A bank of parcel lockers on one front in five, at the far end of the strip. */
    if (pickOf(b.id, 4) < 0.2) {
      const u = door > 0 ? -half + 0.7 : half - 0.7;
      if (free(u)) {
        const p = at(u, 0.24);
        built.push({ kind: 'lockers', x: p.x, z: p.z, facing: front.facing, pick });
        blocks.push(square(p.x, p.z, 0.65));
      }
    }
  }
  /* Bikes leant on the hoops: one or two each, by the hoop's own id. */
  for (const hoop of hoops) {
    if (!inFrontageAreas(hoop.at.x, hoop.at.z)) continue;
    const count = Math.min(F.bikes.perHoop, 1 + Math.floor(pickOf(hoop.id, 5) * F.bikes.perHoop));
    const facing = Math.atan2(hoop.toRoad.x, hoop.toRoad.z);
    for (let k = 0; k < count; k += 1) {
      const offset = (k - 0.5) * 0.8 + 0.14;
      built.push({
        kind: 'bike',
        x: hoop.at.x + hoop.along.x * offset,
        z: hoop.at.z + hoop.along.z * offset,
        facing,
        pick: pickOf(hoop.id, 6 + k),
      });
    }
  }
  return { tables, chairs, boards, built, seats, blocks };
}

interface Mutable {
  readonly tables: ModelPlace[];
  readonly chairs: ModelPlace[];
  readonly boards: ModelPlace[];
  readonly built: BuiltPlace[];
  readonly seats: SeatPlace[];
  readonly blocks: FrontagePlan['blocks'][number][];
}

/**
 * A restaurant's terrace (`DINING_FRONTAGE`): tables either side of the door,
 * laid, two chairs each with raccoons in most, a heater and a pair of
 * planters at each end, the menu board by the door and a festoon of bulbs
 * along the front edge.
 */
function diningTerrace(
  id: string,
  facing: number,
  door: number,
  half: number,
  at: (u: number, v: number) => { x: number; z: number },
  free: (u: number) => boolean,
  out: Mutable,
): void {
  const D = DINING_FRONTAGE;
  const y = FRONTAGE.surfaceY;
  const reach = FRONTAGE.doorClearM + 0.75;
  const slots: number[] = [];
  for (const side of [-1, 1])
    for (let k = 0; k < D.tables; k += 1) {
      const u = door + side * (reach + k * D.pitchM);
      /* The whole table and both chairs inside the shop's own front. */
      if (free(u) && Math.abs(u) + D.chairOffsetM + 0.3 < half + 0.6) slots.push(u);
    }
  if (slots.length === 0) return;
  slots.sort((a, b) => a - b);
  slots.forEach((u, n) => {
    const c = at(u, D.outM);
    out.tables.push({ x: c.x, y, z: c.z, facing, scale: FRONTAGE_SCALE });
    out.built.push({ kind: 'tableware', x: c.x, z: c.z, facing, pick: pickOf(id, 30 + n) });
    for (const s of [-1, 1]) {
      const ch = at(u + s * D.chairOffsetM, D.outM);
      out.chairs.push({
        x: ch.x,
        y,
        z: ch.z,
        facing: facing + (s * Math.PI) / 2,
        scale: FRONTAGE_SCALE,
      });
      if (pickOf(id, 40 + n * 2 + (s > 0 ? 1 : 0)) < D.seated) {
        out.seats.push({
          x: ch.x,
          z: ch.z,
          facing: Math.atan2(c.x - ch.x, c.z - ch.z),
          seatY: y + D.seatM,
        });
      }
    }
    /* The table and both chairs, which no walker cuts through. */
    out.blocks.push(square(c.x, c.z, D.chairOffsetM + 0.3));
  });
  const first = slots[0] ?? door;
  const last = slots[slots.length - 1] ?? door;
  /* A heater and a pair of planters at each end, the planters running out from the glass. */
  for (const [u, s] of [
    [first, -1],
    [last, 1],
  ] as const) {
    const endU = u + s * (D.chairOffsetM + 0.55);
    if (Math.abs(endU) > half + 0.4) continue;
    const p = at(endU, D.planterOutM);
    out.built.push({ kind: 'planters', x: p.x, z: p.z, facing: facing + Math.PI / 2, pick: 0 });
    out.blocks.push(square(p.x, p.z, 0.9));
    const h = at(u + s * 0.05, D.outM + 0.72);
    out.built.push({ kind: 'heater', x: h.x, z: h.z, facing, pick: pickOf(id, 50) });
    out.blocks.push(square(h.x, h.z, 0.3));
  }
  /* The menu board beside the door, the festoon along the front edge from end to end. */
  const boardSide = pickOf(id, 51) < 0.5 ? -1 : 1;
  const board = at(door + boardSide * 0.95, 1.15);
  out.boards.push({ x: board.x, y, z: board.z, facing: facing + Math.PI / 2, scale: FRONTAGE_SCALE });
  out.blocks.push(square(board.x, board.z, 0.35));
  const mid = at((first + last) / 2, D.festoonOutM);
  out.built.push({
    kind: 'festoon',
    x: mid.x,
    z: mid.z,
    facing,
    pick: pickOf(id, 52),
    span: last - first + 2 * D.chairOffsetM + 0.6,
  });
}
