/**
 * The seam with Lane 10's building kit: an assembled building's own records
 * become planting keepouts, and its planting slots are filled.
 *
 * The shapes below are the fields of Lane 10's `AssembledBuilding`
 * (`packages/world/src/building/types.ts`) that planting reads, written
 * structurally so an assembled building is passed straight in. What they
 * guarantee (the founder: "every building works"): nothing grows on a door,
 * across a drive or path mouth, in a lobby, or on a lift landing, at the
 * level it stands on.
 */

import type { ClimateBand } from '@roomate/content';
import type { Bounds } from '../district/types.js';
import { hedgeAlong, plantSlot } from './rules.js';
import { atGround } from './keepout.js';
import type { Keepouts, LawnRecord, PlantRecord, Point } from './types.js';

export interface BuildingForPlanting {
  /** What a raccoon cannot walk through, world, axis-aligned. */
  readonly colliders: readonly Bounds[];
  readonly doors: readonly {
    readonly x: number;
    readonly z: number;
    readonly rotationY: number;
    readonly width: number;
  }[];
  /** Mouths of drives and paths at the street edge. */
  readonly access: readonly {
    readonly kind: 'drive' | 'path';
    readonly x: number;
    readonly z: number;
    readonly width: number;
    readonly rotationY: number;
  }[];
  readonly lifts: readonly {
    readonly x: number;
    readonly z: number;
    readonly rotationY: number;
    /** The landing doors' outer face, metres from the car's middle along `rotationY`. */
    readonly landing: number;
    readonly door: { readonly width: number };
    readonly stops: readonly { readonly y: number }[];
  }[];
  readonly lobbies: readonly {
    readonly bounds: Bounds;
    readonly y0: number;
    readonly y1: number;
  }[];
  readonly planting: readonly {
    readonly id: string;
    readonly kind: 'bed' | 'tree' | 'hedge' | 'planter';
    readonly bounds: Bounds;
    readonly y: number;
  }[];
}

/** How deep in front of a lift's doors people wait and step out, metres. */
const LANDING_APRON = 1.8;
/** How far each way from a drive or path mouth is kept clear, metres. */
const ACCESS_DEPTH = 3;
/** Levels closer than this are the same floor. */
const SAME_LEVEL = 0.6;

/** The rectangle a run of `depth` metres covers ahead of a point, facing `rotationY`. */
function ahead(at: Point, rotationY: number, offset: number, width: number, depth: number): Bounds {
  const fx = Math.sin(rotationY);
  const fz = Math.cos(rotationY);
  const cx = at.x + fx * (offset + depth / 2);
  const cz = at.z + fz * (offset + depth / 2);
  const halfX = (Math.abs(fx) * depth + Math.abs(fz) * width) / 2;
  const halfZ = (Math.abs(fz) * depth + Math.abs(fx) * width) / 2;
  return { minX: cx - halfX, maxX: cx + halfX, minZ: cz - halfZ, maxZ: cz + halfZ };
}

/**
 * The keepouts a building sets for planting at one level: its colliders and
 * doors on the ground, its drive and path mouths, and at every level its
 * lobbies and the landing in front of each lift that stops there.
 */
export function keepoutsOfBuilding(building: BuildingForPlanting, level = 0): Keepouts {
  const ground = Math.abs(level) < SAME_LEVEL;
  const openings: Bounds[] = [];
  for (const lobby of building.lobbies) {
    if (level >= lobby.y0 - SAME_LEVEL && level <= lobby.y1) openings.push(lobby.bounds);
  }
  for (const lift of building.lifts) {
    if (!lift.stops.some((stop) => Math.abs(stop.y - level) < SAME_LEVEL)) continue;
    openings.push(ahead(lift, lift.rotationY, lift.landing, lift.door.width + 0.6, LANDING_APRON));
  }
  if (ground) {
    for (const mouth of building.access) {
      /* Both ways from the mouth: the drive in, and the dropped kerb out. */
      openings.push(
        ahead(mouth, mouth.rotationY, -ACCESS_DEPTH, mouth.width + 0.4, ACCESS_DEPTH * 2),
      );
    }
  }
  return {
    roads: [],
    footprints: ground ? wallsOf(building) : [],
    doors: ground ? building.doors.map((door) => ({ x: door.x, z: door.z })) : [],
    openings,
  };
}

/**
 * A building's colliders without the ones its planting slots already own:
 * the kit gives its stand-in hedges and trunks a collider of their own, and
 * that is the very ground the library plants, so it is not a wall to keep
 * off. The library's own `plantObstacles` collides there instead.
 */
export function wallsOf(building: BuildingForPlanting): readonly Bounds[] {
  const overlaps = (a: Bounds, b: Bounds): boolean =>
    a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ;
  return building.colliders.filter(
    (collider) =>
      !building.planting.some((slot) => atGround(slot.y) && overlaps(collider, slot.bounds)),
  );
}

/** Two keepout sets as one: the street's and a building's. */
export function mergeKeepouts(a: Keepouts, b: Keepouts): Keepouts {
  return {
    roads: [...a.roads, ...b.roads],
    footprints: [...a.footprints, ...b.footprints],
    doors: [...a.doors, ...b.doors],
    openings: [...a.openings, ...b.openings],
  };
}

/**
 * Fill every planting slot Lane 10's kit left on a building: a tree in a
 * tree slot, a clipped hedge down a hedge slot's long side, a tidy bed, a
 * planter. Each slot is planted against the keepouts of its own level, so
 * a roof bed never covers the lift landing beside it.
 */
export function plantBuilding(
  building: BuildingForPlanting,
  band: ClimateBand,
  street: Keepouts = { roads: [], footprints: [], doors: [], openings: [] },
): { readonly plants: readonly PlantRecord[]; readonly lawns: readonly LawnRecord[] } {
  const plants: PlantRecord[] = [];
  const lawns: LawnRecord[] = [];
  for (const slot of building.planting) {
    const own = keepoutsOfBuilding(building, slot.y);
    /* The slot sits on the building's own lot, so the building's colliders
       stand round it, not under it. */
    const keepouts = mergeKeepouts(
      slot.y === 0 ? street : { ...street, roads: [], footprints: [] },
      own,
    );
    const b = slot.bounds;
    const x = (b.minX + b.maxX) / 2;
    const z = (b.minZ + b.maxZ) / 2;
    const width = b.maxX - b.minX;
    const depth = b.maxZ - b.minZ;
    const geometry = { id: slot.id, x, z, y: slot.y, width, depth };
    switch (slot.kind) {
      case 'tree': {
        const filled = plantSlot('tree-pit', geometry, band, keepouts);
        /* A garden tree stands in the ground, not in a pit. */
        plants.push(...filled.plants.map(({ container: _pit, ...record }) => record));
        break;
      }
      case 'hedge': {
        const alongX = width >= depth;
        const from = alongX ? { x: b.minX, z } : { x, z: b.minZ };
        const to = alongX ? { x: b.maxX, z } : { x, z: b.maxZ };
        plants.push(
          ...hedgeAlong({ id: slot.id, band, setting: 'front-garden', keepouts }, from, to, {
            height: Math.min(width, depth) > 1 ? 'tall' : 'low',
          }).map((record) => ({ ...record, y: slot.y })),
        );
        break;
      }
      case 'bed':
      case 'planter': {
        const filled = plantSlot(slot.kind, geometry, band, keepouts);
        plants.push(...filled.plants);
        lawns.push(...filled.lawns);
        break;
      }
    }
  }
  return { plants, lawns };
}
