/**
 * What is in memory, and at what detail.
 *
 * A district is divided into cells — its blocks — and a cell is drawn at one
 * of three levels of detail, or not at all. The rule that keeps this cheap is
 * that **instance buffers are rebuilt only when a cell changes tier**, never
 * per frame: walking down a street costs a handful of rebuilds, standing
 * still costs nothing.
 *
 * Hysteresis is not a nicety here. Without it a player standing on a tier
 * boundary rebuilds a cell every frame, which is exactly the stall this whole
 * design exists to avoid.
 */

import { buildingParts, dressingParts, type KitInstance, type LodTier } from './kit.js';
import type { DistrictLayout, Rect } from './types.js';

export interface LodTuning {
  /** Metres. Nearer than this, everything is drawn. */
  readonly near: number;
  readonly mid: number;
  /** Beyond this a cell is not drawn at all. */
  readonly cull: number;
  /** How far past a boundary a cell keeps its old tier. */
  readonly hysteresis: number;
}

export interface CellPlan {
  readonly id: string;
  readonly tier: LodTier | null;
  readonly distance: number;
}

export interface DistrictPlan {
  readonly cells: readonly CellPlan[];
  /** True when at least one cell changed tier since the plan passed in. */
  readonly changed: boolean;
}

export interface Viewer {
  readonly x: number;
  readonly z: number;
}

/** Metres from a point to the nearest edge of a rectangle; 0 when inside. */
export function distanceToRect(rect: Rect, viewer: Viewer): number {
  const dx = Math.max(rect.x - viewer.x, 0, viewer.x - (rect.x + rect.width));
  const dz = Math.max(rect.z - viewer.z, 0, viewer.z - (rect.z + rect.depth));
  return Math.hypot(dx, dz);
}

function tierFor(distance: number, previous: LodTier | null, tuning: LodTuning): LodTier | null {
  const slack = (edge: number, outward: boolean): number =>
    outward ? edge + tuning.hysteresis : edge;

  const near = slack(tuning.near, previous === 'near');
  const mid = slack(tuning.mid, previous === 'near' || previous === 'mid');
  const cull = slack(tuning.cull, previous !== null);

  if (distance <= near) return 'near';
  if (distance <= mid) return 'mid';
  if (distance <= cull) return 'far';
  return null;
}

/**
 * Which cells should be loaded, and at what tier, for a viewer standing
 * here. Pure: give it the previous plan and it tells you whether anything
 * actually has to be rebuilt.
 */
export function planDistrict(
  layout: DistrictLayout,
  viewer: Viewer,
  tuning: LodTuning,
  previous?: DistrictPlan,
): DistrictPlan {
  const before = new Map<string, LodTier | null>();
  for (const cell of previous?.cells ?? []) before.set(cell.id, cell.tier);

  let changed = previous === undefined;
  const cells: CellPlan[] = layout.blocks.map((block) => {
    const distance = distanceToRect(block, viewer);
    const tier = tierFor(distance, before.get(block.id) ?? null, tuning);
    if (before.get(block.id) !== tier) changed = true;
    return { id: block.id, tier, distance };
  });

  return { cells, changed };
}

/** Every box to draw for one cell, buildings and street furniture together. */
export function cellInstances(
  layout: DistrictLayout,
  cellId: string,
  tier: LodTier,
): readonly KitInstance[] {
  const palette = layout.def.palette;
  const out: KitInstance[] = [];
  for (const building of layout.buildings) {
    if (!building.lotId.startsWith(`${cellId}-`)) continue;
    out.push(...buildingParts(building, tier, palette.glass, palette.nightGlow));
  }
  for (const item of layout.dressing) {
    if (!item.id.startsWith(`${cellId}-`)) continue;
    out.push(...dressingParts(item, tier, palette.trim, palette.pavement));
  }
  return out;
}

/** Every box for a whole plan, in cell order. What the renderer uploads. */
export function planInstances(layout: DistrictLayout, plan: DistrictPlan): readonly KitInstance[] {
  const out: KitInstance[] = [];
  for (const cell of plan.cells) {
    if (cell.tier === null) continue;
    out.push(...cellInstances(layout, cell.id, cell.tier));
  }
  return out;
}

/**
 * Instances grouped by whatever key the renderer says they batch under.
 *
 * It used to group by kit part, which is one `InstancedMesh` per part and so
 * nineteen draw calls for a street made of three materials and two shapes.
 * The renderer knows which parts share a material and a geometry, so it
 * supplies the key and this stays data.
 */
export function groupBy(
  instances: readonly KitInstance[],
  keyOf: (instance: KitInstance) => string,
): ReadonlyMap<string, readonly KitInstance[]> {
  const groups = new Map<string, KitInstance[]>();
  for (const instance of instances) {
    const key = keyOf(instance);
    const list = groups.get(key);
    if (list === undefined) groups.set(key, [instance]);
    else list.push(instance);
  }
  return groups;
}
