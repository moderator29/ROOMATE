import { describe, expect, it } from 'vitest';
import { clockLabel } from '@roomate/content';
import { groupCalledAt, type Ticket } from '@roomate/sim';
import { passLine } from './passLine.ts';

const ticket = {
  gate: '1',
  group: 4,
  boardsAt: 14 * 60 + 43,
  departsAt: 15 * 60 + 18,
  cleared: false,
  boarded: false,
} as unknown as Ticket;

describe('the pass along the top', () => {
  it('gives his own group the time the boarding pass prints, not when the gate opens', () => {
    const called = clockLabel(groupCalledAt(ticket));
    expect(called).not.toBe(clockLabel(ticket.boardsAt));
    expect(passLine(ticket, 800)).toContain(called);
    expect(passLine({ ...ticket, cleared: true }, 800)).toContain(called);
  });
});
