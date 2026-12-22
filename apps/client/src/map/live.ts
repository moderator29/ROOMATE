/**
 * What is really happening in the city this minute, for the map to show.
 *
 * Trains, trams and the Loop bus come from the same timetable the platforms
 * and the kerbs run on. The flatmates are wherever the flat's own store says
 * they are, and nowhere at all when nobody has walked in yet: the map does
 * not make up a whereabouts.
 */

import { CLOCK, TAILWAY_LINES, type CharacterId } from '@roomate/content';
import { openStateAt, tailwayVehiclesOn, type CityPoint } from '@roomate/sim';
import { kerbSpots } from '@roomate/world';
import { HOME_LANDMARK, MARKET_ROW_LAYOUT } from '../world/marketRowLayout.ts';
import type { LiveVehicle } from './draw/paintLive.ts';
import { REGISTRY } from './registry.ts';

/** The buses that cross the city follow roads the map bends; the Loop keeps to the Row's. */
const DRAWN_LINES = TAILWAY_LINES.filter(
  (line) =>
    line.mode === 'metro' ||
    line.mode === 'glide' ||
    line.mode === 'intercity' ||
    line.id === 'loop',
);

/** Sim minutes that pass in one real second. */
export const SIM_MINUTES_PER_SECOND = 60 / CLOCK.secondsPerSimHour;

/** Every train, tram and Loop bus out at an absolute sim minute. */
export function vehiclesAt(minute: number): readonly LiveVehicle[] {
  return DRAWN_LINES.flatMap((line) =>
    tailwayVehiclesOn(line, minute).map((vehicle) => ({
      x: vehicle.x,
      z: vehicle.z,
      heading: vehicle.heading,
      colour: line.colour,
      cars: vehicle.cars,
    })),
  );
}

/** How many places in this city a player could walk into right now. */
export function openNow(minuteOfDay: number, city: string): number {
  return REGISTRY.records.filter(
    (record) =>
      record.source === 'place' &&
      record.kind !== 'district' &&
      record.stage === 'open' &&
      record.city === city &&
      openStateAt(record.hours, minuteOfDay).open,
  ).length;
}

/** Who is in a place, from the flat's own store: everyone it is running, while you are home. */
export function whoIsIn(
  place: string,
  here: string,
  agents: readonly { readonly id: CharacterId }[],
): readonly CharacterId[] {
  const inside = here === place || here.startsWith(`${place}/`);
  return inside ? agents.map((agent) => agent.id) : [];
}

/** The car at the kerb outside Number 14: the first of the garage's own places on the street. */
export function ownCarAt(owned: number): CityPoint | null {
  if (owned === 0) return null;
  const spot = kerbSpots(MARKET_ROW_LAYOUT, HOME_LANDMARK, owned)[0];
  return spot === undefined ? null : { x: spot.x, z: spot.z };
}
