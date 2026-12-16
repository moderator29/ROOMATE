import { describe, expect, it } from 'vitest';
import {
  GROUND_FLOOR,
  HOME_FLOOR,
  PORTALS,
  OVERNIGHT_FLOOR_9,
  OVERNIGHT_LOBBY,
  OVERNIGHT_ROOF,
} from '@roomate/content';
import { rideDisplay, startRide, stepRide, type Ride } from './liftRide.ts';

function portal(from: string, to: string) {
  const found = PORTALS.find((p) => p.kind === 'lift' && p.from === from && p.to === to);
  if (found === undefined) throw new Error(`no lift ${from} to ${to}`);
  return found;
}

/** Ride until the doors open at the chosen floor, recording what the car showed. */
function ride(from: string, to: string) {
  let current: Ride | null = startRide(portal(from, to));
  if (current === null) throw new Error('no ride');
  const shown: string[] = [];
  let chimes = 0;
  for (let i = 0; i < 2000; i += 1) {
    const step = stepRide(current, 0.05);
    current = step.ride;
    chimes += step.events.filter((event) => event.kind === 'chime').length;
    const plate = rideDisplay(current);
    if (shown.at(-1) !== plate) shown.push(plate);
    if (step.arrived) return { seconds: current.elapsed, shown, chimes };
  }
  throw new Error('never arrived');
}

describe('the Overnight’s lift on the shared machine', () => {
  it('rides the lobby to nine, counting every floor on the way', () => {
    const done = ride(OVERNIGHT_LOBBY, OVERNIGHT_FLOOR_9);
    expect(done.shown).toEqual(['G', '1', '2', '3', '4', '5', '6', '7', '8', '9']);
    expect(done.chimes).toBe(1);
    expect(done.seconds).toBeGreaterThan(4);
    expect(done.seconds).toBeLessThan(12);
  });

  it('rides nine to the roof and back down to the lobby', () => {
    expect(ride(OVERNIGHT_FLOOR_9, OVERNIGHT_ROOF).shown).toEqual(['9', '10', '11', 'R']);
    expect(ride(OVERNIGHT_ROOF, OVERNIGHT_LOBBY).shown.at(-1)).toBe('G');
  });

  it('rides Number 14 from the ground up to the flat, counting G 1 2 3, one ding', () => {
    const done = ride(GROUND_FLOOR, HOME_FLOOR);
    expect(done.shown).toEqual(['G', '1', '2', '3']);
    expect(done.chimes).toBe(1);
    expect(done.seconds).toBeGreaterThan(5);
    expect(done.seconds).toBeLessThan(16);
  });

  it('is no ride for a portal that is not a lift', () => {
    const door = PORTALS.find((p) => p.kind === 'door' && p.to !== null);
    if (door === undefined) throw new Error('no door');
    expect(startRide(door)).toBeNull();
  });
});
