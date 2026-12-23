import { describe, expect, it } from 'vitest';
import type { CrowdPerson } from '@roomate/sim';
import { createClearLane, type WallPlace } from './clearLane.ts';

/** Ten places along a wall at z = 2, a metre apart, the wall to +z. */
const places: readonly WallPlace[] = Array.from({ length: 10 }, (_, x) => ({ x, z: 2, wall: 0 }));

const person = (id: string, over: Partial<CrowdPerson> = {}): CrowdPerson =>
  ({
    id,
    x: 4.2,
    z: 0.5,
    facing: 0,
    speed: 0,
    activity: 'standing',
    reason: null,
    ...over,
  }) as unknown as CrowdPerson;

const only = (people: readonly CrowdPerson[]): CrowdPerson => {
  const [one] = people;
  if (one === undefined) throw new Error('nobody');
  return one;
};

describe('whoever stops, stops at the wall', () => {
  it('stands somebody already there at the nearest free place, back to the bricks', () => {
    const people = [person('a')];
    createClearLane(places).step(people, 0.1);
    expect(only(people)).toMatchObject({ x: 4, z: 2 });
    expect(Math.cos(only(people).facing)).toBeCloseTo(-1);
  });

  it('gives two people two places', () => {
    const people = [person('a'), person('b')];
    createClearLane(places).step(people, 0.1);
    expect(new Set(people.map(({ x }) => x)).size).toBe(2);
  });

  it('walks a walker over when they stop, and back when they go, never at once', () => {
    const lane = createClearLane(places);
    lane.step([person('a', { speed: 1.2 })], 0.1);
    let last = { x: 4.2, z: 0.5 };
    let highest = 0;
    for (let i = 0; i < 80; i += 1) {
      const people = [person('a', { speed: i < 40 ? 0 : 1.2 })];
      lane.step(people, 0.1);
      const { x, z } = only(people);
      expect(Math.hypot(x - last.x, z - last.z)).toBeLessThan(0.13);
      last = { x, z };
      highest = Math.max(highest, z);
    }
    expect(highest).toBeCloseTo(2);
    expect(last.z).toBeCloseTo(0.5);
  });

  it('leaves walkers, the seated, the served, the keepers and those at a zebra alone', () => {
    const people = [
      person('w', { speed: 1.2 }),
      person('s', { activity: 'sitting' }),
      person('q', { activity: 'queuing' }),
      person('keeper-orla'),
      person('passer:1:1:0', { reason: 'crossing' }),
    ];
    createClearLane(places).step(people, 0.1);
    for (const { x, z } of people) expect([x, z]).toEqual([4.2, 0.5]);
  });

  it('stands a pair who talk side by side, face to face', () => {
    const talk = { id: 't' } as unknown as NonNullable<CrowdPerson['talk']>;
    const people = [person('a', { talk }), person('b', { talk })];
    createClearLane(places).step(people, 0.1);
    const [a, b] = people;
    if (a === undefined || b === undefined) throw new Error('nobody');
    expect(Math.abs(a.x - b.x)).toBe(1);
    expect(Math.sin(a.facing) * (b.x - a.x)).toBeGreaterThan(0.9);
    expect(Math.sin(b.facing) * (a.x - b.x)).toBeGreaterThan(0.9);
  });
});
