import { describe, expect, it } from 'vitest';
import {
  AIRPORT_GATES,
  AIRPORT_PASS_GATE_ID,
  CHECKIN_DESK_ID,
  RIVERSIDE_INTL,
} from '@roomate/content';
import { flightSpotAt, gateOf } from './flightSpots.ts';

const at = (id: string): { x: number; z: number } => {
  const found = RIVERSIDE_INTL.objects.find((o) => o.id === id)?.interactAt;
  if (found === undefined) throw new Error(`${id} has nowhere to stand`);
  return found;
};

describe('where the flight steps are taken', () => {
  it('finds each step standing at its own spot', () => {
    expect(flightSpotAt(at(CHECKIN_DESK_ID).x, at(CHECKIN_DESK_ID).z)).toBe('desk');
    expect(flightSpotAt(at(AIRPORT_PASS_GATE_ID).x, at(AIRPORT_PASS_GATE_ID).z)).toBe('security');
  });

  it('gives every gate its own desk, which boards that gate', () => {
    expect(AIRPORT_GATES.length).toBeGreaterThan(1);
    for (const { gate, deskId } of AIRPORT_GATES) {
      const spot = flightSpotAt(at(deskId).x, at(deskId).z);
      expect(gateOf(spot)).toBe(gate);
    }
  });

  it('offers nothing in the middle of the hall', () => {
    expect(flightSpotAt(8, 28)).toBeNull();
  });

  it('serves the player at a desk the queue is not using', () => {
    expect(CHECKIN_DESK_ID).not.toBe('air-desk-1');
  });
});
