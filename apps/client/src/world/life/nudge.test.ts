import { describe, expect, it } from 'vitest';
import { DRIVER_LIFE, HOP_ASIDE, NUDGE_REACTION, TRAFFIC, vehicleKind } from '@roomate/content';
import {
  NOT_WAITING,
  parkedAt,
  stepDrive,
  stepPastPeople,
  stepYieldWait,
  type CrowdPerson,
  type CrowdVehicle,
} from '@roomate/sim';
import { createNudges } from './nudge.ts';

/** A car pointing +X, its bumper at x = 2. */
const CAR: CrowdVehicle = { x: 0, z: 0, facing: Math.PI / 2, length: 4, width: 1.8 };

function person(id: string, x: number, z: number): CrowdPerson {
  return {
    id,
    index: 0,
    tier: 'middle',
    x,
    z,
    facing: 0,
    speed: 1.2,
    activity: 'walking',
    look: {} as CrowdPerson['look'],
    workwear: null,
    seatY: null,
    reason: null,
  };
}

describe('being nudged by a creeping car', () => {
  it('hops back off the bumper, tells the car off, then gets on with the day', () => {
    const nudges = createNudges();
    const crossing = person('crosser', 2.3, 0);
    const bystander = person('bystander', 2.3, 4);
    const frames: CrowdPerson[][] = [];
    for (let t = 0; t < NUDGE_REACTION.seconds + 0.5; t += 1 / 30) {
      const people = [crossing, bystander];
      nudges.step(people, [CAR], 1 / 30);
      frames.push(people.map((p) => (p === crossing || p === bystander ? p : { ...p })));
    }
    const after = (s: number): CrowdPerson => frames[Math.round(s * 30)]?.[0] ?? crossing;
    /* Hopped away from the car, and up off the ground on the way. */
    expect(after(0.5).x).toBeGreaterThan(crossing.x + NUDGE_REACTION.hopBackM * 0.9);
    expect(Math.max(...frames.slice(0, 10).map((f) => f[0]?.floorY ?? 0))).toBeGreaterThan(0.05);
    /* Facing the car, with something to say to it. */
    const telling = after(1.2);
    expect(telling.activity).toBe('talking');
    expect(Math.cos(telling.facing - -Math.PI / 2)).toBeGreaterThan(0.99);
    expect(NUDGE_REACTION.lines).toContain(telling.talk?.line);
    /* And then back where the crowd has them, walking. */
    const done = after(NUDGE_REACTION.seconds + 0.3);
    expect(done).toBe(crossing);
    /* Nobody else was touched. */
    for (const f of frames) expect(f[1]).toBe(bystander);
  });

  it('tells off one car once, not every frame it sits there', () => {
    const nudges = createNudges();
    const crossing = person('crosser', 2.3, 0);
    let reactions = 0;
    let was = false;
    for (let t = 0; t < NUDGE_REACTION.restSeconds; t += 1 / 30) {
      const people = [crossing];
      nudges.step(people, [CAR], 1 / 30);
      const now = people[0] !== crossing;
      if (now && !was) reactions += 1;
      was = now;
    }
    expect(reactions).toBe(1);
  });
});

describe('getting out of the way of the car the player drives', () => {
  /* Pointing +X, stopped short of whoever is in front of it. */
  const stood = (x: number, z: number): CrowdPerson =>
    person('stood', x + CAR.length / 2 + TRAFFIC.stopGapM, z);

  it('hops to the nearer side on the horn, says so, and clears the corridor', () => {
    for (const z of [-0.4, 0.4]) {
      const nudges = createNudges();
      const inFront = stood(0, z);
      const people = [inFront];
      nudges.step(people, [CAR], 1 / 30, { car: CAR, horn: false });
      expect(people[0]).toBe(inFront);
      people[0] = inFront;
      nudges.step(people, [CAR], 1 / 30, { car: CAR, horn: true });
      for (let t = 0; t < 1; t += 1 / 30) {
        people[0] = inFront;
        nudges.step(people, [CAR], 1 / 30, { car: CAR, horn: false });
      }
      const now = people[0];
      expect(Math.sign(now?.z ?? 0)).toBe(Math.sign(z));
      const c = TRAFFIC.yieldCorridor;
      expect(Math.abs(now?.z ?? 0)).toBeGreaterThan(CAR.width / 2 + c.marginM + c.characterRadiusM);
      expect(HOP_ASIDE.lines).toContain(now?.talk?.line);
    }
  });

  it('waits until the car has gone by, then goes back to the day', () => {
    const nudges = createNudges();
    const inFront = stood(0, 0.2);
    const people = [inFront];
    nudges.step(people, [], 1 / 30, { car: CAR, horn: true });
    const step = (seconds: number, car: CrowdVehicle): void => {
      for (let t = 0; t < seconds; t += 1 / 30) {
        people[0] = inFront;
        nudges.step(people, [], 1 / 30, { car, horn: false });
      }
    };
    step(HOP_ASIDE.seconds + 2, CAR);
    expect(people[0], 'the car is still level').not.toBe(inFront);
    step(NUDGE_REACTION.settleSeconds + 0.2, { ...CAR, x: 30 });
    expect(people[0]).toBe(inFront);
  });

  it('leaves everybody out of its way alone', () => {
    const nudges = createNudges();
    const kerb = person('kerb', 3, 4);
    const people = [kerb];
    nudges.step(people, [CAR], 1 / 30, { car: CAR, horn: true });
    expect(people[0]).toBe(kerb);
  });
});

describe('a car held up at a crossing that never empties', () => {
  /** Walkers a second and a half apart, both ways, for as long as it takes. */
  const crossingAt = (x: number, t: number): CrowdPerson[] => {
    const people: CrowdPerson[] = [];
    for (let k = Math.floor(t / 1.5) - 12; k <= t / 1.5; k += 1) {
      const way = k % 2 === 0 ? 1 : -1;
      const z = way * (-6 + 1.2 * (t - k * 1.5));
      if (Math.abs(z) <= 6) people.push(person(`w${String(k)}`, x + (k % 3) * 0.6, z));
    }
    return people;
  };

  it('gets its turn, and nobody is touched', () => {
    const kind = vehicleKind('hatchback');
    const nudges = createNudges();
    let state = parkedAt(-9, 0, Math.PI / 2);
    let wait = NOT_WAITING;
    let horn = false;
    let passed = 0;
    const dt = 1 / 30;
    for (let t = 20; t < 80 && passed === 0; t += dt) {
      const people = crossingAt(0, t);
      const car = {
        x: state.x,
        z: state.z,
        facing: state.facing,
        length: kind.length,
        width: kind.width,
      };
      nudges.step(people, [], dt, { car, horn });
      const go = stepDrive(state, { throttle: 1, steer: 0, brake: false }, kind, dt);
      const past = stepPastPeople(state, go, kind, people);
      const waited = stepYieldWait(wait, past.held, dt, DRIVER_LIFE.hornAgainSeconds);
      wait = waited.wait;
      horn = waited.horn;
      state = past.state;
      for (const p of people) {
        const inside =
          Math.abs(p.x - state.x) < kind.length / 2 && Math.abs(p.z - state.z) < kind.width / 2;
        expect(inside).toBe(false);
      }
      if (state.x > 6) passed = t - 20;
    }
    expect(passed).toBeGreaterThan(0);
    expect(passed).toBeLessThan(25);
  });
});
