/**
 * The mall's people, as numbers: how many shoppers each level holds at the
 * busiest hour, how the crowd thins by the hour, how long a window-shopper
 * stops, what share carry a bag, and who is cast as what.
 *
 * The client places and moves them (`apps/client/src/world/mall/people/`)
 * and draws them with the street's own crowd renderer, so the mall's people
 * are the same models at the same 0.82 size as everybody else. Mall-wide
 * staff (security, cleaners, the information desk) come from the workers
 * rota, workplace `the-mall`; shop staff stand at the marks each shop's
 * fit-out leaves for them. `docs/design/MALL-LEVEL.md`.
 */

import type { CrowdCasting } from '../city/crowd.js';

export const MALL_CROWD = {
  /** The most people the renderer is asked to draw at once. */
  capacity: 380,
  /** Shoppers walking each level's galleries at the busiest hour. */
  walkers: { g: 64, l1: 44, l2: 36 },
  /** Shoppers walking the food hall between the tables. */
  hallWalkers: 6,
  /** Shoppers riding each pair of escalators, up one and down the other. */
  ridersPerPair: 7,
  /** Of the walkers, the share who cross to the other gallery rather than walk one side. */
  crossShare: 0.6,
  /** Talkers at each talk spot: two to this many. */
  groupMax: 4,
  /** Browsers inside a let unit, per 7.5 m bay of frontage. */
  browsersPerBay: 1.6,
  /** People queued at a till or a food counter, besides the one being served. */
  queueMax: 2,
  /** Share of bench places taken. */
  benchShare: 0.8,
  /** Share of food-court chairs taken. */
  diningShare: 0.62,
  /** Walking pace, metres a second, drawn per person. */
  pace: { min: 0.8, max: 1.3 },
  /** The cleaners' pace behind their carts, and the guards'. */
  staffPace: { cleaner: 0.55, guard: 0.85 },
  /** Seconds a guard stands at the middle of a gallery, and at its far end. */
  guardPause: { middle: 6, end: 4 },
  /** Seconds a cleaner works at each stop of a round (`MALL_CLEAN_SPOTS`) and at the tray return. */
  cleanerPause: { spot: 5, trays: 4 },
  /** Seconds a window-shopper stands at the glass. */
  windowPause: { min: 3, max: 9 },
  /** Window stops on one walker's loop. */
  windowStops: { min: 1, max: 3 },
  /** Share of shoppers carrying a bag, and the most bags one carries. */
  bagShare: 0.5,
  /** How far a walker strays from the lane's line, either way, metres. */
  laneJitter: 0.32,
  /** A queue's spacing, metres. */
  queueGap: 0.8,
  /**
   * How full the mall is, hour by hour, 0 to 1 of the numbers above. The
   * mall trades ten to ten (`atwork` workplace `the-mall`): a few early
   * coffees, the lunch peak, the after-work peak, a quiet last hour.
   */
  busyByHour: [
    0, 0, 0, 0, 0, 0, 0, 0.02, 0.06, 0.18, 0.5, 0.68, 0.92, 1, 0.86, 0.8, 0.88, 1, 0.96, 0.84, 0.66,
    0.46, 0.14, 0,
  ],
} as const;

/** How full the mall is at an hour of the day (fractional hours are read by the hour they are in). */
export function mallBusyAt(hour: number): number {
  const index = ((Math.floor(hour) % 24) + 24) % 24;
  return MALL_CROWD.busyByHour[index] ?? 0;
}

/**
 * Work colours: the coat tint each job is drawn in, so a guard reads as a
 * guard from the far gallery. Shop staff wear their own brand's primary.
 */
export const MALL_UNIFORMS = {
  guard: '#1e2b46',
  cleaner: '#2b8f86',
  cook: '#f0ece2',
  desk: '#4a2a6a',
} as const;

/** The jobs and the shopper, as the crowd's casting reads a role. */
export type MallRole =
  | 'mall-shopper'
  | 'mall-assistant'
  | 'mall-cashier'
  | 'mall-cook'
  | 'mall-guard'
  | 'mall-cleaner'
  | 'mall-desk';

/**
 * Who is drawn as what, by role, the way `CROWD_CASTING_BY_ROLE` casts the
 * street. The species is still the crowd's own roll; these say which model
 * of that species a job prefers.
 */
export const MALL_CASTING: Readonly<Record<MallRole, readonly CrowdCasting[]>> = {
  'mall-shopper': [
    { model: 'billpayer', weight: 2 },
    { model: 'freeloader', weight: 2 },
    { model: 'rider', weight: 1 },
    { model: 'boss', weight: 1 },
    { model: 'townsfolk-slim', weight: 3 },
    { model: 'townsfolk-youth', weight: 3 },
    { model: 'townsfolk-stout', weight: 2 },
    { model: 'townsfolk-runner', weight: 2 },
  ],
  'mall-assistant': [
    { model: 'shopkeeper', weight: 3 },
    { model: 'server', weight: 2 },
    { model: 'townsfolk-slim', weight: 3 },
    { model: 'townsfolk-youth', weight: 2 },
  ],
  'mall-cashier': [
    { model: 'server', weight: 3 },
    { model: 'shopkeeper', weight: 2 },
    { model: 'townsfolk-slim', weight: 2 },
    { model: 'townsfolk-stout', weight: 2 },
  ],
  'mall-cook': [
    { model: 'cook', weight: 4 },
    { model: 'townsfolk-stout', weight: 3 },
  ],
  'mall-guard': [
    { model: 'meterreader', weight: 2 },
    { model: 'boss', weight: 1 },
    { model: 'townsfolk-stout', weight: 3 },
  ],
  'mall-cleaner': [
    { model: 'caretaker', weight: 3 },
    { model: 'townsfolk-stout', weight: 2 },
    { model: 'townsfolk-slim', weight: 1 },
  ],
  'mall-desk': [
    { model: 'server', weight: 2 },
    { model: 'townsfolk-slim', weight: 2 },
  ],
};
