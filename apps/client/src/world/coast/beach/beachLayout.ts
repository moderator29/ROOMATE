/**
 * Where everything on Gull Point's beach stands, worked out once from
 * `COAST_BEACH` and a seeded hash: the umbrellas and their loungers in
 * rows under the halt, towels scattered on the open sand, windbreaks,
 * cool boxes and the walkways from the steps. Pure, so it is tested and the
 * same on every device.
 */

import { COAST_BEACH, COAST_LAYOUT, COAST_TOWN_SEA } from '@roomate/content';
import { hash2 } from '../../districts/noise.ts';
import { sandHeight, shoreDistance, type Shore } from '../../sea/shoreGlsl.ts';

const B = COAST_BEACH;

/** The waterline the beach, the surf and the sea all share. */
export const BEACH_SHORE: Shore = { origin: [0, B.waterlineZ], seaward: [0, -1] };

/** The still water's height. */
export const SEA_LEVEL = COAST_TOWN_SEA.level;

/** The sand's height at a point, world metres. */
export function sandY(x: number, z: number): number {
  return SEA_LEVEL + sandHeight(shoreDistance(BEACH_SHORE, x, z));
}

export interface Placed {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Radians about y. */
  readonly turn: number;
  /** Which colour of its palette, an index. */
  readonly colour: number;
}

export interface Lounger extends Placed {
  /** Whether somebody is lying on it. */
  readonly taken: boolean;
}

export interface BeachLayout {
  readonly umbrellas: readonly Placed[];
  readonly loungers: readonly Lounger[];
  readonly towels: readonly (Placed & { readonly taken: boolean })[];
  readonly windbreaks: readonly Placed[];
  readonly coolers: readonly Placed[];
  readonly walkways: readonly Placed[];
}

function inClearing(x: number, z: number, margin = 0): boolean {
  return Math.hypot(x - B.clearing.x, z - B.clearing.z) < B.clearing.radius + margin;
}

function nearBar(x: number, z: number): boolean {
  return Math.abs(x - B.bar.x) < B.bar.width / 2 + 3 && z > B.bar.z - B.bar.depth / 2 - 4;
}

function nearTower(x: number, z: number): boolean {
  return Math.hypot(x - B.lifeguard.x, z - B.lifeguard.z) < 4;
}

function onWalkway(x: number): boolean {
  return B.stepsX.some((s) => Math.abs(x - s) < B.walkwayWidth / 2 + 0.9);
}

function clear(x: number, z: number): boolean {
  return !inClearing(x, z, 0.6) && !nearBar(x, z) && !nearTower(x, z) && !onWalkway(x);
}

const at = (x: number, z: number, turn: number, colour: number): Placed => ({
  x,
  y: sandY(x, z),
  z,
  turn,
  colour,
});

/**
 * The beach as laid out. `rentalShare` is the share of the hired umbrellas,
 * each with its pair of loungers, that are out today: a phone's tier puts
 * fewer out (`COAST_DETAIL`), and always the same ones.
 */
export function beachLayout(rentalShare = 1): BeachLayout {
  const umbrellas: Placed[] = [];
  const loungers: Lounger[] = [];
  B.rentalRows.forEach((row, r) => {
    for (let x = row.from; x <= row.to; x += row.every) {
      if (!clear(x, row.z)) continue;
      if (hash2(x, r + 3.3) >= rentalShare) continue;
      const k = hash2(x, r + 0.5);
      umbrellas.push(at(x, row.z, k * 6.28, (r + Math.round(x / row.every)) % B.umbrellas.length));
      /* Two loungers either side of the pole, feet to the sea. */
      for (const side of [-1, 1]) {
        const lx = x + side * 0.95;
        const lz = row.z - 0.2;
        const taken = hash2(lx, r + 1.7) < 0.62;
        loungers.push({ ...at(lx, lz, Math.PI + (hash2(lx, 2.2) - 0.5) * 0.12, r % 2), taken });
      }
    }
  });

  const towels: (Placed & { taken: boolean })[] = [];
  for (let i = 0; towels.length < B.towels.count && i < 600; i += 1) {
    const x = B.busy.fromX + hash2(i, 9.1) * (B.busy.toX - B.busy.fromX);
    const z = B.towels.farZ - hash2(i, 3.7) * (B.towels.farZ - B.towels.nearZ);
    if (!clear(x, z)) continue;
    if (towels.some((t) => Math.hypot(t.x - x, t.z - z) < 2.4)) continue;
    const turn = Math.PI + (hash2(i, 5.5) - 0.5) * 0.7;
    towels.push({
      ...at(x, z, turn, Math.floor(hash2(i, 7.3) * B.towelColours.length)),
      taken: hash2(i, 8.8) < 0.72,
    });
  }

  const windbreaks: Placed[] = [];
  const coolers: Placed[] = [];
  towels.forEach((t, i) => {
    if (hash2(i, 11.2) < 0.22) {
      windbreaks.push(
        at(t.x + 0.4, t.z + 1.5, (hash2(i, 12.1) - 0.5) * 0.5, i % B.towelColours.length),
      );
    }
    if (hash2(i, 13.4) < 0.4) coolers.push(at(t.x + 1.15, t.z + 0.35, hash2(i, 14) * 6.28, i % 3));
  });

  /* From the foot of each flight of steps (`BeachSteps.tsx`), about two metres out from the wall. */
  const start = COAST_LAYOUT.seawall.edgeZ - 2;
  const walkways = B.stepsX.map((x) => at(x, start - B.walkwayLength / 2, 0, 0));

  return { umbrellas, loungers, towels, windbreaks, coolers, walkways };
}

/** How long a strip of the beach's fixed things is, metres: one merged mesh per look per strip (`../MergeLocal.tsx`). */
export const BEACH_STRIP_METRES = 160;
