/**
 * The frontage pass, planned (`FRONTAGE` in content, `docs/SMALL-DETAILS.md`
 * §7 to §9): what each shop on the film streets puts out on its own strip of
 * pavement, and the bikes leant on the road kit's hoops. Pure and seeded by
 * building id, so every device dresses the street the same and a change to
 * one shop moves nothing next door. Tested in `plan.test.ts`.
 */

import { FRONTAGE, FRONTAGE_AREAS, FRONTAGE_SCALE } from '@roomate/content';
import { servesOutside, type BuildingRecord, type DistrictLayout } from '@roomate/world';
import { HOME_LANDMARK } from '../marketRowLayout.ts';
import type { StreetPiece } from '../road/furnish.ts';
import type { CartTrade } from './cart.ts';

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
  readonly kind: 'parasol' | 'heater' | 'crates' | 'planters' | 'lockers' | 'bike' | 'cart';
  readonly x: number;
  readonly z: number;
  readonly facing: number;
  /** 0 to 1: picks a colour or a variant, the same on every device. */
  readonly pick: number;
  /** A shop's cart (`cart.ts`): its size, its two colours and what it sells. */
  readonly cart?: {
    readonly width: number;
    readonly depth: number;
    readonly colours: readonly [string, string];
    readonly trade: CartTrade;
  };
}

export interface FrontagePlan {
  readonly tables: readonly ModelPlace[];
  readonly chairs: readonly ModelPlace[];
  readonly boards: readonly ModelPlace[];
  readonly built: readonly BuiltPlace[];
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

/** What something takes up: half its length along the front and half its depth out from it, metres. */
function footprint(
  { x, z }: { readonly x: number; readonly z: number },
  out: { readonly x: number; readonly z: number },
  halfAlong: number,
  halfOut: number,
): FrontagePlan['blocks'][number] {
  const halfX = Math.abs(out.z) * halfAlong + Math.abs(out.x) * halfOut;
  const halfZ = Math.abs(out.x) * halfAlong + Math.abs(out.z) * halfOut;
  return { minX: x - halfX, maxX: x + halfX, minZ: z - halfZ, maxZ: z + halfZ };
}

/** Every shop's strip on the film streets, and bikes on the hoops there. */
export function planFrontage(
  layout: DistrictLayout,
  hoops: readonly StreetPiece[],
  /** Where nothing may be put out: across from where people wait to cross. */
  keepClear: (x: number, z: number) => boolean = () => false,
  /** Where the lens stands behind somebody at a counter: nothing overhead there, no parasol. */
  underTheLens: (x: number, z: number) => boolean = () => false,
  /** Lots that dress their own front: the club's rope and canopy. */
  skip: ReadonlySet<string> = new Set(),
): FrontagePlan {
  const tables: ModelPlace[] = [];
  const chairs: ModelPlace[] = [];
  const boards: ModelPlace[] = [];
  const built: BuiltPlace[] = [];
  const blocks: FrontagePlan['blocks'][number][] = [];
  const F = FRONTAGE;
  const y = F.surfaceY;
  let shop = 0;
  for (const b of layout.buildings) {
    if (b.archetype === 'yard' || skip.has(b.id)) continue;
    const front = frontOfBuilding(b);
    if (!inFrontageAreas(front.x, front.z)) continue;
    /* The door's place along the front, from the entrance the generator gave it. */
    const door =
      (b.entrance.x - front.x) * front.along.x + (b.entrance.z - front.z) * front.along.z;
    const at = (u: number, v: number): { x: number; z: number } => ({
      x: front.x + front.along.x * u + front.out.x * v,
      z: front.z + front.along.z * u + front.out.z * v,
    });
    const half = b.width / 2 - 0.6;
    /* A shop served from the pavement keeps its wall for its counter and its queue. */
    const clear = servesOutside(b.place) ? F.counterClearM : F.doorClearM;
    const free = (u: number): boolean => {
      const { x, z } = at(u, 0);
      return Math.abs(u - door) > clear && Math.abs(u) < half && !keepClear(x, z);
    };
    const pick = pickOf(b.id, 1);
    shop += 1;
    if (b.landmarkId === HOME_LANDMARK) {
      /* Flats, not a shop: a pair of pots by the step and the tenants' parcel lockers along the wall. */
      const pots = at(door + F.home.potsM, F.stripM);
      built.push({ kind: 'planters', x: pots.x, z: pots.z, facing: front.facing, pick });
      blocks.push(footprint(pots, front.out, 0.45, 0.34));
      const lockers = at(door + F.home.lockersM, 0.24);
      built.push({ kind: 'lockers', x: lockers.x, z: lockers.z, facing: front.facing, pick });
      blocks.push(footprint(lockers, front.out, 0.65, 0.22));
      continue;
    }
    if (shop % F.terraceEvery === 0 && b.width >= 7) {
      /* A café terrace: tables in a row along the glass, two chairs each, a parasol, a heater. */
      const t = F.terrace;
      const side = door > 0 ? -1 : 1;
      for (let k = 0; k < t.tables; k += 1) {
        const u = door + side * (F.doorClearM + 1.1 + k * t.pitchM);
        const c = at(u, t.outM);
        if (!free(u) || underTheLens(c.x, c.z)) continue;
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
        blocks.push(footprint(c, front.out, 0.95, 0.3));
      }
      const h = at(door + side * (F.doorClearM + 1.1 + t.tables * t.pitchM - 0.6), 0.3);
      if (free(door + side * (F.doorClearM + 1.1 + t.tables * t.pitchM - 0.6))) {
        built.push({ kind: 'heater', x: h.x, z: h.z, facing: front.facing, pick });
        blocks.push(footprint(h, front.out, 0.25, 0.25));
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
        blocks.push(footprint(p, front.out, 0.3, 0.3));
      }
      const otherU = door - (pick > 0.5 ? 1 : -1) * (F.doorClearM + 0.5);
      if (free(otherU)) {
        const p = at(otherU, F.stripM);
        built.push({
          kind: pickOf(b.id, 2) < 0.55 ? 'crates' : 'planters',
          x: p.x,
          z: p.z,
          facing: front.facing,
          pick: pickOf(b.id, 3),
        });
        blocks.push(footprint(p, front.out, 0.45, 0.34));
      }
    }
    /* A bank of parcel lockers on one front in five, at the far end of the strip. */
    if (pickOf(b.id, 4) < 0.2) {
      const u = door > 0 ? -half + 0.7 : half - 0.7;
      if (free(u)) {
        const p = at(u, 0.24);
        built.push({ kind: 'lockers', x: p.x, z: p.z, facing: front.facing, pick });
        blocks.push(footprint(p, front.out, 0.65, 0.22));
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
  return { tables, chairs, boards, built, blocks };
}
