/**
 * The places outside the flat, each fetched when somebody goes there.
 *
 * `FlatGame` used to import the street, the airport, the Mend, the
 * Overnight and the shops outright, so a player waited for the whole city's
 * code before they could stand in their own kitchen. Each group is one
 * download now, and the street, the one place everybody goes, is fetched in
 * quiet moments once the player is in (`warmStreet`).
 *
 * Every one of these is drawn inside a `Suspense` of its own at the call
 * site, so a place on its way never takes down what is already on screen.
 */

import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type * as StreetModule from '../world/StreetScene.tsx';
import type * as AirportModule from './airportPlace.ts';
import type * as OvernightModule from './overnightPlace.ts';
import type * as FernCloseModule from '../world/homes/FernClosePlace.tsx';
import { loadChunk, whenIdle } from '../platform/loadChunk.ts';
import { MARKET_ROW_STEPS } from '../world/marketRowSolid.ts';

const street = (): Promise<typeof StreetModule> =>
  loadChunk(() => import('../world/StreetScene.tsx'));
const airport = (): Promise<typeof AirportModule> => loadChunk(() => import('./airportPlace.ts'));
const overnight = (): Promise<typeof OvernightModule> =>
  loadChunk(() => import('./overnightPlace.ts'));

const fernClose = (): Promise<typeof FernCloseModule> =>
  loadChunk(() => import('../world/homes/FernClosePlace.tsx'));

/** The longest one quiet moment is waited for, in milliseconds. */
const STEP_WAIT_MS = 3_000;

/**
 * Gets the street ready ahead of the front door: what stands on it is
 * worked out one piece to a quiet moment, then its code is fetched. All at
 * once it was a stall in the middle of the player's first walk. A failure
 * is met at the door, and so is a player who gets there first.
 */
export function warmStreet(): () => void {
  let cancel = (): void => undefined;
  const next = (at: number): void => {
    const step = MARKET_ROW_STEPS[at];
    cancel = whenIdle(() => {
      if (step === undefined) {
        street().catch(() => undefined);
        return;
      }
      step();
      next(at + 1);
    }, STEP_WAIT_MS);
  };
  next(0);
  return () => {
    cancel();
  };
}

/** One named component of a group, as a lazy component of its own. */
function from<P>(load: () => Promise<ComponentType<P>>): LazyExoticComponent<ComponentType<P>> {
  return lazy(async () => ({ default: await load() }));
}

export const StreetScene = from(async () => (await street()).StreetScene);

export const FernClosePlace = from(async () => (await fernClose()).FernClosePlace);
export const AirportWorld = from(async () => (await airport()).AirportWorld);
export const AirportShell = from(async () => (await airport()).AirportShell);
export const AirportVisit = from(async () => (await airport()).AirportVisit);
export const FlightBoards = from(async () => (await airport()).FlightBoards);
export const KerbTravellers = from(async () => (await airport()).KerbTravellers);

export const OvernightPeople = from(async () => (await overnight()).OvernightPeople);
export const OvernightPlanting = from(async () => (await overnight()).OvernightPlanting);
export const OvernightVisit = from(async () => (await overnight()).OvernightVisit);

export const CommercePlace = from(
  async () => (await loadChunk(() => import('../world/commerce/CommercePlace.tsx'))).CommercePlace,
);
export const MendVisit = from(
  async () => (await loadChunk(() => import('../world/hospital/MendVisit.tsx'))).MendVisit,
);
