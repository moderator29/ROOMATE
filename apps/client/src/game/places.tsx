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

import type * as StreetModule from '../world/StreetScene.tsx';
import type * as AirportModule from './airportPlace.ts';
import type * as OvernightModule from './overnightPlace.ts';
import type * as FernCloseModule from '../world/homes/FernClosePlace.tsx';
import { loadChunk, whenIdle } from '../platform/loadChunk.ts';
import { fetched } from '../world/place/placeCode.ts';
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

export const StreetScene = fetched(async () => (await street()).StreetScene);

export const AirportWorld = fetched(async () => (await airport()).AirportWorld);
export const AirportShell = fetched(async () => (await airport()).AirportShell);
export const AirportVisit = fetched(async () => (await airport()).AirportVisit);
export const FlightBoards = fetched(async () => (await airport()).FlightBoards);
export const KerbTravellers = fetched(async () => (await airport()).KerbTravellers);

export const FernClosePlace = fetched(async () => (await fernClose()).FernClosePlace);
export const OvernightPeople = fetched(async () => (await overnight()).OvernightPeople);
export const OvernightPlanting = fetched(async () => (await overnight()).OvernightPlanting);
export const OvernightVisit = fetched(async () => (await overnight()).OvernightVisit);

export const CommercePlace = fetched(
  async () => (await loadChunk(() => import('../world/commerce/CommercePlace.tsx'))).CommercePlace,
);
/** Who is in a public room, and the boards over it. */
export const RoomLife = fetched(
  async () => (await loadChunk(() => import('../world/rooms/RoomLife.tsx'))).RoomLife,
);
export const MendVisit = fetched(
  async () => (await loadChunk(() => import('../world/hospital/MendVisit.tsx'))).MendVisit,
);
/** The Deep End's hall is fetched when somebody walks in, not on first load. */
export const DeepEndHall = fetched(
  async () =>
    (await loadChunk(() => import('../world/nightlife/deepEnd/DeepEndHall.tsx'))).DeepEndHall,
);
