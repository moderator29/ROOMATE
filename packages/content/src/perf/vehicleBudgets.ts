/**
 * What one vehicle may cost, at each distance, and what the traffic in one
 * street view and the showroom may cost together.
 *
 * The founder, 14 December (`2026-12-14-vehicle-collection-and-directives.md`
 * §6): "Vehicles must look good at close range and at normal street
 * distance … Distant traffic should not consume the same resources as a
 * vehicle the player is inspecting." So every vehicle ships as a set:
 *
 * - **hero**: the showroom and the player's own vehicle up close. Interior,
 *   separate doors and wheels, 2K maps. One on screen at a time.
 * - **lod0**: street distance near the camera. Exterior and a simple interior
 *   seen through the glass, wheels that turn.
 * - **lod1**: mid distance. No interior, glass opaque and tinted, wheels kept.
 * - **lod2**: far. One merged mesh, one material on a shared atlas.
 * - beyond the last band, a **stand-in**: an instanced card or box group per
 *   class, with light sprites at night; never a full model.
 *
 * Lane 19 sources against these numbers; Lane 23's intake script reduces a
 * source model to them, so a source above `hero` is fine if it decimates
 * cleanly. Paint is a material colour, never a texture, so a paint swap costs
 * nothing. Where these and `docs/design/VEHICLES.md` §4 disagree (a 6,000
 * triangle near car), these win: they were set for the high-gen look and the
 * close inspection the founder asked for, and LOD1 and LOD2 pay for it.
 */

import type { DeviceTier } from './budgets.js';

export type VehicleBudgetClass = 'car' | 'large' | 'motorcycle' | 'scooter' | 'bicycle';

export type VehicleLevel = 'hero' | 'lod0' | 'lod1' | 'lod2';

export interface VehicleLevelBudget {
  /** Triangles for the whole vehicle at this level, wheels and interior included. */
  readonly triangles: number;
  /** Materials, which is draw calls per vehicle (wheels instanced or merged). */
  readonly materials: number;
  /** Longest side of the largest texture, in pixels; 0 means a shared atlas only. */
  readonly textureSize: number;
}

export interface VehicleClassBudget {
  readonly label: string;
  readonly examples: string;
  readonly levels: Readonly<Record<VehicleLevel, VehicleLevelBudget>>;
  /** The whole model set (every level, compressed GLB with KTX2), as downloaded, in bytes. */
  readonly downloadBytes: number;
}

const level = (triangles: number, materials: number, textureSize: number): VehicleLevelBudget => ({
  triangles,
  materials,
  textureSize,
});

/** Mid tier. Low and high scale these through `VEHICLE_TIER`. */
export const VEHICLE_BUDGETS: Readonly<Record<VehicleBudgetClass, VehicleClassBudget>> = {
  car: {
    label: 'Car',
    examples: 'hatchback, saloon, coupe, SUV, convertible, supercar, taxi',
    levels: {
      hero: level(50_000, 8, 2048),
      lod0: level(10_000, 4, 1024),
      lod1: level(3_000, 2, 512),
      lod2: level(600, 1, 0),
    },
    downloadBytes: 3_000_000,
  },
  large: {
    label: 'Large',
    examples: 'pickup, van, delivery van, bus, fire engine',
    levels: {
      hero: level(60_000, 8, 2048),
      lod0: level(14_000, 4, 1024),
      lod1: level(3_500, 2, 512),
      lod2: level(800, 1, 0),
    },
    downloadBytes: 3_500_000,
  },
  motorcycle: {
    label: 'Motorcycle',
    examples: 'superbike, sports, naked, cruiser, adventure, cafe racer, commuter',
    levels: {
      hero: level(40_000, 6, 2048),
      lod0: level(8_000, 3, 1024),
      lod1: level(2_000, 2, 512),
      lod2: level(400, 1, 0),
    },
    downloadBytes: 2_500_000,
  },
  scooter: {
    label: 'Scooter',
    examples: 'maxi-scooter, retro, electric, everyday',
    levels: {
      hero: level(25_000, 5, 2048),
      lod0: level(6_000, 3, 1024),
      lod1: level(1_500, 2, 512),
      lod2: level(300, 1, 0),
    },
    downloadBytes: 1_800_000,
  },
  bicycle: {
    label: 'Bicycle',
    examples: 'city, road, cruiser, e-bike; spokes as an alpha texture from LOD1',
    levels: {
      hero: level(20_000, 4, 1024),
      lod0: level(5_000, 2, 1024),
      lod1: level(1_200, 1, 512),
      lod2: level(250, 1, 0),
    },
    downloadBytes: 1_200_000,
  },
};

export interface VehicleTier {
  /** Multiplies every triangle budget above. */
  readonly triangleScale: number;
  /** Where lod0 ends, lod1 ends and lod2 ends, in metres from the camera; past the last, the stand-in. */
  readonly bandsM: readonly [number, number, number];
  /** The largest texture any vehicle may load on this tier, in pixels. */
  readonly maxTextureSize: number;
  /** The most vehicles drawn at each level in one view; the rest drop a level. */
  readonly maxAtLevel: Readonly<Record<'lod0' | 'lod1' | 'lod2', number>>;
}

export const VEHICLE_TIER: Readonly<Record<DeviceTier, VehicleTier>> = {
  low: {
    triangleScale: 0.5,
    bandsM: [15, 40, 100],
    maxTextureSize: 1024,
    maxAtLevel: { lod0: 2, lod1: 8, lod2: 20 },
  },
  mid: {
    triangleScale: 1,
    bandsM: [25, 60, 150],
    maxTextureSize: 2048,
    maxAtLevel: { lod0: 4, lod1: 10, lod2: 30 },
  },
  high: {
    triangleScale: 1.6,
    bandsM: [35, 90, 220],
    maxTextureSize: 2048,
    maxAtLevel: { lod0: 6, lod1: 14, lod2: 40 },
  },
};

/** Everything traffic and parked vehicles may cost together in one street view, mid tier. */
export const TRAFFIC_BUDGET = {
  triangles: 90_000,
  drawCalls: 20,
  /** GPU texture memory for every vehicle model loaded at once, in MB. */
  textureMB: 40,
} as const;

/**
 * The 360° showroom (Lane 25): one hero vehicle, its stage and its room. Two
 * heroes side by side for Compare. Measured as a scene by the harness once
 * the showroom is in `tools/perf/scenes.ts`.
 */
export const SHOWROOM_BUDGET = {
  drawCalls: 60,
  triangles: 160_000,
  textureMB: 96,
  /** One hero, or two in Compare. */
  heroes: 2,
} as const;
