/**
 * The places outside the flat, each fetched when somebody goes there.
 *
 * `FlatGame` used to import the street, the airport, the Mend, the
 * Overnight and the shops outright, so a player waited for the whole city's
 * code before they could stand in their own kitchen. Each group is one
 * download now, and the street, the one place everybody goes, is fetched in
 * the moments he stands still once he is in (`warmStreet`).
 *
 * Every one of these is drawn inside a `Suspense` of its own at the call
 * site, so a place on its way never takes down what is already on screen.
 */

import type * as StreetModule from '../world/StreetScene.tsx';
import type * as AirportModule from './airportPlace.ts';
import type * as OvernightModule from './overnightPlace.ts';
import type * as FernCloseModule from '../world/homes/FernClosePlace.tsx';
import type * as CommerceModule from '../world/commerce/CommercePlace.tsx';
import type * as MendModule from '../world/hospital/MendVisit.tsx';
import type * as DeepEndModule from '../world/nightlife/deepEnd/DeepEndHall.tsx';
import type * as GreenModule from '../world/theGreen/GreenPlay.tsx';
import {
  AIRPORT,
  DEEP_END_PLACE,
  HOSPITAL,
  LARKHILL_CLOSE,
  SEED_DISTRICT,
  THE_GREEN,
} from '@roomate/content';
import { COMMERCE_PLACES } from '../world/commerce/commercePlaces.ts';
import { isOvernightPlace } from '../world/leisure/overnightPlaces.ts';
import { loadChunk } from '../platform/loadChunk.ts';
import { whenStill } from './whenStill.ts';
import { fetched } from '../world/place/placeCode.ts';
import { MARKET_ROW_STEPS } from '../world/marketRowSolid.ts';

const street = (): Promise<typeof StreetModule> =>
  loadChunk(() => import('../world/StreetScene.tsx'));
const airport = (): Promise<typeof AirportModule> => loadChunk(() => import('./airportPlace.ts'));
const overnight = (): Promise<typeof OvernightModule> =>
  loadChunk(() => import('./overnightPlace.ts'));

const fernClose = (): Promise<typeof FernCloseModule> =>
  loadChunk(() => import('../world/homes/FernClosePlace.tsx'));

/**
 * The street's code in the parts that take longest to start, each one started
 * by itself: the whole of it began in one go, half a second into somebody's
 * walk (23 December).
 */
const STREET_PARTS: readonly (() => Promise<unknown>)[] = [
  () => import('../world/road/StreetFurniture.tsx'),
  () => import('../world/marketRow.ts'),
  () => import('../world/DistrictView.tsx'),
  street,
];

/**
 * Gets the street ready ahead of the front door: what stands on it is
 * worked out one piece at a time while he stands still, then its code is
 * fetched a part at a time, then its leaves and facades are painted. All at once it was a stall in the middle of the player's first
 * walk. A failure is met at the door, and so is a player who gets there first.
 */
export function warmStreet(): () => void {
  let cancel = (): void => undefined;
  let gone = false;
  const steps: (() => unknown)[] = [
    ...MARKET_ROW_STEPS,
    ...STREET_PARTS,
    async () => {
      const { STREET_PAINT } = await import('../world/streetPaint.ts');
      steps.push(...STREET_PAINT);
    },
  ];
  const next = (at: number): void => {
    const step = steps[at];
    if (gone || step === undefined) return;
    cancel = whenStill(() => {
      Promise.resolve(step()).then(
        () => {
          next(at + 1);
        },
        () => undefined,
      );
    });
  };
  next(0);
  return () => {
    gone = true;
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

const commerce = (): Promise<typeof CommerceModule> =>
  loadChunk(() => import('../world/commerce/CommercePlace.tsx'));
const mend = (): Promise<typeof MendModule> =>
  loadChunk(() => import('../world/hospital/MendVisit.tsx'));
const deepEnd = (): Promise<typeof DeepEndModule> =>
  loadChunk(() => import('../world/nightlife/deepEnd/DeepEndHall.tsx'));
const green = (): Promise<typeof GreenModule> =>
  loadChunk(() => import('../world/theGreen/GreenPlay.tsx'));

export const CommercePlace = fetched(async () => (await commerce()).CommercePlace);
export const MendVisit = fetched(async () => (await mend()).MendVisit);
/** The Deep End's hall is fetched when somebody walks in, not on first load. */
export const DeepEndHall = fetched(async () => (await deepEnd()).DeepEndHall);
/** The Green, the park and its lake (`world/theGreen`). */
export const GreenPlay = fetched(async () => (await green()).GreenPlay);

/** Which of these a place is drawn with; every other place is drawn with what is already here. */
function codeOf(place: string): (() => Promise<unknown>) | null {
  if (place === SEED_DISTRICT) return street;
  if (place === THE_GREEN) return green;
  if (place === AIRPORT) return airport;
  if (place === HOSPITAL) return mend;
  if (place === DEEP_END_PLACE) return deepEnd;
  if (place === LARKHILL_CLOSE) return fernClose;
  if (COMMERCE_PLACES.includes(place)) return commerce;
  if (isOvernightPlace(place)) return overnight;
  return null;
}

/** Fetches a place's code ahead of going there. */
export async function fetchPlaceCode(place: string): Promise<void> {
  await codeOf(place)?.();
}
