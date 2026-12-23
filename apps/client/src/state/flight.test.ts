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

describe('a ticket with a bag and a chosen seat', () => {
  it('comes back whole from a save: four lines on it, and none dropped', () => {
    useProfile.setState({ coinsMinor: OWN });
    const departure = openDeparture();
    const seat = freeSeats(departure.flightId, FLIGHTS.scheduleSeed, 'economy')[0] ?? null;
    expect(useFlight.getState().buy(departure, 'economy', true, seat, NOON, AT).ok).toBe(true);
    const { ticket, rng } = useFlight.getState();
    expect(ticket?.lines).toHaveLength(4);
    expect(parseFlight(JSON.parse(JSON.stringify({ ticket, rng }))).ticket).toEqual(ticket);
  });
});
