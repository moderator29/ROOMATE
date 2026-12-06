import { describe, expect, it } from 'vitest';
import { INTERACT } from '@roomate/content';
import { greetablesInRange, type GreetableAgent } from './greet.js';

function at(id: 'boss' | 'billpayer' | 'freeloader', x: number, z: number): GreetableAgent {
  return { id, mover: { x, z } };
}

describe('who you could say hello to', () => {
  it('offers the one you have walked up to', () => {
    const cast = [at('boss', 0.5, 0), at('billpayer', 9, 9)];
    expect(greetablesInRange(cast, { x: 0, z: 0 }, new Set())).toEqual(['boss']);
  });

  it('leaves out anyone across the flat', () => {
    const cast = [at('boss', 9, 9)];
    expect(greetablesInRange(cast, { x: 0, z: 0 }, new Set())).toEqual([]);
  });

  it('stops offering a roommate once he has been met', () => {
    const cast = [at('boss', 0.5, 0)];
    expect(greetablesInRange(cast, { x: 0, z: 0 }, new Set(['boss']))).toEqual([]);
  });

  it('answers nearest first, because the button shows the first one', () => {
    const cast = [at('billpayer', 0, 1.6), at('boss', 0, 0.4)];
    expect(greetablesInRange(cast, { x: 0, z: 0 }, new Set())).toEqual(['boss', 'billpayer']);
  });

  it('reaches further than it takes to use something', () => {
    // You say hello by coming over, not by standing on his feet — and he is
    // walking while you do it, so the radius has to forgive a step.
    expect(INTERACT.greetMetres).toBeGreaterThan(INTERACT.reachMetres);
    const justPastReach = (INTERACT.reachMetres + INTERACT.greetMetres) / 2;
    const cast = [at('boss', justPastReach, 0)];
    expect(greetablesInRange(cast, { x: 0, z: 0 }, new Set())).toEqual(['boss']);
  });

  it('measures a circle, not a square', () => {
    // A corner of the bounding box is further away than the radius allows.
    const corner = INTERACT.greetMetres * 0.75;
    const cast = [at('boss', corner, corner)];
    expect(greetablesInRange(cast, { x: 0, z: 0 }, new Set())).toEqual([]);
  });

  it('offers the spawn huddle without meeting anybody', () => {
    // The flat's four spawn points sit inside a metre of each other, which is
    // what made an earlier proximity rule finish the opening quest before the
    // player had moved. Offering is not meeting: everyone here is on the
    // button, and nobody is met until the player presses it.
    const cast = [at('billpayer', 2, 3.4), at('freeloader', 1.4, 1.9)];
    const offered = greetablesInRange(cast, { x: 1.4, z: 2.7 }, new Set());
    expect([...offered].sort()).toEqual(['billpayer', 'freeloader']);
  });
});
