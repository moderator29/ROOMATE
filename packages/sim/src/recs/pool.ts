/**
 * The pool as a thing in the world (W-06).
 *
 * Pure. A pool gives: what is wrong with it (no coping, no way out), the
 * collider a walker goes round, the anchors a swimmer gets in and out at,
 * the depth under any point, where its loungers and lights go, and the shape
 * of a ripple at a moment in time.
 */

import { POOL_KIT, type PoolDef, type PoolExit, type PoolSide } from '@roomate/content';
import type { Bounds } from '../world/collision.js';

const NORMAL: Readonly<Record<PoolSide, readonly [number, number]>> = {
  north: [0, -1],
  south: [0, 1],
  east: [1, 0],
  west: [-1, 0],
};

/** The water's own rectangle. */
export function poolWater(def: PoolDef): Bounds {
  return {
    minX: def.x - def.width / 2,
    maxX: def.x + def.width / 2,
    minZ: def.z - def.depth / 2,
    maxZ: def.z + def.depth / 2,
  };
}

/** The water and its coping: the footprint of the whole pool. */
export function poolFootprint(def: PoolDef): Bounds {
  const water = poolWater(def);
  return {
    minX: water.minX - def.coping,
    maxX: water.maxX + def.coping,
    minZ: water.minZ - def.coping,
    maxZ: water.maxZ + def.coping,
  };
}

/**
 * What a walker collides with: the water. The coping is paving, and is
 * walked on; the water is not, so a raccoon goes round it until he gets in
 * at an exit.
 */
export function poolObstacles(def: PoolDef): Bounds[] {
  return [poolWater(def)];
}

/** A point on a side of the water, `along` from -0.5 to 0.5 of that side. */
function onSide(
  def: PoolDef,
  side: PoolSide,
  along: number,
  out: number,
): { x: number; z: number } {
  const [nx, nz] = NORMAL[side];
  const span = nx === 0 ? def.width : def.depth;
  return {
    x: def.x + nx * (def.width / 2 + out) + (nx === 0 ? along * span : 0),
    z: def.z + nz * (def.depth / 2 + out) + (nz === 0 ? along * span : 0),
  };
}

export interface PoolAnchor {
  readonly kind: PoolExit['kind'];
  /** Where a raccoon stands on the coping to get in. */
  readonly x: number;
  readonly z: number;
  /** Radians about Y, 0 is +Z: facing the water. */
  readonly facing: number;
  /** Where he is once in the water. */
  readonly waterX: number;
  readonly waterZ: number;
}

/** The swim anchors: one per exit, on the coping, facing the water. */
export function poolAnchors(def: PoolDef): PoolAnchor[] {
  return def.exits.map((exit) => {
    const [nx, nz] = NORMAL[exit.side];
    const stand = onSide(def, exit.side, exit.along, def.coping + 0.35);
    const inWater = onSide(def, exit.side, exit.along, -1);
    return {
      kind: exit.kind,
      x: stand.x,
      z: stand.z,
      facing: Math.atan2(-nx, -nz),
      waterX: inWater.x,
      waterZ: inWater.z,
    };
  });
}

/** How deep the water is under a point: the floor slopes from the shallow end to the deep end. */
export function poolDepthAt(def: PoolDef, x: number, z: number): number {
  const [nx, nz] = NORMAL[def.deepEnd];
  const span = nx === 0 ? def.depth : def.width;
  const along = ((x - def.x) * nx + (z - def.z) * nz) / span + 0.5;
  const t = Math.min(1, Math.max(0, along));
  return def.shallow + (def.deep - def.shallow) * t;
}

/** True where a swimmer has enough water to swim rather than wade. */
export function poolSwimmable(def: PoolDef, x: number, z: number): boolean {
  const water = poolWater(def);
  if (x < water.minX || x > water.maxX || z < water.minZ || z > water.maxZ) return false;
  return poolDepthAt(def, x, z) >= POOL_KIT.swimDepth;
}

export interface PoolSpot {
  readonly x: number;
  readonly z: number;
  /** Radians about Y. */
  readonly rotY: number;
}

/** Where the loungers stand: in a row along one side, feet towards the water. */
export function poolLoungers(def: PoolDef): PoolSpot[] {
  const [nx, nz] = NORMAL[def.loungerSide];
  const span = nx === 0 ? def.width : def.depth;
  const kit = POOL_KIT.lounger;
  const fit = Math.min(def.loungers, Math.max(0, Math.floor(span / kit.spacing)));
  return Array.from({ length: fit }, (_, i) => {
    const along = fit === 1 ? 0 : ((i - (fit - 1) / 2) * kit.spacing) / span;
    const at = onSide(def, def.loungerSide, along, def.coping + kit.gap + kit.length / 2);
    return { x: at.x, z: at.z, rotY: Math.atan2(nx, nz) };
  });
}

/** Where the underwater lights are: on the two long walls, evenly spaced. */
export function poolLights(def: PoolDef): { x: number; z: number }[] {
  const long = def.width >= def.depth;
  const sides: readonly PoolSide[] = long ? ['north', 'south'] : ['east', 'west'];
  const each = Math.ceil(def.lights / 2);
  const spots: { x: number; z: number }[] = [];
  for (const side of sides) {
    for (let i = 0; i < each && spots.length < def.lights; i += 1) {
      spots.push(onSide(def, side, (i + 0.5) / each - 0.5, -0.25));
    }
  }
  return spots;
}

/** What is wrong with a pool, in plain words. Empty when it is sound. */
export function poolProblems(def: PoolDef): string[] {
  const problems: string[] = [];
  if (def.coping < POOL_KIT.copingMin || def.coping > POOL_KIT.copingMax) {
    problems.push(
      `${def.id} has a coping of ${def.coping} m; the kit asks for ${POOL_KIT.copingMin} to ${POOL_KIT.copingMax}`,
    );
  }
  if (def.exits.length === 0) problems.push(`${def.id} has no way out`);
  if (def.shallow < POOL_KIT.shallowMin) problems.push(`${def.id} is too shallow to stand in`);
  if (def.deep > POOL_KIT.deepMax) problems.push(`${def.id} is deeper than ${POOL_KIT.deepMax} m`);
  if (def.deep < def.shallow) problems.push(`${def.id} is deeper at its shallow end`);
  if (def.width < 2 || def.depth < 2) problems.push(`${def.id} is too small to get into`);
  if (def.lights < 1) problems.push(`${def.id} has no underwater light`);
  for (const exit of def.exits) {
    if (exit.side === def.infinityEdge)
      problems.push(`${def.id} has ${exit.kind} on its infinity edge`);
    if (Math.abs(exit.along) > 0.5)
      problems.push(`${def.id} has ${exit.kind} off the end of its side`);
  }
  if (def.loungerSide === def.infinityEdge && def.loungers > 0) {
    problems.push(`${def.id} sets loungers beyond its infinity edge`);
  }
  return problems;
}

export interface RippleRing {
  /** Radius of the ring, metres. */
  readonly radius: number;
  /** How strong it still is, 1 fresh and 0 gone. */
  readonly strength: number;
}

/**
 * The rings of a ripple, `seconds` after something entered the water. They
 * spread at a steady speed, follow one another, and fade to nothing.
 */
export function rippleRings(seconds: number): RippleRing[] {
  if (seconds < 0 || seconds > POOL_KIT.rippleSeconds) return [];
  const rings: RippleRing[] = [];
  for (let i = 0; i < POOL_KIT.rippleRings; i += 1) {
    const age = seconds - i * 0.28;
    if (age <= 0) continue;
    const strength = Math.max(0, 1 - age / POOL_KIT.rippleSeconds) * (1 - i * 0.22);
    if (strength > 0) rings.push({ radius: 0.15 + age * POOL_KIT.rippleSpeed, strength });
  }
  return rings;
}
