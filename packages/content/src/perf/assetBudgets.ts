/**
 * What one imported model may cost, by kind and level of detail: the
 * contract the asset intake script (`pnpm asset:intake`, `tools/perf/`)
 * reduces every model to, and that `pnpm asset:check` measures a model
 * against. `docs/design/ASSET-INTAKE.md` documents the interface.
 *
 * Where the numbers come from: R-28 in `docs/IDEAS.md` (a lamp under 1,500
 * triangles, a planter under 800, a bench under 1,200), `docs/RESEARCH.md`
 * "Budgets to keep" (repeated props under 2,000 at LOD0), `docs/BUILD_SPEC.md`
 * (a character at 12,000 triangles, one material, one 1024 px texture) and
 * the vehicle budgets in `vehicleBudgets.ts`, which vehicles use as they are.
 * Mid tier: a low or high tier device picks a level, it does not get a
 * different file.
 */

import { VEHICLE_BUDGETS, type VehicleBudgetClass } from './vehicleBudgets.js';

/** The levels an intake writes. `hero` only for vehicles, and only when asked. */
export type AssetLevel = 'hero' | 'lod0' | 'lod1' | 'lod2';

export interface AssetLevelBudget {
  readonly triangles: number;
  /** Longest side of any texture at this level, in pixels. */
  readonly textureSize: number;
}

export interface AssetKindBudget {
  readonly label: string;
  readonly examples: string;
  readonly levels: Readonly<Partial<Record<AssetLevel, AssetLevelBudget>>> & {
    readonly lod0: AssetLevelBudget;
    readonly lod1: AssetLevelBudget;
    readonly lod2: AssetLevelBudget;
  };
  /** Materials at LOD0, which is draw calls per copy. */
  readonly materials: number;
  /** The whole set of files as written (every level, meshopt and KTX2), in bytes. */
  readonly downloadBytes: number;
}

export type StaticAssetKind =
  | 'character'
  | 'prop-small'
  | 'prop'
  | 'furniture'
  | 'tree'
  | 'building';

export type AssetKind = StaticAssetKind | `vehicle-${VehicleBudgetClass}`;

const at = (triangles: number, textureSize: number): AssetLevelBudget => ({
  triangles,
  textureSize,
});

const STATIC: Readonly<Record<StaticAssetKind, AssetKindBudget>> = {
  character: {
    label: 'Character',
    examples: 'a raccoon, a keeper, a crowd body; skinned, one material',
    levels: { lod0: at(12_000, 1024), lod1: at(5_000, 512), lod2: at(1_500, 256) },
    materials: 1,
    /* Each level carries the clips (about 300 KB for ten) until levels share one clip file. */
    downloadBytes: 2_000_000,
  },
  'prop-small': {
    label: 'Small prop, repeated',
    examples: 'street lamp, bollard, bin, hydrant, planter, bench, sign',
    levels: { lod0: at(1_200, 512), lod1: at(500, 256), lod2: at(120, 128) },
    materials: 2,
    downloadBytes: 250_000,
  },
  prop: {
    label: 'Prop, repeated',
    examples: 'bus shelter, kiosk, market stall, cash machine, scooter rack',
    levels: { lod0: at(2_000, 1024), lod1: at(800, 512), lod2: at(200, 256) },
    materials: 3,
    downloadBytes: 500_000,
  },
  furniture: {
    label: 'Furniture, few copies',
    examples: 'sofa, bed, counter, hospital bed, shelving, appliance',
    levels: { lod0: at(5_000, 1024), lod1: at(2_000, 512), lod2: at(500, 256) },
    materials: 3,
    downloadBytes: 800_000,
  },
  tree: {
    label: 'Tree or large plant',
    examples: 'street tree, park tree, hedge block, palm; a card stand-in past LOD2',
    levels: { lod0: at(8_000, 1024), lod1: at(2_500, 512), lod2: at(600, 256) },
    materials: 2,
    downloadBytes: 900_000,
  },
  building: {
    label: 'Building piece',
    examples: 'facade bay, shopfront, roof unit, a whole small building',
    levels: { lod0: at(20_000, 2048), lod1: at(6_000, 1024), lod2: at(1_200, 512) },
    materials: 4,
    downloadBytes: 2_000_000,
  },
};

function vehicleKind(name: VehicleBudgetClass): AssetKindBudget {
  const vehicle = VEHICLE_BUDGETS[name];
  const level = (key: AssetLevel): AssetLevelBudget => {
    const source = vehicle.levels[key];
    /* A shared-atlas level keeps whatever small map the model brings, capped. */
    return at(source.triangles, source.textureSize === 0 ? 256 : source.textureSize);
  };
  return {
    label: `Vehicle: ${vehicle.label.toLowerCase()}`,
    examples: vehicle.examples,
    levels: { hero: level('hero'), lod0: level('lod0'), lod1: level('lod1'), lod2: level('lod2') },
    materials: vehicle.levels.lod0.materials,
    downloadBytes: vehicle.downloadBytes,
  };
}

export const ASSET_BUDGETS: Readonly<Record<AssetKind, AssetKindBudget>> = {
  ...STATIC,
  'vehicle-car': vehicleKind('car'),
  'vehicle-large': vehicleKind('large'),
  'vehicle-motorcycle': vehicleKind('motorcycle'),
  'vehicle-scooter': vehicleKind('scooter'),
  'vehicle-bicycle': vehicleKind('bicycle'),
};

export function isAssetKind(value: string): value is AssetKind {
  return Object.hasOwn(ASSET_BUDGETS, value);
}

/**
 * The licences the intake accepts, as SPDX ids. Anything else is refused,
 * and so is a model with no licence (CLAUDE.md §12). `ROOMATE-owned` is our
 * own modelling or a paid generation we own outright (the Meshy output).
 */
export const INTAKE_LICENCES = {
  'CC0-1.0': { credit: false },
  'CC-BY-4.0': { credit: true },
  'CC-BY-3.0': { credit: true },
  'ROOMATE-owned': { credit: false },
} as const;

export type IntakeLicence = keyof typeof INTAKE_LICENCES;

export function isIntakeLicence(value: string): value is IntakeLicence {
  return Object.hasOwn(INTAKE_LICENCES, value);
}
