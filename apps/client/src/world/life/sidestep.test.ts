import { describe, expect, it } from 'vitest';
import { LENS_BERTH, SIDESTEP } from '@roomate/content';
import type { CrowdPerson } from '@roomate/sim';
import { createRoundLens, roundEachOther, stepAside, type Walker } from './sidestep.ts';

const DT = 1 / 30;
const LENS = { x: 0, z: 0 };
const EAST = Math.PI / 2;
const WEST = -Math.PI / 2;

const person = (x: number, z: number, speed = 1.2): CrowdPerson => ({
  id: 'one',
  index: 0,
  tier: 'middle',
  x,
  z,
  facing: 0,
  speed,
  activity: speed > 0 ? 'walking' : 'standing',
  look: {} as unknown as CrowdPerson['look'],
  workwear: null,
  seatY: null,
  reason: null,
});

/** One person past a camera that looks along +x, a frame at a time; where they are drawn. */
const passing = (): ((p: CrowdPerson, look?: { x: number; z: number }) => CrowdPerson) => {
  const round = createRoundLens();
  return (p, look = { x: 1, z: 0 }) => {
    const people = [p];
    round.step(people, LENS, look, DT);
    return people[0] ?? p;
  };
};
const between = (a: CrowdPerson, b: CrowdPerson): number => Math.hypot(a.x - b.x, a.z - b.z);
const PACE_M = 1.2 * DT;
/** The most anybody is moved in a frame: their walk, and a step aside on top. */
const MOST_M = PACE_M + LENS_BERTH.stepMps * DT + 1e-6;

describe('round the camera', () => {
  it('goes by at arm’s length and further, never through it, and back to their own line', () => {
    for (const line of [-0.9, -0.3, 0.05, 0.4, 1]) {
      const draw = passing();
      let was: CrowdPerson | null = null;
      for (let x = 8; x > -6; x -= PACE_M) {
        const now = draw(person(x, line));
        if (now.x < 1.5 && now.x > 0) expect(Math.abs(now.z)).toBeGreaterThan(1);
        if (was !== null) expect(between(now, was)).toBeLessThan(MOST_M);
        was = now;
      }
      expect(was?.z).toBe(line);
    }
  });

  it('takes nobody back at once who stops beside it', () => {
    const draw = passing();
    let was = draw(person(5, 0.2));
    for (let x = 5; x > 1; x -= PACE_M) was = draw(person(x, 0.2));
    expect(Math.abs(was.z)).toBeGreaterThan(1);
    for (let frame = 0; frame < 60; frame += 1) {
      const now = draw(person(1, 0.2, 0));
      expect(between(now, was)).toBeLessThan(MOST_M);
      expect(Math.abs(now.z)).toBeGreaterThan(1);
      was = now;
    }
  });

  it('keeps them on the side they took, however the camera turns', () => {
    const draw = passing();
    let was = draw(person(5, 0.1));
    for (let x = 5; x > 1.6; x -= PACE_M) was = draw(person(x, 0.1));
    const side = Math.sign(was.z);
    const turns = [...Array(51).keys()].map((k) => (k <= 17 ? k * 0.03 : (34 - k) * 0.03));
    for (const turn of turns) {
      const now = draw(person(1.6, 0.1), { x: Math.cos(turn), z: Math.sin(turn) });
      expect(between(now, was)).toBeLessThan(MOST_M);
      expect(Math.sign(now.z)).toBe(side);
      was = now;
    }
  });

  it('leaves alone whoever was standing there, and whoever is well to one side', () => {
    const [still, wide] = [person(1, 0.1, 0), person(1, 3)];
    expect(passing()(still)).toBe(still);
    expect(passing()(wide)).toBe(wide);
  });
});

const walker = (id: string, x: number, z: number, facing: number): Walker => ({
  id,
  x,
  z,
  floorY: 0,
  facing,
});
const gap = (a: Walker, b: Walker): number => Math.hypot(a.x - b.x, a.z - b.z);

describe('round each other', () => {
  it('lets two on one line pass shoulder to shoulder, neither through the other', () => {
    let last: number | undefined;
    for (let t = -3; t <= 3; t += 0.05) {
      const a = walker('a', t, 9.4, EAST);
      const b = walker('b', -t, 9.4, WEST);
      roundEachOther([a, b], []);
      expect(gap(a, b)).toBeGreaterThan(SIDESTEP.shoulderM - 0.02);
      /* And nobody hops: a step aside is walked. */
      if (last !== undefined) expect(Math.abs(a.z - last)).toBeLessThan(0.05);
      last = a.z;
      if (Math.abs(t) > 1.1) expect(a.z).toBeCloseTo(9.4);
    }
  });

  it('parts two going the same way, and goes right round somebody standing', () => {
    const [a, b] = [walker('a', 0, 9.4, EAST), walker('b', 0, 9.4, EAST)];
    roundEachOther([a, b], []);
    expect(gap(a, b)).toBeGreaterThan(SIDESTEP.shoulderM - 0.02);
    const past = walker('c', 0, 9.6, EAST);
    const still = walker('queue', 0, 9.2, EAST);
    roundEachOther([past], [still]);
    expect(still).toMatchObject({ x: 0, z: 9.2 });
    expect(gap(past, still)).toBeGreaterThan(SIDESTEP.shoulderM - 0.02);
  });

  it('moves nobody for somebody on another floor, or well out of the way', () => {
    const a = walker('a', 0, 9.4, EAST);
    roundEachOther(
      [a, { ...walker('b', 0, 9.4, WEST), floorY: 5.5 }, walker('c', 0, 10.9, WEST)],
      [],
    );
    expect(a).toMatchObject({ x: 0, z: 9.4 });
  });
});

describe('the rule both use', () => {
  it('asks nothing far off or past, and the whole berth beside', () => {
    expect(stepAside(LENS_BERTH.fromM + 1, 0.2, LENS_BERTH)).toBe(0.2);
    expect(stepAside(-LENS_BERTH.behindM - 1, 0.2, LENS_BERTH)).toBe(0.2);
    expect(stepAside(0.5, 0.2, LENS_BERTH)).toBeCloseTo(LENS_BERTH.besideM, 5);
    expect(stepAside(0.5, 0.2, LENS_BERTH, -1)).toBeCloseTo(-LENS_BERTH.besideM, 5);
  });
});
