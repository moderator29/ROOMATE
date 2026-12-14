/**
 * The pool kit (W-06 in `docs/IDEAS.md`).
 *
 * "A pool drawn as a blue box is the fastest way to look cheap." A pool here
 * is a rectangle and a depth, and from those two the kit makes everything a
 * pool has: a coping stone of 0.3 to 0.4 m all round, a tiled basin that
 * slopes from the shallow end to the deep end, steps and a ladder, an
 * optional infinity edge, underwater lights, a water surface, loungers and
 * towels, a collider to walk round and anchors to swim from.
 *
 * Shaped to sit beside `InteriorObjectDef`: an id, a centre, a width and a
 * depth in the place's own metres. Lane 27 owns pools, with Lane 26 for
 * private ones and Lane 2 for lakes: `docs/design/recs/W-06.md`.
 */

export type PoolSide = 'north' | 'south' | 'east' | 'west';

export type PoolExitKind = 'steps' | 'ladder';

export interface PoolExit {
  readonly kind: PoolExitKind;
  /** The side of the pool it is on. North is -z, east is +x. */
  readonly side: PoolSide;
  /** Where along that side, -0.5 to 0.5 of its length. */
  readonly along: number;
}

export interface PoolDef {
  readonly id: string;
  /** Centre of the water, in the place's own metres. */
  readonly x: number;
  readonly z: number;
  /** Size of the water along x and along z. */
  readonly width: number;
  readonly depth: number;
  /** Height of the paving the pool is set in. */
  readonly level: number;
  /** Depth of the water at each end, metres. The floor slopes between them. */
  readonly shallow: number;
  readonly deep: number;
  /** Which end is deep. */
  readonly deepEnd: PoolSide;
  /** Width of the coping stone, metres: 0.3 to 0.4. */
  readonly coping: number;
  readonly exits: readonly PoolExit[];
  /** The side where water runs over the edge, or null. */
  readonly infinityEdge: PoolSide | null;
  /** Underwater lights, spaced along the long sides. */
  readonly lights: number;
  /** Loungers set out along one side, each with a towel. */
  readonly loungers: number;
  readonly loungerSide: PoolSide;
}

/** The limits the kit holds every pool to. */
export const POOL_KIT = {
  copingMin: 0.3,
  copingMax: 0.4,
  /** How far the water sits below the coping, metres. */
  freeboard: 0.12,
  /** A step's going and rise. */
  stepGoing: 0.32,
  stepRise: 0.19,
  stepsWidth: 1.6,
  ladderWidth: 0.55,
  /** The least water a swimmer needs under them. */
  swimDepth: 1.1,
  shallowMin: 0.6,
  deepMax: 2.6,
  /** Lounger footprint and the gap from the coping. */
  lounger: { width: 0.7, length: 1.95, gap: 0.9, spacing: 1.25 },
  /** The basin's tile at the shallow end and at the deep end: turquoise, deepening. */
  floorShallow: '#63d0d2',
  floorDeep: '#2f9fb4',
  waterTint: '#7fe0e4',
  /** How see-through the surface is. */
  waterOpacity: 0.55,
  /** The scrolling light pattern on the basin: metres per repeat, metres a second. */
  causticScale: 1.6,
  causticSpeed: 0.12,
  /** A ripple: how fast the ring grows, how long it lasts, how many rings. */
  rippleSpeed: 1.5,
  rippleSeconds: 2.6,
  rippleRings: 3,
} as const;

export interface PoolRect {
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
}

/**
 * A pool from a rectangle and a depth. The long axis sets the ends: steps at
 * the shallow end, a ladder at the deep end, lights down the long sides.
 */
export function poolFromRect(
  id: string,
  rect: PoolRect,
  deep: number,
  options: Partial<Omit<PoolDef, 'id' | 'x' | 'z' | 'width' | 'depth' | 'deep'>> = {},
): PoolDef {
  const long = rect.width >= rect.depth;
  const deepEnd: PoolSide = options.deepEnd ?? (long ? 'east' : 'south');
  const shallowEnd: PoolSide = { north: 'south', south: 'north', east: 'west', west: 'east' }[
    deepEnd
  ] as PoolSide;
  const length = Math.max(rect.width, rect.depth);
  /* The ladder and the loungers go on a long side that is not the infinity edge. */
  const edge = options.infinityEdge ?? null;
  const longSides: readonly PoolSide[] = long ? ['north', 'south'] : ['west', 'east'];
  const ladderSide = longSides.find((side) => side !== edge) ?? longSides[0] ?? 'north';
  const loungerSide = [...longSides].reverse().find((side) => side !== edge) ?? ladderSide;
  return {
    id,
    x: rect.x,
    z: rect.z,
    width: rect.width,
    depth: rect.depth,
    level: options.level ?? 0,
    shallow: options.shallow ?? Math.min(1.1, deep),
    deep,
    deepEnd,
    coping: options.coping ?? 0.35,
    exits: options.exits ?? [
      { kind: 'steps', side: shallowEnd, along: 0 },
      {
        kind: 'ladder',
        side: ladderSide,
        along: deepEnd === 'east' || deepEnd === 'south' ? 0.38 : -0.38,
      },
    ],
    infinityEdge: edge,
    lights: options.lights ?? Math.max(2, Math.round(length / 4)),
    loungers: options.loungers ?? Math.max(2, Math.floor(length / 3)),
    loungerSide: options.loungerSide ?? loungerSide,
  };
}

/** The working example: a 12 m by 5 m pool, 1.1 m to 1.9 m deep, with an infinity edge. */
export const EXAMPLE_POOL: PoolDef = poolFromRect(
  'example-pool',
  { x: 0, z: 0, width: 12, depth: 5 },
  1.9,
  { infinityEdge: 'north', loungers: 4 },
);
