import { describe, expect, it } from 'vitest';
import { INTERACT } from '@roomate/content';
import { greetNearby, type GreetableAgent } from './greet.js';

function at(id: 'boss' | 'billpayer' | 'freeloader', x: number, z: number): GreetableAgent {
  return { id, mover: { x, z } };
}

describe('greeting a roommate', () => {
  it('meets the one you have walked up to', () => {
    const cast = [at('boss', 0.5, 0), at('billpayer', 9, 9)];
    expect(greetNearby(cast, { x: 0, z: 0 }, new Set())).toEqual(['boss']);
  });

  it('leaves out anyone across the flat', () => {
    const cast = [at('boss', 9, 9)];
    expect(greetNearby(cast, { x: 0, z: 0 }, new Set())).toEqual([]);
  });

  it('counts a roommate once, however often you pass him', () => {
    const cast = [at('boss', 0.5, 0)];
    expect(greetNearby(cast, { x: 0, z: 0 }, new Set(['boss']))).toEqual([]);
  });

  it('answers nearest first, so one greeting at a time takes the obvious one', () => {
    const cast = [at('billpayer', 0, 1.6), at('boss', 0, 0.4)];
    expect(greetNearby(cast, { x: 0, z: 0 }, new Set())).toEqual(['boss', 'billpayer']);
  });

  it('greets from further away than it takes to use something', () => {
    // You say hello by coming over, not by standing on his feet.
    expect(INTERACT.greetMetres).toBeGreaterThan(INTERACT.reachMetres);
    const justPastReach = (INTERACT.reachMetres + INTERACT.greetMetres) / 2;
    const cast = [at('boss', justPastReach, 0)];
    expect(greetNearby(cast, { x: 0, z: 0 }, new Set())).toEqual(['boss']);
  });

  it('measures a circle, not a square', () => {
    // A corner of the bounding box is further away than the radius allows.
    const corner = INTERACT.greetMetres * 0.75;
    const cast = [at('boss', corner, corner)];
    expect(greetNearby(cast, { x: 0, z: 0 }, new Set())).toEqual([]);
  });
});
