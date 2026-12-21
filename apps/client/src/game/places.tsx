/**
 * The places outside the flat, each fetched when somebody goes there.
 *
 * `FlatGame` used to import the street, the airport, the Mend, the
 * Overnight and the shops outright, so a player waited for the whole city's
 * code before they could stand in their own kitchen. Each group is one
 * download now, and the street, the one place everybody goes, is fetched in
 * a quiet moment once the player is in (`warmStreet`).
 *
 * Every one of these is drawn inside a `Suspense` of its own at the call
 * site, so a place on its way never takes down what is already on screen.
 */

import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type * as StreetModule from '../world/StreetScene.tsx';
import type * as AirportModule from './airportPlace.ts';
import type * as OvernightModule from './overnightPlace.ts';
import { loadChunk } from '../platform/loadChunk.ts';

const street = (): Promise<typeof StreetModule> =>
  loadChunk(() => import('../world/StreetScene.tsx'));
const airport = (): Promise<typeof AirportModule> => loadChunk(() => import('./airportPlace.ts'));
const overnight = (): Promise<typeof OvernightModule> =>
  loadChunk(() => import('./overnightPlace.ts'));

/** Fetches the street's code ahead of the front door. A failure is met at the door. */
export function warmStreet(): void {
  street().catch(() => undefined);
}

/** One named component of a group, as a lazy component of its own. */
function from<P>(load: () => Promise<ComponentType<P>>): LazyExoticComponent<ComponentType<P>> {
  return lazy(async () => ({ default: await load() }));
}

export const StreetScene = from(async () => (await street()).StreetScene);

export const AirportWorld = from(async () => (await airport()).AirportWorld);
export const AirportShell = from(async () => (await airport()).AirportShell);
export const AirportVisit = from(async () => (await airport()).AirportVisit);
export const FlightBoards = from(async () => (await airport()).FlightBoards);
export const KerbTravellers = from(async () => (await airport()).KerbTravellers);

export const OvernightPeople = from(async () => (await overnight()).OvernightPeople);
export const OvernightPlanting = from(async () => (await overnight()).OvernightPlanting);
export const OvernightVisit = from(async () => (await overnight()).OvernightVisit);
export const OvernightLiftRide = from(async () => (await overnight()).OvernightLiftRide);

export const CommercePlace = from(
  async () => (await loadChunk(() => import('../world/commerce/CommercePlace.tsx'))).CommercePlace,
);
export const MendVisit = from(
  async () => (await loadChunk(() => import('../world/hospital/MendVisit.tsx'))).MendVisit,
);
