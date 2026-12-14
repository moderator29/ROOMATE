/**
 * Fares, the day cap, tickets through the Jar, the gates and the planner
 * (`docs/design/TRAIN.md` §7, §11 and §13, tests 5 to 9).
 */

import {
  JOURNEY_TUNING,
  LOOP_ROUTE,
  TAILWAY_DAY_CAP_MINOR,
  TAILWAY_STOPS,
  coins,
  type CityPoint,
} from '@roomate/content';
import { describe, expect, it } from 'vitest';
import { createRng } from '../../core/rng.js';
import { openWallet } from '../../economy/wallet.js';
import { tailwayDeparturesAt } from './board.js';
import { tailwayFareForRides, type TailwayRide } from './fares.js';
import { tailwayGateCheck } from './gates.js';
import { planJourneys, tailwayWalkMetres, tailwayWalkMinutes } from './planner.js';
import { buyTailwayTicket, quoteTailwayTicket, sellTailwayTicket, tailwaySpentToday } from './ticket.js';

const DAY = 1440;
const at = (hour: number, minute = 0): number => DAY + hour * 60 + minute;

/** Number 14's kerb, and the airport terminal's door. */
const HOME: CityPoint = { x: -36, z: 26 };
const AIRPORT: CityPoint = { x: 1480, z: 190 };

function ride(lineId: string, fromStop: string, toStop: string, departs: number): TailwayRide {
  return { lineId, fromStop, toStop, direction: 0, departs, arrives: departs + 5 };
}

describe('fares', () => {
  it('charges a one-zone metro ride 5 and a ride into zone 2 7', () => {
    expect(tailwayFareForRides([ride('moss', 'old-lanes', 'harbour', at(8))]).fareMinor).toBe(
      coins(5),
    );
    expect(tailwayFareForRides([ride('copper', 'larkhill', 'central', at(8))]).fareMinor).toBe(
      coins(7),
    );
  });

  it('covers one metro connection with a Glide ticket', () => {
    const total = tailwayFareForRides([
      ride('moss', 'old-lanes', 'central', at(8)),
      ride('glide', 'central', 'airport-terminal', at(8, 10)),
    ]);
    expect(total.fareMinor).toBe(coins(12));
    expect(total.items).toHaveLength(1);
  });

  it('counts buses within an hour as one fare, and the night bus at its own price', () => {
    const day = tailwayFareForRides([
      ride('bus-1', 'central-bus', 'hillcrest', at(9)),
      ride('bus-4', 'hillcrest', 'villa-gate', at(9, 20)),
    ]);
    expect(day.fareMinor).toBe(coins(4));
    const night = tailwayFareForRides([ride('bus-n', 'lampside', 'block-gate', at(23, 30))]);
    expect(night.fareMinor).toBe(coins(6));
  });

  it('charges the fare that crosses the day cap only up to the cap, and nothing after', () => {
    const glide = [ride('glide', 'central', 'airport-terminal', at(8))];
    expect(tailwayFareForRides(glide, { spentTodayMinor: coins(10) }).fareMinor).toBe(
      TAILWAY_DAY_CAP_MINOR - coins(10),
    );
    const capped = tailwayFareForRides(glide, { spentTodayMinor: TAILWAY_DAY_CAP_MINOR });
    expect(capped.fareMinor).toBe(0);
    expect(capped.capReached).toBe(true);
  });

  it('keeps the Express and the coast ferry outside the cap, First at its own price', () => {
    const express = [ride('express', 'central', 'harbour', at(8))];
    const spent = { spentTodayMinor: TAILWAY_DAY_CAP_MINOR };
    expect(tailwayFareForRides(express, spent).fareMinor).toBe(coins(48));
    expect(tailwayFareForRides(express, { ...spent, cls: 'first' }).fareMinor).toBe(coins(85));
  });
});

describe('tickets through the Jar', () => {
  const clock = { day: 1, minuteOfDay: 8 * 60 };

  function quote(from: string, to: string, spentTodayMinor = 0) {
    const result = quoteTailwayTicket(from, to, at(8), { spentTodayMinor });
    if (!result.ok) throw new Error(result.reason);
    return result.quote;
  }

  it('debits exactly the quoted fare and only then issues the ticket', () => {
    const wallet = openWallet('ringtail', coins(50));
    const q = quote('central', 'airport-terminal');
    expect(q.fareMinor).toBe(coins(12));
    const bought = buyTailwayTicket(wallet, q, createRng(7), clock);
    expect(bought.ok).toBe(true);
    if (!bought.ok) return;
    expect(bought.wallet.balanceMinor).toBe(coins(38));
    expect(bought.txn?.amountMinor).toBe(coins(12));
    expect(bought.ticket.code).toMatch(/^TW-[A-Z2-9]{6}$/);
    expect(bought.ticket.expiresAt).toBeGreaterThan(q.arrives);
  });

  it('refuses when the Jar is short, and changes nothing', () => {
    const wallet = openWallet('ringtail', coins(3));
    const bought = buyTailwayTicket(
      wallet,
      quote('central', 'airport-terminal'),
      createRng(7),
      clock,
    );
    expect(bought.ok).toBe(false);
    if (bought.ok) return;
    expect(bought.reason).toBe('Not enough coins in the jar.');
    expect(wallet.balanceMinor).toBe(coins(3));
    expect(wallet.ledger).toHaveLength(1);
  });

  it('issues a capped journey free without touching the Jar', () => {
    const wallet = openWallet('ringtail', coins(2));
    const q = quote('central', 'airport-terminal', TAILWAY_DAY_CAP_MINOR);
    expect(q.fareMinor).toBe(0);
    const bought = buyTailwayTicket(wallet, q, createRng(7), clock);
    expect(bought.ok && bought.txn === null && bought.wallet === wallet).toBe(true);
  });

  it('makes the same code from the same seed', () => {
    const wallet = openWallet('ringtail', coins(50));
    const q = quote('central', 'lampside');
    const a = buyTailwayTicket(wallet, q, createRng(42), clock);
    const b = buyTailwayTicket(wallet, q, createRng(42), clock);
    expect(a.ok && b.ok && a.ticket.code === b.ticket.code).toBe(true);
  });

  it('refuses a quote to the same stop, to a listed station, or First off the Express', () => {
    expect(quoteTailwayTicket('central', 'central', at(8))).toEqual({
      ok: false,
      reason: 'same-stop',
    });
    expect(quoteTailwayTicket('central', 'saltmere', at(8))).toEqual({
      ok: false,
      reason: 'listed',
    });
    expect(quoteTailwayTicket('central', 'lampside', at(8), { cls: 'first' })).toEqual({
      ok: false,
      reason: 'first-not-sold',
    });
  });
});

describe('the gates', () => {
  const wallet = openWallet('ringtail', coins(50));
  const q = quoteTailwayTicket('central', 'airport-terminal', at(8));
  const bought = q.ok
    ? buyTailwayTicket(wallet, q.quote, createRng(1), { day: 1, minuteOfDay: 480 })
    : null;
  const ticket = bought?.ok === true ? bought.ticket : null;

  it('open for an unexpired ticket from or to the station', () => {
    expect(ticket).not.toBeNull();
    if (ticket === null) return;
    expect(tailwayGateCheck(ticket, 'central', at(8, 1))).toEqual({ ok: true });
    expect(tailwayGateCheck(ticket, 'airport-terminal', at(8, 20))).toEqual({ ok: true });
  });

  it('stay shut at another station, and after the ticket runs out', () => {
    if (ticket === null) return;
    expect(tailwayGateCheck(ticket, 'lampside', at(8, 1))).toEqual({
      ok: false,
      reason: 'wrong-station',
      ticketFor: 'central',
    });
    expect(tailwayGateCheck(ticket, 'central', ticket.expiresAt)).toEqual({
      ok: false,
      reason: 'expired',
      at: ticket.expiresAt,
    });
  });
});

describe('planJourneys, for the map', () => {
  it('always offers walking, with its honest time', () => {
    const options = planJourneys(HOME, AIRPORT, at(8));
    const walk = options.find((option) => option.mode === 'walk');
    expect(walk?.minutes).toBe(tailwayWalkMinutes(tailwayWalkMetres(HOME, AIRPORT)));
    expect(walk?.fareMinor).toBe(0);
  });

  it('recommends the Glide from the flat to the airport, for 12 coins', () => {
    const [best] = planJourneys(HOME, AIRPORT, at(8));
    expect(best?.recommended).toBe(true);
    expect(best?.mode).toBe('glide');
    expect(best?.fareMinor).toBe(coins(12));
    const glide = best?.legs.find((leg) => leg.kind === 'ride');
    expect(glide?.kind === 'ride' && glide.platform).toBe('5');
  });

  it('applies the day cap to what the Jar will lose', () => {
    const [best] = planJourneys(HOME, AIRPORT, at(8), { spentTodayMinor: coins(10) });
    expect(best?.fareMinor).toBe(coins(6));
  });

  it('offers no train beyond walking reach of every station', () => {
    const nowhere: CityPoint = { x: -1800, z: 1800 };
    const options = planJourneys(HOME, nowhere, at(8));
    expect(options).toHaveLength(1);
    expect(options[0]?.mode).toBe('walk');
  });

  it('offers no ride that does not beat walking by the margin', () => {
    for (const stop of TAILWAY_STOPS) {
      for (const option of planJourneys(HOME, stop.at, at(12))) {
        if (option.mode === 'walk') continue;
        const walk = tailwayWalkMinutes(tailwayWalkMetres(HOME, stop.at));
        expect(option.arrives - at(12)).toBeLessThanOrEqual(
          walk - JOURNEY_TUNING.beatWalkByMinutes,
        );
      }
    }
  });

  it('offers no rail after the last train, and the night bus where it runs', () => {
    const lampside = { x: 380, z: -260 };
    const late = planJourneys({ x: -360, z: -160 }, lampside, at(25, 28));
    expect(
      late.some((o) => o.legs.some((leg) => leg.kind === 'ride' && leg.mode === 'metro')),
    ).toBe(false);
    expect(
      late.some((o) => o.legs.some((leg) => leg.kind === 'ride' && leg.lineId === 'bus-n')),
    ).toBe(true);
  });

  it('never plans to or through a listed station', () => {
    const saltmere = { x: 5200, z: -1800 };
    const options = planJourneys(HOME, saltmere, at(9));
    expect(options.every((o) => o.mode === 'walk')).toBe(true);
  });

  it('is the same at the same minute on every run', () => {
    expect(planJourneys(HOME, AIRPORT, at(8, 3))).toEqual(planJourneys(HOME, AIRPORT, at(8, 3)));
  });

  it('walks by the measure it is handed, and by the straight line times the detour without one', () => {
    const plain = planJourneys(HOME, AIRPORT, at(8));
    const twice = planJourneys(HOME, AIRPORT, at(8), {
      walkMetres: (a, b) => 2 * tailwayWalkMetres(a, b),
    });
    const walkOf = (options: typeof plain) => options.find((o) => o.mode === 'walk');
    expect(walkOf(plain)?.minutes).toBe(tailwayWalkMinutes(tailwayWalkMetres(HOME, AIRPORT)));
    expect(walkOf(twice)?.minutes).toBe(tailwayWalkMinutes(2 * tailwayWalkMetres(HOME, AIRPORT)));
    const firstLeg = twice.find((o) => o.mode === 'glide')?.legs[0];
    expect(firstLeg?.kind === 'walk' && firstLeg.metres).toBe(
      2 * tailwayWalkMetres(HOME, { x: 180, z: 0 }),
    );
  });

  it('offers the Loop across Market Row when it beats the walk, for the map to show', () => {
    /*
     * Thread Corner to Long Room Gate, just as a coach is due, with a street
     * router that makes the walk long (round the blocks). On the straight
     * line the Row is small enough that walking wins, and then the Loop is
     * rightly not offered.
     */
    const kerb = (id: string) => LOOP_ROUTE.stops.find((stop) => stop.id === id);
    const from = kerb('thread-corner');
    const to = kerb('long-room-gate');
    expect(from !== undefined && to !== undefined).toBe(true);
    if (from === undefined || to === undefined) return;
    const due = tailwayDeparturesAt('thread-corner', at(10), 4).rows.find(
      (row) => row.lineId === 'loop' && row.status !== 'departed',
    );
    expect(due).toBeDefined();
    if (due === undefined) return;
    const roundTheBlocks = {
      walkMetres: (a: CityPoint, b: CityPoint) => 10 * tailwayWalkMetres(a, b),
    };
    const options = planJourneys(from, to, due.departs - 1, roundTheBlocks);
    const loop = options.find((o) =>
      o.legs.some((leg) => leg.kind === 'ride' && leg.lineId === 'loop'),
    );
    expect(loop).toBeDefined();
    expect(loop?.fareMinor).toBe(coins(6));
  });
});

describe('selling a ticket, as the server and the offline client both do', () => {
  const clock = { day: 1, minuteOfDay: 8 * 60 };

  it('sells once per press, and a repeat press moves nothing', () => {
    const wallet = openWallet('ringtail', coins(50));
    const first = sellTailwayTicket({ wallet, tickets: [], fromStop: 'central', toStop: 'airport-terminal', clock, requestId: 'press-1' });
    expect(first.ok && !first.repeat).toBe(true);
    if (!first.ok) return;
    expect(first.wallet.balanceMinor).toBe(coins(38));
    const again = sellTailwayTicket({ wallet: first.wallet, tickets: first.tickets, fromStop: 'central', toStop: 'airport-terminal', clock, requestId: 'press-1' });
    expect(again.ok && again.repeat).toBe(true);
    if (!again.ok) return;
    expect(again.wallet.balanceMinor).toBe(coins(38));
    expect(again.tickets).toHaveLength(1);
    /* The same press makes the same code on every device. */
    const elsewhere = sellTailwayTicket({ wallet, tickets: [], fromStop: 'central', toStop: 'airport-terminal', clock, requestId: 'press-1' });
    expect(elsewhere.ok && elsewhere.ticket.code).toBe(first.ticket.code);
  });

  it('says how much more the Jar needs, and changes nothing', () => {
    const wallet = openWallet('ringtail', coins(3));
    const sale = sellTailwayTicket({ wallet, tickets: [], fromStop: 'central', toStop: 'airport-terminal', clock, requestId: 'p' });
    expect(sale).toEqual({ ok: false, code: 'short', reason: 'Not enough coins in the jar.', shortMinor: coins(9) });
  });

  it('caps the day from the tickets already held', () => {
    let wallet = openWallet('ringtail', coins(100));
    let tickets: readonly import('./ticket.js').TailwayTicket[] = [];
    for (const [i, to] of ['airport-terminal', 'tower-quay', 'lampside'].entries()) {
      const sale = sellTailwayTicket({ wallet, tickets, fromStop: 'central', toStop: to, clock, requestId: `cap-${i}` });
      if (!sale.ok) throw new Error(sale.reason);
      wallet = sale.wallet;
      tickets = sale.tickets;
    }
    /* 12 + 5 would be 17: the second stops at the cap of 16, the third is free. */
    expect(tailwaySpentToday(tickets, 1)).toBe(TAILWAY_DAY_CAP_MINOR);
    expect(wallet.balanceMinor).toBe(coins(100) - TAILWAY_DAY_CAP_MINOR);
    expect(tickets.at(-1)?.priceMinor).toBe(0);
  });
});
