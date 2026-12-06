import { describe, expect, it } from 'vitest';
import { INTERACT } from '@roomate/content';
import { farFrom, greetNearby, type GreetableAgent } from './greet.js';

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

describe('being apart before being met', () => {
  it('reports whoever is outside greeting distance', () => {
    const cast = [at('boss', 0.5, 0), at('billpayer', 9, 9)];
    expect(farFrom(cast, { x: 0, z: 0 })).toEqual(['billpayer']);
  });

  it('reports nobody when the whole flat is huddled together', () => {
    // This is the flat's real spawn corner: all four points inside a metre.
    const cast = [at('billpayer', 2, 3.4), at('freeloader', 1.4, 1.9)];
    expect(farFrom(cast, { x: 1.4, z: 2.7 })).toEqual([]);
  });

  it('stops the opening quest completing itself at spawn', () => {
    // Nobody has been apart yet, so nobody is a candidate to be greeted.
    const cast = [at('billpayer', 2, 3.4), at('freeloader', 1.4, 1.9)];
    const player = { x: 1.4, z: 2.7 };
    const apart = new Set(farFrom(cast, player));
    const reachable = cast.filter((agent) => apart.has(agent.id));
    expect(greetNearby(reachable, player, new Set())).toEqual([]);
  });

  it('meets him once he has walked off and come back', () => {
    const cast = [at('billpayer', 2, 3.4)];
    const player = { x: 1.4, z: 2.7 };
    const apart = new Set<string>();
    // He wanders to the kitchen...
    for (const id of farFrom([at('billpayer', 10, 2)], player)) apart.add(id);
    // ...and then comes back.
    const reachable = cast.filter((agent) => apart.has(agent.id));
    expect(greetNearby(reachable, player, new Set())).toEqual(['billpayer']);
  });
});
