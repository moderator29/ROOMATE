/**
 * How high the ground is at a point on a street, as the road kit draws it:
 * nought on the carriageway, `KERB.height` on the footway, falling to the
 * road behind a dropped kerb, and the island of a planted median.
 *
 * For whoever and whatever stands there: people, benches, brooms, piles. The
 * kit raised the pavements and nobody on them, so everybody on Market Row
 * stood ankle deep in the paving.
 *
 *   const height = footwayHeight(layoutRoads(network));
 *   height(x, z); // metres
 *
 * Past the back of the footway it says nought: that ground is the district's
 * (a block's slab, a square, grass), and only the district knows it.
 *
 * It takes the kerbs as plain data, so any laid-out road will do. The test
 * beside the road kit (`apps/client/src/world/road/footwayHeight.test.ts`)
 * holds it to the drawn triangles, on every network we have.
 */

import { KERB, PAVEMENT } from '@roomate/content';

interface Point {
  readonly x: number;
  readonly z: number;
}

/** One kerb, end to end: what this needs of the road kit's `KerbRun`. */
export interface KerbLine {
  readonly points: readonly Point[];
  /** Towards the footway, from each point. */
  readonly outward: readonly Point[];
  /** Metres along at each point. */
  readonly s: readonly number[];
  readonly drops: readonly {
    readonly from: number;
    readonly to: number;
    readonly kind: 'crossing' | 'driveway';
  }[];
  readonly pavement: number;
  readonly verge: number;
  /** A median's kerb: an island behind it, not a footway. */
  readonly island: boolean;
}

export type GroundHeight = (x: number, z: number) => number;

/** The same, but null past the back of the footway, where the roads cannot say. */
export type RoadGround = (x: number, z: number) => number | null;

/** Kerbs are looked up by squares this big, metres. */
const CELL = 8;
/** Standing on the very edge of the footway is standing on it, metres. */
const EDGE_M = 0.01;
/** A point this far past the end of an island's kerb is off the island. */
const PAST_END_M = 0.02;

interface Stretch {
  readonly run: KerbLine;
  readonly k: number;
}

/** The kerb's own height some way along it, with its drops and their ramps. */
function kerbTop(run: KerbLine, s: number): number {
  let height: number = KERB.height;
  for (const drop of run.drops) {
    const into = Math.min(s - (drop.from - KERB.dropRamp), drop.to + KERB.dropRamp - s);
    if (into <= 0) continue;
    const low = drop.kind === 'driveway' ? KERB.drivewayHeight : KERB.droppedHeight;
    height = Math.min(
      height,
      KERB.height + (low - KERB.height) * Math.min(1, into / KERB.dropRamp),
    );
  }
  return height;
}

/** The ground `back` metres behind a kerb, `s` along it; null once past what the road owns. */
function behindKerb(run: KerbLine, s: number, back: number): number | null {
  if (run.island) {
    if (back > KERB.width + run.verge) return 0;
    return back <= KERB.width ? KERB.height : KERB.height - PAVEMENT.vergeDrop;
  }
  if (back > KERB.width + run.verge + run.pavement + EDGE_M) return null;
  const kerb = kerbTop(run, s);
  if (back <= KERB.width) return kerb;
  if (run.verge > 0) {
    /* Grass, or where the kerb is dropped a paved path falling across it. */
    if (back > KERB.width + run.verge) return KERB.height;
    if (kerb > KERB.height - 0.005) return KERB.height - PAVEMENT.vergeDrop;
    return kerb + (KERB.height - kerb) * ((back - KERB.width) / run.verge);
  }
  if (run.pavement <= 0) return kerb;
  return kerb + (KERB.height - kerb) * ((back - KERB.width) / run.pavement);
}

const known = new WeakMap<readonly KerbLine[], RoadGround>();

/** The height of the ground anywhere on these roads, nought past them. */
export function footwayHeight(roads: { readonly kerbs: readonly KerbLine[] }): GroundHeight {
  const ground = roadGround(roads);
  return (x, z) => ground(x, z) ?? 0;
}

/** The ground the roads own, and null where they own none. Laid out once for each road plan. */
export function roadGround(roads: { readonly kerbs: readonly KerbLine[] }): RoadGround {
  const before = known.get(roads.kerbs);
  if (before !== undefined) return before;

  const cells = new Map<string, Stretch[]>();
  const cellOf = (v: number): number => Math.floor(v / CELL);
  for (const run of roads.kerbs) {
    const reach = KERB.width + run.verge + run.pavement;
    for (let k = 1; k < run.points.length; k += 1) {
      const a = run.points[k - 1];
      const b = run.points[k];
      if (a === undefined || b === undefined) continue;
      const toX = cellOf(Math.max(a.x, b.x) + reach);
      const toZ = cellOf(Math.max(a.z, b.z) + reach);
      for (let i = cellOf(Math.min(a.x, b.x) - reach); i <= toX; i += 1) {
        for (let j = cellOf(Math.min(a.z, b.z) - reach); j <= toZ; j += 1) {
          const key = `${String(i)}:${String(j)}`;
          const list = cells.get(key);
          if (list === undefined) cells.set(key, [{ run, k }]);
          else list.push({ run, k });
        }
      }
    }
  }

  const height: RoadGround = (x, z) => {
    let nearest = Number.POSITIVE_INFINITY;
    let found: number | null = 0;
    for (const { run, k } of cells.get(`${String(cellOf(x))}:${String(cellOf(z))}`) ?? []) {
      const a = run.points[k - 1];
      const b = run.points[k];
      const out = run.outward[k];
      if (a === undefined || b === undefined || out === undefined) continue;
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const long = dx * dx + dz * dz;
      const along = long === 0 ? 0 : ((x - a.x) * dx + (z - a.z) * dz) / long;
      /* An island stops where its kerb does; a footway carries on round the corner. */
      const past = Math.max(-along, along - 1) * Math.sqrt(long);
      if (run.island && past > PAST_END_M) continue;
      const t = Math.min(1, Math.max(0, along));
      const px = x - (a.x + dx * t);
      const pz = z - (a.z + dz * t);
      const back = Math.hypot(px, pz);
      if (back >= nearest) continue;
      nearest = back;
      const from = run.s[k - 1] ?? 0;
      const s = from + ((run.s[k] ?? from) - from) * t;
      found = px * out.x + pz * out.z > 0 ? behindKerb(run, s, back) : 0;
    }
    return found;
  };
  known.set(roads.kerbs, height);
  return height;
}
