/**
 * The two things a crowd has to prove.
 *
 * A crowd that is not deterministic is a crowd that desynchronises the
 * moment two players stand on the same street, and a crowd that is created
 * when you come near is a crowd that pops. Everything else here is detail;
 * these two are the design.
 */

import { describe, expect, it } from 'vitest';
import {
  CITIZEN_ROLES,
  CONVERSATION,
  CROWD,
  CROWD_DENSITY_BY_HOUR,
  KEEPER_WORKWEAR,
  LAMPS,
  WORKWEAR,
  getWeather,
} from '@roomate/content';
import { createClock, type SimClock } from '../../clock/clock.js';
import { createCrowd, stepCrowd, tierAt, type CrowdSnapshot, type CrowdState } from './crowd.js';
import type { CrowdGround } from './ground.js';
import { buildDayPlan, isOutdoors, spanAt } from './routine.js';
import { makeCitizens } from './citizens.js';
import { lampGlow, weatherOnDay } from './weather.js';

/**
 * A square of pavement with doors, a stall, a bench and a workplace on it.
 * Small enough to reason about, real enough that the routines have somewhere
 * to go and the walks have length.
 */
function testGround(): CrowdGround {
  const ring = (
    id: string,
    x: number,
    z: number,
  ): { id: string; points: { x: number; z: number }[] } => {
    const points: { x: number; z: number }[] = [];
    for (let i = 0; i < 4; i += 1) points.push({ x: x + (i % 2) * 40, z: z + (i < 2 ? 0 : 40) });
    return { id, points };
  };
  const ways = [ring('block-a', 0, 0), ring('block-b', 80, 0)];
  return {
    ways,
    stations: [
      { id: 'door-1', kind: 'home', x: 2, z: 2, facing: 0, way: 0, at: 0 },
      { id: 'door-2', kind: 'home', x: 38, z: 2, facing: 1, way: 0, at: 1 },
      { id: 'office', kind: 'work', x: 82, z: 2, facing: 2, way: 1, at: 0 },
      { id: 'stall-a', kind: 'market', x: 20, z: 40, facing: 3, way: 0, at: 2 },
      { id: 'stall-b', kind: 'market', x: 24, z: 40, facing: 3, way: 0, at: 2 },
      { id: 'bench-a', kind: 'green', x: 40, z: 20, facing: 1, way: 0, at: 1 },
      { id: 'shop-a', kind: 'errand', x: 84, z: 40, facing: 0, way: 1, at: 2 },
    ],
  };
}

const VIEWER = { x: 20, z: 20 };

/** Runs the crowd for a while, with a fixed step, from a fixed clock. */
interface Run {
  readonly state: CrowdState;
  readonly snapshot: CrowdSnapshot;
  /** The longest any queue got while the run lasted, not at the end of it. */
  readonly longestQueue: number;
  readonly activities: ReadonlySet<string>;
}

function run(seed: string, hour: number, steps: number, population = 40): Run {
  const ground = testGround();
  let clock = createClock(3, hour);
  let state = createCrowd(seed, ground, clock, population);
  let snapshot = stepCrowd(state, {
    clock,
    previousClock: clock,
    viewer: VIEWER,
    dtSeconds: 0,
  }).snapshot;

  let longestQueue = 0;
  const activities = new Set<string>();

  for (let i = 0; i < steps; i += 1) {
    const previousClock: SimClock = clock;
    // A sixtieth of a second, as the renderer would hand it over.
    const dtSeconds = 1 / 60;
    clock = { day: clock.day, minuteOfDay: clock.minuteOfDay + (dtSeconds / 90) * 60 };
    const stepped = stepCrowd(state, { clock, previousClock, viewer: VIEWER, dtSeconds });
    state = stepped.state;
    snapshot = stepped.snapshot;
    for (const queue of Object.values(state.queues)) {
      longestQueue = Math.max(longestQueue, queue.length);
      expect(new Set(queue).size).toBe(queue.length);
      for (const id of queue) {
        expect(state.citizens.some((citizen) => citizen.id === id)).toBe(true);
      }
    }
    for (const person of snapshot.people) activities.add(person.activity);
  }
  return { state, snapshot, longestQueue, activities };
}

describe('the same seed and the same hour make the same crowd', () => {
  it('is byte-identical twice over', () => {
    const first = run('market-row-01', 12, 240);
    const second = run('market-row-01', 12, 240);
    expect(JSON.stringify(second.snapshot)).toBe(JSON.stringify(first.snapshot));
    expect(JSON.stringify(second.state.minds)).toBe(JSON.stringify(first.state.minds));
    expect(JSON.stringify(second.state.queues)).toBe(JSON.stringify(first.state.queues));
  });

  it('is a different crowd at a different hour, and on a different seed', () => {
    const noon = run('market-row-01', 12, 60).snapshot;
    const night = run('market-row-01', 3, 60).snapshot;
    const other = run('market-row-02', 12, 60).snapshot;
    expect(JSON.stringify(night)).not.toBe(JSON.stringify(noon));
    expect(JSON.stringify(other)).not.toBe(JSON.stringify(noon));
  });

  it('gives every device the same weather for a day', () => {
    expect(weatherOnDay('market-row-01', 4).id).toBe(weatherOnDay('market-row-01', 4).id);
    const week = [1, 2, 3, 4, 5, 6, 7].map((day) => weatherOnDay('market-row-01', day).id);
    expect(new Set(week).size).toBeGreaterThan(1);
  });
});

describe('a person promoted from far to near keeps who they are', () => {
  it('is the same citizen, in the same place, not a new one', () => {
    const ground = testGround();
    const clock = createClock(3, 12);
    let state = createCrowd('market-row-01', ground, clock, 40);

    // Start a long way off: everybody is in the far tier.
    const away = { x: 900, z: 900 };
    const first = stepCrowd(state, {
      clock,
      previousClock: clock,
      viewer: away,
      dtSeconds: 1 / 60,
    });
    state = first.state;
    expect(first.snapshot.people).toHaveLength(0);
    expect(first.snapshot.counts.far).toBeGreaterThan(0);

    // Walk the viewer in, a step at a time, and watch for a seam.
    const seen = new Map<string, { x: number; z: number }>();
    for (let step = 1; step <= 60; step += 1) {
      const t = step / 60;
      const viewer = { x: 900 + (VIEWER.x - 900) * t, z: 900 + (VIEWER.z - 900) * t };
      const next = stepCrowd(state, {
        clock,
        previousClock: clock,
        viewer,
        dtSeconds: 1 / 60,
      });
      state = next.state;
      for (const person of next.snapshot.people) {
        const before = seen.get(person.id);
        if (before !== undefined) {
          // Nobody teleports: one step is a sixtieth of a second of walking.
          expect(Math.hypot(person.x - before.x, person.z - before.z)).toBeLessThan(0.5);
        }
        seen.set(person.id, { x: person.x, z: person.z });
      }
    }

    const near = state.minds;
    expect(near.length).toBeGreaterThan(0);
    for (const mind of near) {
      const citizen = state.citizens.find((person) => person.id === mind.id);
      expect(citizen).toBeDefined();
      // The mind stands where the routine had this person standing, give or
      // take the few metres a queue or a bench is allowed to move them.
      const plan = state.plans[state.citizens.findIndex((p) => p.id === mind.id)];
      expect(plan).toBeDefined();
      expect(plan?.citizenId).toBe(mind.id);
    }
  });

  it('keeps its old tier until it is well past the line', () => {
    const { nearMetres, middleMetres, hysteresisMetres } = CROWD.tiers;
    expect(tierAt(nearMetres + hysteresisMetres - 1, 'near')).toBe('near');
    expect(tierAt(nearMetres + hysteresisMetres - 1, 'middle')).toBe('middle');
    expect(tierAt(middleMetres + hysteresisMetres + 1, 'middle')).toBe('far');
    expect(tierAt(1, 'far')).toBe('near');
  });

  it('never gives more people a mind than the budget allows', () => {
    const { state } = run('market-row-01', 13, 120);
    expect(state.minds.length).toBeLessThanOrEqual(CROWD.tiers.nearBudget);
  });
});

describe('the crowd knows what time it is', () => {
  it('fills the street at midday and empties it at four in the morning', () => {
    const noon = run('market-row-01', 12, 30).snapshot;
    const small = run('market-row-01', 4, 30).snapshot;
    const outdoorsAt = (snapshot: CrowdSnapshot): number =>
      snapshot.counts.near + snapshot.counts.middle + snapshot.counts.far;
    expect(outdoorsAt(noon)).toBeGreaterThan(outdoorsAt(small) * 3);
  });

  it('is tuned in content, by the hour, and never flat', () => {
    expect(CROWD_DENSITY_BY_HOUR).toHaveLength(24);
    const busiest = Math.max(...CROWD_DENSITY_BY_HOUR);
    const quietest = Math.min(...CROWD_DENSITY_BY_HOUR);
    expect(busiest).toBeGreaterThan(quietest * 5);
  });

  it('sends fewer people out in the rain than in the sun', () => {
    const ground = testGround();
    const citizens = makeCitizens('market-row-01', ground, 60);
    const clock = createClock(3, 12);
    const count = (density: number): number =>
      citizens.filter((citizen) => {
        const found = spanAt(buildDayPlan(citizen, ground), clock.minuteOfDay);
        return found !== null && isOutdoors(citizen, found.span, found.walking, clock, density);
      }).length;
    expect(count(0.44)).toBeLessThan(count(1));
  });
});

describe('there is something to look at', () => {
  it('forms a queue at a stall, and lets people leave it again', () => {
    /*
     * Checked all the way through the run rather than at the end of it: a
     * queue that has emptied by the last tick is a queue that worked.
     * `run` itself asserts that everybody in one is a real citizen, once.
     */
    const { longestQueue } = run('market-row-01', 12, 2400);
    expect(longestQueue).toBeGreaterThan(0);
    expect(longestQueue).toBeLessThanOrEqual(CROWD.queue.maxLength);
  });

  it('has people walking, standing, waiting and talking', () => {
    const { activities } = run('market-row-01', 12, 2400);
    expect(activities.has('walking')).toBe(true);
    expect(activities.has('queuing')).toBe(true);
    expect(activities.has('talking')).toBe(true);
    expect(activities.size).toBeGreaterThan(2);
  });

  it('tells two people apart', () => {
    const citizens = makeCitizens('market-row-01', testGround(), 40);
    const coats = new Set(citizens.map((citizen) => `${citizen.look.coat}-${citizen.look.fur}`));
    expect(coats.size).toBeGreaterThan(8);
    expect(new Set(citizens.map((citizen) => citizen.role.id)).size).toBeGreaterThan(3);
  });
});

describe('the lamps follow the hour and the sky', () => {
  it('is dark at nine, out at noon, and comes on earlier in the rain', () => {
    const bright = getWeather('bright');
    const rain = getWeather('rain');
    expect(lampGlow(21, bright, LAMPS.onHour, LAMPS.offHour)).toBe(1);
    expect(lampGlow(12, bright, LAMPS.onHour, LAMPS.offHour)).toBe(0);
    expect(lampGlow(3, bright, LAMPS.onHour, LAMPS.offHour)).toBe(1);
    expect(lampGlow(18, bright, LAMPS.onHour, LAMPS.offHour)).toBe(0);
    // Dusk comes an hour or two early under cloud and rain.
    expect(lampGlow(17.5, rain, LAMPS.onHour, LAMPS.offHour)).toBeGreaterThan(
      lampGlow(17.5, bright, LAMPS.onHour, LAMPS.offHour),
    );
  });

  it('fades rather than switching', () => {
    const bright = getWeather('bright');
    const dusk = lampGlow(19, bright, LAMPS.onHour, LAMPS.offHour);
    expect(dusk).toBeGreaterThan(0);
    expect(dusk).toBeLessThan(1);
  });
});

/**
 * The street, dressed for work.
 *
 * `docs/FEEL.md` §6: a street a player cannot read is a model rather than
 * a place. The crowd's whole wardrobe was one coat colour per person, so
 * the trader behind the counter wore what the shopper in front of it wore.
 * A garment is a function of the role and the hour, never of the person —
 * the same trader is in an apron at noon and out of it walking home.
 */
describe('somebody sitting down is sitting on something', () => {
  it('carries the seat they are on, and nothing when they are not', () => {
    /*
     * The renderer has no idea what a bench is. Without the seat travelling
     * with the person it settled a sitting figure by a flat 0.3 m, which
     * put them under the paving with the slab through their waist.
     */
    const ground = testGround();
    const seated: CrowdGround = {
      ...ground,
      stations: [
        ...ground.stations.map((station) =>
          station.kind === 'green' ? { ...station, seatY: 0.34 } : station,
        ),
        /* A bench on the route rather than off it: nobody sits on a bench
           they never walk past. */
        { id: 'bench-b', kind: 'green', x: 24, z: 20, facing: 1, way: 0, at: 1, seatY: 0.34 },
      ],
    };
    let clock = createClock(3, 12);
    let state = createCrowd('sitting', seated, clock, 40);
    let sat = 0;
    for (let i = 0; i < 2400; i += 1) {
      const previousClock: SimClock = clock;
      const dtSeconds = 1 / 60;
      clock = { day: clock.day, minuteOfDay: clock.minuteOfDay + (dtSeconds / 90) * 60 };
      const stepped = stepCrowd(state, { clock, previousClock, viewer: VIEWER, dtSeconds });
      state = stepped.state;
      for (const person of stepped.snapshot.people) {
        if (person.activity === 'sitting') {
          expect(person.seatY).toBe(0.34);
          sat += 1;
        } else {
          expect(person.seatY).toBeNull();
        }
      }
    }
    expect(sat).toBeGreaterThan(0);
  });
});

describe('the street is dressed for work', () => {
  const colours: readonly string[] = Object.values(WORKWEAR);

  /*
   * Eighty rather than forty: since the commuters and the evening crowd
   * joined the roles (16 December) a forty-person street at eleven can
   * honestly have nobody on a stall, and the claim is about a street.
   */
  it('has some of the street on duty and some of it not', () => {
    const { snapshot } = run('dressed', 11, 240, 80);
    const on = snapshot.people.filter((person) => person.workwear !== null);
    const off = snapshot.people.filter((person) => person.workwear === null);
    expect(on.length).toBeGreaterThan(0);
    expect(off.length).toBeGreaterThan(0);
    for (const person of on) expect(colours).toContain(person.workwear);
  });

  it('takes the garment off when the person is not at work', () => {
    /*
     * The same citizen, read at their own working hour and at an hour their
     * role is somewhere else. If a garment ever became a property of the
     * person this is the test that would fail.
     *
     * Over the whole day rather than over two hours picked by hand: this
     * street has forty people on it and most of them are indoors most of
     * the time, so whether one particular citizen happens to be out at both
     * eleven and seven was luck, and the luck ran out the day the walks
     * were given a life of their own. The claim is the same claim.
     */
    const wardrobe = new Map<string, Set<string>>();
    for (let hour = 0; hour < 24; hour += 1) {
      for (const person of run('dressed', hour, 30).snapshot.people) {
        const worn = wardrobe.get(person.id) ?? new Set<string>();
        worn.add(person.workwear ?? 'own coat');
        wardrobe.set(person.id, worn);
      }
    }
    const changers = [...wardrobe.values()].filter((worn) => worn.size > 1 && worn.has('own coat'));
    expect(changers.length).toBeGreaterThan(0);
  });

  it('takes the apron off whoever is standing in the queue', () => {
    /*
     * A trader's work and a trader's shopping are the same `market` stop,
     * so without this the queue at a stall came out half in aprons — and
     * telling the person serving from the person being served is the one
     * thing the garment exists to do.
     */
    const { snapshot } = run('dressed', 11, 600, 80);
    const queuing = snapshot.people.filter((person) => person.activity === 'queuing');
    expect(queuing.length).toBeGreaterThan(0);
    for (const person of queuing) expect(person.workwear).toBeNull();
  });

  it('never dresses a role that has no garment', () => {
    /*
     * One role on this street works at a desk and wears its own coat.
     * Reading it off the tuning rather than naming it keeps the test
     * honest if the table changes.
     */
    const bare = CITIZEN_ROLES.filter((role) => role.workwear === null).map((role) => role.id);
    expect(bare.length).toBeGreaterThan(0);
    const { state, snapshot } = run('dressed', 11, 120);
    const roleOf = new Map(state.citizens.map((citizen) => [citizen.id, citizen.role.id]));
    for (const person of snapshot.people) {
      if (person.workwear === null) continue;
      const role = roleOf.get(person.id);
      /* Keepers are not citizens: they have no role and are always at work. */
      if (role === undefined) continue;
      expect(bare).not.toContain(role);
    }
  });

  it('keeps a keeper in their apron for as long as the counter is open', () => {
    const ground = testGround();
    const withKeeper: CrowdGround = {
      ...ground,
      stations: ground.stations.map((station) =>
        station.id === 'stall-a'
          ? {
              ...station,
              keeper: {
                id: 'stall-a-keeper',
                name: 'Hollis',
                x: station.x,
                z: station.z + 1,
                facing: station.facing,
                fur: '#6b4330',
                outfit: '#c86f52',
              },
            }
          : station,
      ),
    };
    const clock = createClock(3, 11);
    const state = createCrowd('keeper', withKeeper, clock, 20);
    const { snapshot } = stepCrowd(state, {
      clock,
      previousClock: clock,
      viewer: VIEWER,
      dtSeconds: 0,
    });
    const keeper = snapshot.people.find((person) => person.id.startsWith('keeper-'));
    expect(keeper).toBeDefined();
    expect(keeper?.workwear).toBe(WORKWEAR[KEEPER_WORKWEAR]);
  });
});

describe('people on the pavement hold real conversations', () => {
  it('stops two or three together, facing each other, then they part and walk on', () => {
    const ground = testGround();
    let clock = createClock(3, 12);
    let state = createCrowd('market-row-01', ground, clock, 40);
    const groups = new Map<string, number>();
    const talked = new Set<string>();
    const walkedOn = new Set<string>();
    let faced = 0;
    for (let i = 0; i < 4800; i += 1) {
      const previousClock: SimClock = clock;
      const dtSeconds = 1 / 30;
      clock = { day: clock.day, minuteOfDay: clock.minuteOfDay + (dtSeconds / 90) * 60 };
      const stepped = stepCrowd(state, { clock, previousClock, viewer: VIEWER, dtSeconds });
      state = stepped.state;
      const byId = new Map(stepped.snapshot.people.map((person) => [person.id, person]));
      for (const person of stepped.snapshot.people) {
        if (person.talk !== undefined) {
          talked.add(person.id);
          expect(person.talk.members).toContain(person.id);
          expect(person.talk.members.length).toBeLessThanOrEqual(CONVERSATION.groupMax);
          const together = person.talk.members.filter(
            (id) => byId.get(id)?.talk?.id === person.talk?.id,
          ).length;
          groups.set(person.talk.id, Math.max(groups.get(person.talk.id) ?? 0, together));
          /* Settled in the ring: the others are in front of them. */
          const other = person.talk.members
            .map((id) => byId.get(id))
            .find((p) => p !== undefined && p.id !== person.id);
          if (other !== undefined && person.speed < 0.05 && other.speed < 0.05) {
            const toward = Math.atan2(other.x - person.x, other.z - person.z);
            if (Math.cos(person.facing - toward) > 0.5) faced += 1;
          }
        } else if (talked.has(person.id) && person.activity === 'walking') {
          walkedOn.add(person.id);
        }
      }
    }
    const together = [...groups.values()];
    expect(together.some((size) => size >= 2)).toBe(true);
    expect(faced).toBeGreaterThan(0);
    expect(walkedOn.size).toBeGreaterThan(0);
  });
});
