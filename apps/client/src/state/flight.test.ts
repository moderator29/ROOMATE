/**
 * Buying a ticket at the desk goes through the Jar (ruling d2e08ae6): the
 * purse, the wallet and the Trail move together, and a refused spend leaves
 * no ticket behind.
 */

import { beforeEach, describe, expect, it } from 'vitest';
import { FLIGHTS, coins } from '@roomate/content';
import {
  boardAt,
  checkInOpen,
  departureStatus,
  freeSeats,
  soldAtDesk,
  TICKET_LINE_IDS,
  type FlightDeparture,
} from '@roomate/sim';
import { parseFlight, useFlight } from './flight.ts';
import { useJar } from './jar.ts';
import { useProfile } from './profile.ts';

const NOON = 13 * 60;
const AT = { day: 1, minuteOfDay: NOON };
const OWN = coins(1300);

function openDeparture(): FlightDeparture {
  const found = boardAt('riverside-intl', NOON, FLIGHTS.scheduleSeed).find(
    (d) => soldAtDesk(d) && checkInOpen(d, NOON) && departureStatus(d, NOON) !== 'departed',
  );
  if (found === undefined) throw new Error('a flight should be checking in at 13:00');
  return found;
}

beforeEach(() => {
  useFlight.getState().reset();
  useJar.getState().reset();
  useProfile.setState({ coinsMinor: OWN });
});

describe('buying a ticket', () => {
  it('takes the fare through the Jar and writes it into the Trail', () => {
    const before = useJar.getState().ledger.length;
    const answer = useFlight.getState().buy(openDeparture(), 'economy', true, null, NOON, AT);
    expect(answer.ok).toBe(true);

    const ticket = useFlight.getState().ticket;
    if (ticket === null) throw new Error('a ticket should be held');
    expect(useProfile.getState().coinsMinor).toBe(OWN - ticket.paidMinor);

    const ledger = useJar.getState().ledger;
    const last = ledger.at(-1);
    expect(ledger.length).toBeGreaterThan(before);
    expect(last?.kind).toBe('spend');
    expect(last?.amountMinor).toBe(ticket.paidMinor);
    expect(last?.balanceAfter).toBe(useProfile.getState().coinsMinor);
  });

  it('seats you where you chose and charges the seat fee through the Jar', () => {
    const departure = openDeparture();
    const seat = freeSeats(departure.flightId, FLIGHTS.scheduleSeed, 'economy')[0] ?? null;
    if (seat === null) throw new Error('economy should have a free seat');
    const answer = useFlight.getState().buy(departure, 'economy', false, seat, NOON, AT);
    expect(answer.ok).toBe(true);
    const ticket = useFlight.getState().ticket;
    expect(ticket?.seat).toBe(seat);
    expect(ticket?.lines.find((line) => line.id === 'seat')?.amountMinor).toBe(
      FLIGHTS.seatChoiceMinor,
    );
    expect(useJar.getState().ledger.at(-1)?.amountMinor).toBe(ticket?.paidMinor);
  });

  it('grants nothing when the Jar refuses the spend', () => {
    const real = useJar.getState().spend;
    useJar.setState({ spend: () => ({ ok: false, reason: 'refused' }) });
    try {
      const answer = useFlight.getState().buy(openDeparture(), 'economy', false, null, NOON, AT);
      expect(answer.ok).toBe(false);
      expect(useFlight.getState().ticket).toBeNull();
      expect(useProfile.getState().coinsMinor).toBe(OWN);
    } finally {
      useJar.setState({ spend: real });
    }
  });
});

describe('moving a missed flight at the desk', () => {
  const clockOf = (minute: number): typeof AT => ({
    day: Math.floor(minute / 1440) + 1,
    minuteOfDay: minute % 1440,
  });

  function missed(): number {
    useProfile.setState({ coinsMinor: OWN });
    useFlight.getState().reset();
    const departure = openDeparture();
    expect(useFlight.getState().buy(departure, 'economy', false, null, NOON, AT).ok).toBe(true);
    return departure.departsAt - FLIGHTS.gateClosesSimMinutes;
  }

  it('takes the fee once, with a line on the Trail, and a second press takes nothing', () => {
    const now = missed();
    const before = useProfile.getState().coinsMinor;
    const old = useFlight.getState().ticket;
    expect(useFlight.getState().move(now, clockOf(now)).ok).toBe(true);
    expect(useProfile.getState().coinsMinor).toBe(before - FLIGHTS.changeFeeMinor);
    expect(useJar.getState().ledger.at(-1)?.amountMinor).toBe(FLIGHTS.changeFeeMinor);
    expect(useFlight.getState().ticket?.code).not.toBe(old?.code);

    expect(useFlight.getState().move(now, clockOf(now)).ok).toBe(false);
    expect(useProfile.getState().coinsMinor).toBe(before - FLIGHTS.changeFeeMinor);
  });

  it('comes back from a reload as the moved ticket, so nothing is lost or paid twice', () => {
    const now = missed();
    useFlight.getState().move(now, clockOf(now));
    const { ticket, rng } = useFlight.getState();
    const back = parseFlight(JSON.parse(JSON.stringify({ ticket, rng })));
    expect(back.ticket).toEqual(ticket);
    useFlight.setState({ ticket: back.ticket, rng: back.rng });
    const coinsNow = useProfile.getState().coinsMinor;
    expect(useFlight.getState().move(now, clockOf(now)).ok).toBe(false);
    expect(useProfile.getState().coinsMinor).toBe(coinsNow);
  });

  it('keeps the ticket and the coins when he has too few', () => {
    const now = missed();
    const old = useFlight.getState().ticket;
    useProfile.setState({ coinsMinor: FLIGHTS.changeFeeMinor - 1 });
    const said = useFlight.getState().move(now, clockOf(now));
    expect(said.ok).toBe(false);
    expect(said.line).toContain('Not enough');
    expect(useFlight.getState().ticket).toEqual(old);
    expect(useProfile.getState().coinsMinor).toBe(FLIGHTS.changeFeeMinor - 1);
  });
});

describe('a ticket through a reload', () => {
  it('comes back whole with every line its price can have', () => {
    const departure = openDeparture();
    const seat = freeSeats(departure.flightId, FLIGHTS.scheduleSeed, 'economy')[0] ?? null;
    expect(useFlight.getState().buy(departure, 'economy', true, seat, NOON, AT).ok).toBe(true);
    /* Missed and moved once, so the fee for that is on it too. */
    const shut = departure.departsAt - FLIGHTS.gateClosesSimMinutes;
    expect(useFlight.getState().move(shut, { day: 1, minuteOfDay: shut }).ok).toBe(true);
    const { ticket, rng } = useFlight.getState();
    expect(ticket?.lines.map((line) => line.id)).toEqual([...TICKET_LINE_IDS]);
    const saved: unknown = JSON.parse(JSON.stringify({ ticket, rng }));
    expect(parseFlight(saved)).toEqual({ ticket, rng });
  });

  it('still loads a save written before, on board or not, without its own boarding time', () => {
    const ticket = {
      code: 'ABCDEF',
      flightId: 'roomate-502-0',
      label: 'ROOMATE 502',
      toName: 'Saltmere',
      cabin: 'economy',
      seat: '8F',
      gate: '1',
      group: 4,
      departsAt: 918,
      holdBag: true,
      lines: [
        { id: 'fare', amountMinor: 100 },
        { id: 'walk-up', amountMinor: 25 },
        { id: 'hold-bag', amountMinor: 30 },
      ],
      paidMinor: 155,
      cleared: true,
      bagDropped: true,
      boarded: false,
    };
    for (const boarded of [false, true]) {
      const saved = { ticket: { ...ticket, boardsAt: 883, boarded }, rng: { seed: 7 } };
      expect(parseFlight(saved)).toEqual({ ticket: { ...ticket, boarded }, rng: { seed: 7 } });
    }
  });
});
