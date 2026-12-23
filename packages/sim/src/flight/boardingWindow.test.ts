/** Every flight the desk sells can be boarded: on time or late, by every group, and never outside its minutes. */

import { describe, expect, it } from 'vitest';
import { CLOCK, FLIGHTS, coins } from '@roomate/content';
import { createRng } from '../core/rng.js';
import { flightsFrom } from './schedule.js';
import {
  boardFlight,
  buyAtDesk,
  dropBag,
  groupCalledAt,
  passSecurity,
  soldAtDesk,
  type Ticket,
} from './ticket.js';

const SEED = FLIGHTS.scheduleSeed;

/** A whole week from home, as the desk sells it. */
const SOLD = [1, 2, 3, 4, 5, 6, 7]
  .flatMap((day) => flightsFrom('riverside-intl', day, SEED))
  .filter(soldAtDesk);

/** Bought, bag dropped, scanned: standing at the gate, in this group. */
function atTheGate(departure: (typeof SOLD)[number], group: Ticket['group']): Ticket {
  const now = departure.departsAt - FLIGHTS.checkInClosesSimMinutes - 30;
  const bought = buyAtDesk({
    departure,
    cabin: 'economy',
    holdBag: true,
    now,
    purseMinor: coins(5000),
    rng: createRng(7),
    current: null,
    seed: SEED,
  });
  if (!bought.ok) throw new Error(`${departure.flightId}: ${bought.reason}`);
  const dropped = dropBag(bought.ticket, now + 1);
  if (!dropped.ok) throw new Error(dropped.reason);
  const cleared = passSecurity(dropped.ticket, now + 5);
  if (!cleared.ok) throw new Error(cleared.reason);
  return { ...cleared.ticket, group };
}

describe('the minutes a flight can be boarded', () => {
  it('covers flights on time and flights that are late', () => {
    expect(SOLD.length).toBeGreaterThan(6);
    expect(SOLD.some((d) => d.departsAt === d.scheduledAt)).toBe(true);
    expect(SOLD.some((d) => d.departsAt > d.scheduledAt)).toBe(true);
  });

  it.each([1, 2, 3, 4] as const)(
    'opens at the call for group %i and shuts with the gate',
    (group) => {
      for (const departure of SOLD) {
        const ticket = atTheGate(departure, group);
        const called = groupCalledAt(ticket);
        const shuts = departure.departsAt - FLIGHTS.gateClosesSimMinutes;
        const minutes: number[] = [];
        for (let now = departure.departsAt - 70; now <= departure.departsAt + 5; now += 1) {
          const done = boardFlight(ticket, now, ticket.gate);
          if (done.ok) minutes.push(now);
          else expect(done.reason).toBe(now < called ? 'not-called' : 'gate-closed');
        }
        /* A sim minute is a second and a half: a whole real minute, for the last group too. */
        const seconds = (minutes.length * CLOCK.secondsPerSimHour) / 60;
        expect(seconds, departure.flightId).toBeGreaterThanOrEqual(60);
        expect(minutes[0]).toBe(called);
        expect(minutes.at(-1)).toBe(shuts - 1);
      }
    },
  );
});
