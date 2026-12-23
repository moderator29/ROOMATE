/**
 * Whether the raccoon behind a door of Number 14 is in, and what a knock gets.
 *
 * Somebody with a job in the city has one set of hours, their shifts, and the
 * door reads those. So a door cannot say she is in while she is on the ward.
 */

import { WORKERS, type NeighbourDef } from '@roomate/content';
import type { SimClock } from '../clock/clock.js';
import { atWorkState } from './rota.js';

/** True when this neighbour is in on this clock: not at work, and not on the way there. */
export function neighbourIsHome(neighbour: NeighbourDef, clock: SimClock): boolean {
  if (neighbour.atHome !== 'rota') {
    const hour = clock.minuteOfDay / 60;
    return neighbour.atHome.some(([from, to]) => hour >= from && hour < to);
  }
  const worker = WORKERS.find(({ castId }) => castId !== null && castId === neighbour.character);
  return worker === undefined || atWorkState(worker, clock).kind === 'off';
}

/** What knocking on that door gets you, on this clock. */
export function knockLine(neighbour: NeighbourDef, clock: SimClock): string {
  return neighbourIsHome(neighbour, clock) ? neighbour.knock : neighbour.away;
}
