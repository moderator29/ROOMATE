/**
 * Where everything in Gull Point's harbour sits, worked out once from
 * `HARBOUR` and a seeded hash: the berths along the pontoon's fingers and
 * the boat in each, the fishing boats on the mole, the lamps on the quay,
 * the pier and the mole head, and the cafes' tables. Pure, so it is tested
 * and the same on every device.
 */

import {
  BOAT_NAMES,
  BOAT_PAINT,
  BOAT_PORT_MARK,
  BOAT_SPECS,
  BERTH_MIX,
  BOARDING,
  HARBOUR,
  PIER,
  type BoatKind,
} from '@roomate/content';
import { hash2 } from '../../districts/noise.ts';

export interface Berth {
  readonly kind: BoatKind;
  readonly x: number;
  readonly z: number;
  /** Radians about y the boat is turned (its kit's bow is +x): -pi/2 points the bow to +z. */
  readonly heading: number;
  readonly name: string;
  readonly registration: string;
  readonly topsides: string;
  /** Whether the topsides are dark, so the lettering goes light. */
  readonly darkHull: boolean;
  /** Phase of its bob, so no two boats rock together. */
  readonly phase: number;
}

/** Whether a paint is dark enough that its lettering goes light: its luma, from the hex. */
export function isDark(hex: string): boolean {
  const v = Number.parseInt(hex.slice(1), 16);
  const luma = (0.299 * ((v >> 16) & 255) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255)) / 255;
  return luma < 0.62;
}

/** The registration: the port mark and a number from the seed. */
export function registration(i: number): string {
  return `${BOAT_PORT_MARK} ${String(100 + Math.floor(hash2(i, 9.1) * 800))}`;
}

export function harbourBerths(share: number = HARBOUR.berthShare): Berth[] {
  const P = HARBOUR.pontoon;
  const out: Berth[] = [];
  let n = 0;
  const add = (kind: BoatKind, x: number, z: number, heading: number): void => {
    const palette = kind === 'fishing' ? BOAT_PAINT.fishingTopsides : BOAT_PAINT.topsides;
    const topsides = palette[Math.floor(hash2(n, 4.4) * palette.length)] ?? BOAT_PAINT.cabin;
    out.push({
      kind,
      x,
      z,
      heading,
      name: BOAT_NAMES[n % BOAT_NAMES.length] ?? 'Pebble',
      registration: registration(n),
      topsides,
      darkHull: isDark(topsides),
      phase: hash2(n, 2.2) * Math.PI * 2,
    });
    n += 1;
  };
  /* Between each pair of fingers, one boat on each side of the spine, bows in. */
  for (let x = P.fromX + P.fingerEvery / 2; x < P.toX; x += P.fingerEvery) {
    const k = Math.round(x * 10);
    /* The berth by the gangway is the staged speedboat's (`BOARDING`). */
    if (Math.abs(x - BOARDING.berthX) > 1 && hash2(k, 1.3) < share) {
      const roll = hash2(k, 5.5);
      const kind: BoatKind =
        roll < BERTH_MIX.yacht
          ? 'yacht'
          : roll < BERTH_MIX.yacht + BERTH_MIX.motor
            ? 'motor'
            : roll < BERTH_MIX.yacht + BERTH_MIX.motor + BERTH_MIX.speed
              ? 'speed'
              : 'sail';
      const L = BOAT_SPECS[kind].length;
      add(
        kind,
        x + (hash2(k, 7.1) - 0.5) * 0.4,
        P.spineZ - P.width / 2 - 0.9 - L / 2,
        -Math.PI / 2,
      );
    }
    if (hash2(k, 2.9) < share) {
      const kind: BoatKind = hash2(k, 6.6) < 0.4 ? 'speed' : 'motor';
      const L = BOAT_SPECS[kind].length;
      const z = P.spineZ + P.width / 2 + 0.9 + L / 2;
      /* The landward berths are short: only a boat that fits off the quay goes there. */
      if (z + L / 2 < HARBOUR.apron.quayZ - 1.2) add(kind, x, z, Math.PI / 2);
    }
  }
  /* The fishing boats alongside the mole's inner face, bows out to sea. */
  const beam = BOAT_SPECS.fishing.beam;
  for (const z of HARBOUR.fishingBerthsZ) {
    add('fishing', HARBOUR.mole.toX + beam / 2 + 0.6, z, Math.PI / 2);
  }
  return out;
}

/** The harbour's still water, where the surf never breaks (`Ocean`'s `calm`). */
export const HARBOUR_CALM = {
  minX: HARBOUR.calm.minX,
  minZ: HARBOUR.calm.minZ,
  maxX: HARBOUR.calm.maxX,
  maxZ: HARBOUR.calm.maxZ,
  edge: HARBOUR.calm.edge,
} as const;

const BW = HARBOUR.breakwater;
const MOLE = HARBOUR.mole;

/** The rock lines the sea breaks white against: the breakwater's two arms and the mole's armour. */
export const HARBOUR_ROCK_LINES: readonly (readonly [number, number, number, number])[] = [
  [BW.westX, BW.z, BW.eastX, BW.z],
  [BW.eastX, BW.z, BW.eastX, BW.shoreZ],
  [MOLE.fromX - 1.6, HARBOUR.apron.quayZ - 4, MOLE.fromX - 1.6, MOLE.endZ - 1.8],
  [MOLE.fromX - 1.6, MOLE.endZ - 1.8, MOLE.toX + 1, MOLE.endZ - 1.8],
  ...HARBOUR.outcrops.map(
    (o) => [o.x - o.length / 2, o.z - 2, o.x + o.length / 2, o.z - 2] as const,
  ),
];

/** Half a rock line's width at the water, metres. */
export const HARBOUR_ROCK_HALF_WIDTH = BW.width * 0.42;

/** The quay's lamps and the pier's, world positions of each lamp head. */
export function harbourLamps(): [number, number, number][] {
  const out: [number, number, number][] = [];
  const A = HARBOUR.apron;
  const M = HARBOUR.mole;
  const lampY = A.topY + 4.2;
  for (let x = A.fromX + 10; x < A.toX - 4; x += HARBOUR.quayLampEvery) {
    out.push([x, lampY, A.quayZ + 0.8]);
  }
  for (let z = A.quayZ - 10; z > M.endZ + 8; z -= HARBOUR.quayLampEvery) {
    out.push([M.toX - 0.8, lampY, z]);
  }
  for (let z = PIER.fromZ - 6; z > PIER.toZ + PIER.head.depth / 2; z -= PIER.lampEvery) {
    out.push([PIER.x - PIER.width / 2 + 0.2, PIER.deckY + 3.6, z]);
    out.push([PIER.x + PIER.width / 2 - 0.2, PIER.deckY + 3.6, z - PIER.lampEvery / 2]);
  }
  const head = PIER.head;
  for (const [dx, dz] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ] as const) {
    out.push([
      PIER.x + (dx * head.width) / 2.2,
      PIER.deckY + 3.6,
      PIER.toZ + (dz * head.depth) / 2.2,
    ]);
  }
  return out;
}
