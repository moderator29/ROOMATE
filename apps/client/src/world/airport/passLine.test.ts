import { describe, expect, it } from 'vitest';
import { AIRPORT_FLIGHT_COPY, FLIGHTS, clockLabel } from '@roomate/content';
import { groupCalledAt, type Ticket } from '@roomate/sim';
import { passLine } from './passLine.ts';

const ticket = {
  gate: '1',
  group: 4,
  departsAt: 15 * 60 + 18,
  cleared: false,
  boarded: false,
} as unknown as Ticket;

describe('the pass along the top', () => {
  it('gives his own group the time the boarding pass prints, not when the gate opens', () => {
    const called = clockLabel(groupCalledAt(ticket));
    expect(called).not.toBe(clockLabel(groupCalledAt({ ...ticket, group: 1 })));
    expect(passLine(ticket, 800)).toContain(called);
    expect(passLine({ ...ticket, cleared: true }, 800)).toContain(called);
  });

  it('says the gate has shut, and what to do, once he has missed it', () => {
    const shuts = ticket.departsAt - FLIGHTS.gateClosesSimMinutes;
    expect(passLine({ ...ticket, cleared: true }, shuts - 1)).toContain('called');
    expect(passLine({ ...ticket, cleared: true }, shuts)).toBe(AIRPORT_FLIGHT_COPY.missed.chip);
  });
});
