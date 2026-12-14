/**
 * The glass threshold as something a raccoon walks through, or does not (W-03).
 *
 * Pure. A threshold gives: the hole to cut in the wall it stands on, the
 * colliders of its closed panes, the colliders of the terrace's edge, and the
 * arena stretched to take in the terrace. The boxes are the same `Bounds`
 * the rest of the sim collides with, so they are appended to an interior's
 * obstacles and nothing else changes.
 */

import { THRESHOLD, type PlanterSlot, type ThresholdDef } from '@roomate/content';
import type { Bounds, Obstacles } from '../world/collision.js';

export interface ThresholdPane {
  readonly index: number;
  /** Centre of the pane on the wall line. */
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly open: boolean;
}

export interface ThresholdGeometry {
  readonly length: number;
  /** True when the wall line runs along X. */
  readonly alongX: boolean;
  /** Unit vector along the line, and the unit vector pointing outside. */
  readonly dir: readonly [number, number];
  readonly out: readonly [number, number];
  readonly panes: readonly ThresholdPane[];
}

export function thresholdGeometry(def: ThresholdDef): ThresholdGeometry {
  const dx = def.to[0] - def.from[0];
  const dz = def.to[1] - def.from[1];
  const length = Math.hypot(dx, dz);
  const dir: readonly [number, number] = [dx / length, dz / length];
  /* Left of from→to, seen from above with +z towards the viewer, is (dz, -dx). */
  const out: readonly [number, number] = [dir[1] * def.outside, -dir[0] * def.outside];
  const width = length / def.panes;
  const panes = Array.from({ length: def.panes }, (_, index) => ({
    index,
    x: def.from[0] + dir[0] * width * (index + 0.5),
    z: def.from[1] + dir[1] * width * (index + 0.5),
    width,
    open: def.open.includes(index),
  }));
  return { length, alongX: Math.abs(dx) > Math.abs(dz), dir, out, panes };
}

function lineBox(ax: number, az: number, bx: number, bz: number, thickness: number): Bounds {
  const half = thickness / 2;
  return {
    minX: Math.min(ax, bx) - half,
    maxX: Math.max(ax, bx) + half,
    minZ: Math.min(az, bz) - half,
    maxZ: Math.max(az, bz) + half,
  };
}

/** The hole a threshold needs in a wall that runs from `wallFrom`: for `WallDef.openings`. */
export function thresholdWallOpening(
  def: ThresholdDef,
  wallFrom: readonly [number, number],
): { at: number; width: number } {
  const geometry = thresholdGeometry(def);
  const midX = (def.from[0] + def.to[0]) / 2;
  const midZ = (def.from[1] + def.to[1]) / 2;
  return { at: Math.hypot(midX - wallFrom[0], midZ - wallFrom[1]), width: geometry.length };
}

/** The four corners of the terrace floor, or null when there is none. */
export function terraceBounds(def: ThresholdDef): Bounds | null {
  if (def.terrace === null) return null;
  const { out } = thresholdGeometry(def);
  const farFromX = def.from[0] + out[0] * def.terrace.depth;
  const farFromZ = def.from[1] + out[1] * def.terrace.depth;
  const farToX = def.to[0] + out[0] * def.terrace.depth;
  const farToZ = def.to[1] + out[1] * def.terrace.depth;
  return {
    minX: Math.min(def.from[0], def.to[0], farFromX, farToX),
    maxX: Math.max(def.from[0], def.to[0], farFromX, farToX),
    minZ: Math.min(def.from[1], def.to[1], farFromZ, farToZ),
    maxZ: Math.max(def.from[1], def.to[1], farFromZ, farToZ),
  };
}

/**
 * What blocks: every closed pane, and the rail or planter round the three
 * outer edges of the terrace. An open pane adds nothing, so a raccoon walks
 * through exactly where the glass is open.
 */
export function thresholdObstacles(def: ThresholdDef): Bounds[] {
  const geometry = thresholdGeometry(def);
  const boxes: Bounds[] = [];
  for (const pane of geometry.panes) {
    if (pane.open) continue;
    const half = pane.width / 2;
    boxes.push(
      lineBox(
        pane.x - geometry.dir[0] * half,
        pane.z - geometry.dir[1] * half,
        pane.x + geometry.dir[0] * half,
        pane.z + geometry.dir[1] * half,
        THRESHOLD.glassThickness,
      ),
    );
  }
  const terrace = def.terrace;
  if (terrace !== null && terrace.edge !== 'open') {
    const [ox, oz] = geometry.out;
    const thick = terrace.edge === 'planter' ? 0.5 : THRESHOLD.railThickness;
    const a = def.from;
    const b = def.to;
    const fa = [a[0] + ox * terrace.depth, a[1] + oz * terrace.depth] as const;
    const fb = [b[0] + ox * terrace.depth, b[1] + oz * terrace.depth] as const;
    boxes.push(
      lineBox(fa[0], fa[1], fb[0], fb[1], thick),
      lineBox(a[0], a[1], fa[0], fa[1], THRESHOLD.railThickness),
      lineBox(b[0], b[1], fb[0], fb[1], THRESHOLD.railThickness),
    );
  }
  return boxes;
}

/**
 * An interior's obstacles with thresholds added: their colliders appended,
 * and the arena stretched so the terrace is somewhere a raccoon may stand.
 * The interior's own wall must already carry the opening.
 */
export function withThresholds(obstacles: Obstacles, defs: readonly ThresholdDef[]): Obstacles {
  let arena = obstacles.arena;
  const boxes = [...obstacles.boxes];
  for (const def of defs) {
    boxes.push(...thresholdObstacles(def));
    const terrace = terraceBounds(def);
    if (terrace === null) continue;
    /*
     * The arena is one rectangle, so stretching it also takes in the strips
     * beside the terrace. Those are closed off with boxes, so the only way
     * out of the room is through the glass.
     */
    const next = {
      minX: Math.min(arena.minX, terrace.minX),
      maxX: Math.max(arena.maxX, terrace.maxX),
      minZ: Math.min(arena.minZ, terrace.minZ),
      maxZ: Math.max(arena.maxZ, terrace.maxZ),
    };
    const geometry = thresholdGeometry(def);
    if (geometry.alongX) {
      const outsideIsMaxZ = terrace.maxZ > obstacles.arena.maxZ;
      const z0 = outsideIsMaxZ ? obstacles.arena.maxZ : terrace.minZ;
      const z1 = outsideIsMaxZ ? terrace.maxZ : obstacles.arena.minZ;
      if (terrace.minX > next.minX)
        boxes.push({ minX: next.minX, maxX: terrace.minX, minZ: z0, maxZ: z1 });
      if (terrace.maxX < next.maxX)
        boxes.push({ minX: terrace.maxX, maxX: next.maxX, minZ: z0, maxZ: z1 });
    } else {
      const outsideIsMaxX = terrace.maxX > obstacles.arena.maxX;
      const x0 = outsideIsMaxX ? obstacles.arena.maxX : terrace.minX;
      const x1 = outsideIsMaxX ? terrace.maxX : obstacles.arena.minX;
      if (terrace.minZ > next.minZ)
        boxes.push({ minX: x0, maxX: x1, minZ: next.minZ, maxZ: terrace.minZ });
      if (terrace.maxZ < next.maxZ)
        boxes.push({ minX: x0, maxX: x1, minZ: terrace.maxZ, maxZ: next.maxZ });
    }
    arena = next;
  }
  return { boxes, arena };
}

/** The planter slots along the terrace's two side edges, when it asks for them. */
export function thresholdPlanterSlots(def: ThresholdDef, floor: number): PlanterSlot[] {
  const terrace = def.terrace;
  if (terrace === null || terrace.planters === null) return [];
  const geometry = thresholdGeometry(def);
  const [ox, oz] = geometry.out;
  const [dx, dz] = geometry.dir;
  const length = Math.max(0.8, terrace.depth - 0.5);
  const rotY = geometry.alongX ? Math.PI / 2 : 0;
  return [def.from, def.to].map((end, index) => {
    const inward = index === 0 ? 1 : -1;
    return {
      kind: 'balcony-trough' as const,
      x: end[0] + ox * (terrace.depth / 2 + 0.1) + dx * inward * 0.32,
      y: floor + 0.5,
      z: end[1] + oz * (terrace.depth / 2 + 0.1) + dz * inward * 0.32,
      length,
      width: 0.4,
      rotY,
    };
  });
}

/** What is wrong with a threshold, in plain words. Empty when it is sound. */
export function thresholdProblems(def: ThresholdDef): string[] {
  const problems: string[] = [];
  const dx = def.to[0] - def.from[0];
  const dz = def.to[1] - def.from[1];
  if (dx !== 0 && dz !== 0) problems.push(`${def.id} is not on a right-angled wall line`);
  const geometry = thresholdGeometry(def);
  if (def.panes < 1) problems.push(`${def.id} has no panes`);
  for (const index of def.open) {
    if (index < 0 || index >= def.panes)
      problems.push(`${def.id} opens pane ${index}, which it does not have`);
  }
  const openRun = Math.max(0, ...runs(def)) * (geometry.length / Math.max(1, def.panes));
  if (def.open.length > 0 && openRun < THRESHOLD.minOpening) {
    problems.push(`${def.id} opens ${openRun.toFixed(2)} m, too narrow to walk through`);
  }
  if (
    def.terrace !== null &&
    def.terrace.edge !== 'open' &&
    def.terrace.edgeHeight < THRESHOLD.minRailHeight &&
    def.terrace.edge !== 'planter'
  ) {
    problems.push(`${def.id} has a rail lower than ${THRESHOLD.minRailHeight} m`);
  }
  return problems;
}

/** Lengths, in panes, of each unbroken run of open panes. */
function runs(def: ThresholdDef): number[] {
  const out: number[] = [];
  let run = 0;
  for (let i = 0; i < def.panes; i += 1) {
    if (def.open.includes(i)) run += 1;
    else {
      if (run > 0) out.push(run);
      run = 0;
    }
  }
  if (run > 0) out.push(run);
  return out;
}
