/**
 * What every road vehicle carries on its body (16 December 2026, the
 * founder: every car, van, taxi and bus has a maker's badge and a number
 * plate, front and rear, and delivery vans wear a company's livery).
 *
 * The plate is one neutral world format, never one country's: two letters,
 * a space, four figures ("RM 4821"), or two letters and two figures, a dash
 * and three letters ("KX-27 ROA"), black on a warm white plate with a thin
 * border. Picked per vehicle from a seed, so a car keeps its plate.
 *
 * Every name here is invented. No real company, maker or registration.
 */

import { VEHICLE_MAKERS, type VehicleMaker } from '../brands/makers.js';
import type { VehicleKindId } from './vehicles.js';

/** Letters a plate may use: no I, O or Q, which read as figures. */
const PLATE_LETTERS = 'ABCDEFGHJKLMNPRSTUVWXYZ';

/** How many plates the atlas holds; a vehicle's seed picks one. */
export const PLATE_COUNT = 128;

/** A steady small hash, for picking from a seed without the sim's RNG. */
export function markHash(seed: number): number {
  let h = (seed ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

/** The text of plate `index` (0 to `PLATE_COUNT` - 1). */
export function plateText(index: number): string {
  let h = markHash(index + 7);
  const letter = (): string => {
    const c = PLATE_LETTERS[h % PLATE_LETTERS.length] ?? 'A';
    h = markHash(h);
    return c;
  };
  const figure = (): string => {
    const d = String(h % 10);
    h = markHash(h);
    return d;
  };
  if (index % 2 === 0) return `${letter()}${letter()} ${figure()}${figure()}${figure()}${figure()}`;
  return `${letter()}${letter()}-${figure()}${figure()} ${letter()}${letter()}${letter()}`;
}

export const PLATE_LOOK = {
  /** The plate's size on the car, metres (a little under a person's plate: raccoon cars). */
  size: [0.44, 0.11] as const,
  /** On a scooter or a motorbike: a small rear plate only. */
  smallSize: [0.2, 0.12] as const,
  ground: '#f3efe2',
  ink: '#1b1d21',
  border: '#2b2e33',
} as const;

/** A delivery company or bus operator, painted on a van's or a bus's flanks. */
export interface FleetLivery {
  readonly id: string;
  readonly name: string;
  /** A short line under the name. */
  readonly line: string;
  readonly ground: string;
  readonly ink: string;
  readonly accent: string;
  /** The little picture beside the name. */
  readonly picture: 'box' | 'loaf' | 'drop' | 'leaf' | 'loop';
}

export const FLEET_LIVERIES: readonly FleetLivery[] = [
  {
    id: 'quickbox',
    name: 'QUICKBOX',
    line: 'Parcels, mostly on time',
    ground: '#f1b640',
    ink: '#1f2430',
    accent: '#ffffff',
    picture: 'box',
  },
  {
    id: 'crumb',
    name: 'Crumb & Co.',
    line: 'Fresh bread daily',
    ground: '#f4ead8',
    ink: '#7a3b22',
    accent: '#d88a3a',
    picture: 'loaf',
  },
  {
    id: 'dripfix',
    name: 'DRIPFIX',
    line: 'Plumbing. Fast. Honest. Damp.',
    ground: '#2c6fa8',
    ink: '#ffffff',
    accent: '#8fd3ff',
    picture: 'drop',
  },
  {
    id: 'greenleaf',
    name: 'Greenleaf Grocers',
    line: 'Veg to your door',
    ground: '#3f8a55',
    ink: '#ffffff',
    accent: '#d9f2a0',
    picture: 'leaf',
  },
  {
    id: 'loopline',
    name: 'LOOP LINE',
    line: 'City buses',
    ground: '#e9e4d6',
    ink: '#1f3f66',
    accent: '#e0553b',
    picture: 'loop',
  },
];

/** What a kind of vehicle carries. */
export type MarkSet = 'car' | 'van' | 'bus' | 'two-wheel' | 'none';

export function markSet(kind: VehicleKindId): MarkSet {
  switch (kind) {
    case 'bicycle':
      return 'none';
    case 'scooter':
    case 'motorcycle':
      return 'two-wheel';
    case 'van':
    case 'delivery':
      return 'van';
    case 'coach':
    case 'city-bus':
      return 'bus';
    default:
      return 'car';
  }
}

/**
 * The makers whose badge a four-wheeled vehicle can wear, in atlas order:
 * every car maker in the city (`brands/makers.ts`).
 */
export const BADGE_MAKERS: readonly VehicleMaker[] = VEHICLE_MAKERS.filter(
  (maker) => maker.wheels === 'four',
);

/** The makers who build this kind; the workhorse maker builds what nobody else lists (taxis, vans, buses). */
function makersOf(kind: VehicleKindId): readonly number[] {
  const own = BADGE_MAKERS.flatMap((maker, i) => (maker.kinds.includes(kind) ? [i] : []));
  if (own.length > 0) return own;
  const workhorse = BADGE_MAKERS.findIndex((maker) => maker.id === 'everyway');
  return [Math.max(0, workhorse)];
}

function pickMaker(kind: VehicleKindId, roll: number): number {
  const makers = makersOf(kind);
  return makers[roll % makers.length] ?? 0;
}

/** A vehicle's marks from its seed: its plate, its maker, and a van's or bus's livery. */
export function vehicleMarks(
  kind: VehicleKindId,
  seed: number,
): { readonly plate: number; readonly maker: number; readonly livery: number | null } {
  const h = markHash(seed);
  const set = markSet(kind);
  const vans = FLEET_LIVERIES.length - 1;
  return {
    plate: h % PLATE_COUNT,
    maker: pickMaker(kind, h >>> 8),
    livery:
      set === 'bus'
        ? FLEET_LIVERIES.length - 1
        : set === 'van' && (kind === 'delivery' || (h >>> 12) % 5 !== 0)
          ? (h >>> 16) % vans
          : null,
  };
}
