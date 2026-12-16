/**
 * What a street full of people has to prove.
 *
 * The founder's note of 9 December, in his own words: *"I want the street to
 * be filled with raccoons dogs Townsend people etc that have moving and like
 * real human not static that stiff"*. Measured before any of this existed,
 * over the whole district at one in the afternoon: of 259 people walking,
 * **227 walked their whole route at one unchanging speed**, half of all
 * walking fell inside a fifth of a metre a second, and the closest pair of
 * people on the street were **zero metres apart** — they walked through each
 * other.
 *
 * So the tests here are about behaviour, never about a constant. Not one of
 * them reads a tuning number and asserts it back: every threshold is a claim
 * about people — nobody runs on a pavement, two bodies do not share a third
 * of a metre, somebody standing still is standing there for a reason, a
 * street where everybody has stopped is as wrong as one where nobody has.
 * Each was checked by mutating the constant under it and watching this file
 * go red.
 */

import { describe, expect, it, vi } from 'vitest';
import { CROWD_KINDS, type PauseReason } from '@roomate/content';
import { createClock, type SimClock } from '../../clock/clock.js';
import { createCrowd, stepCrowd, type CrowdPerson, type CrowdState } from './crowd.js';
import { makeCitizens, type Citizen } from './citizens.js';
import {
  buildDayPlan,
  isOutdoors,
  poseInSpan,
  routeVariationFor,
  type RoutineSpan,
} from './routine.js';
import { planWalk, walkAt } from './errands.js';
import { spaceOut } from './spacing.js';
import {
  arcPath,
  pathLength,
  poseAlong,
  routeBetween,
  type CrowdGround,
  type CrowdStation,
} from './ground.js';

/*
 * Several tests here step a whole crowd for 600 to 1,800 ticks. Alone that
 * is a second or two (well under one since the spacing grid), but the full
 * suite runs beside other lanes on four shared CPUs, where the default five
 * seconds measures the machine rather than the crowd. Deterministic either
 * way: the same seed, the same steps, the same answer.
 */
vi.setConfig({ testTimeout: 60_000 });

/**
 * A stretch of town: three blocks in a row, each with a pavement round it,
 * and somewhere on each of them worth walking to. Bigger than the one in
 * `crowd.test.ts` on purpose — the routes have to be long enough that a
 * person has room to change their mind on one.
 */
function townGround(): CrowdGround {
  const ways = [0, 1, 2].map((block) => {
    const left = block * 60;
    const points: { x: number; z: number }[] = [];
    const corners = [
      { x: left, z: 0 },
      { x: left + 44, z: 0 },
      { x: left + 44, z: 40 },
      { x: left, z: 40 },
    ];
    for (let c = 0; c < 4; c += 1) {
      const from = corners[c];
      const to = corners[(c + 1) % 4];
      if (from === undefined || to === undefined) continue;
      for (let step = 0; step < 6; step += 1) {
        points.push({
          x: from.x + ((to.x - from.x) * step) / 6,
          z: from.z + ((to.z - from.z) * step) / 6,
        });
      }
    }
    return { id: `block-${block}`, points };
  });

  const stations: CrowdStation[] = [];
  const put = (kind: CrowdStation['kind'], way: number, at: number, extra = {}): void => {
    const point = ways[way]?.points[at];
    if (point === undefined) return;
    stations.push({
      id: `${kind}-${way}-${at}`,
      kind,
      x: point.x,
      z: point.z,
      facing: (at / 6) % (Math.PI * 2),
      way,
      at,
      ...extra,
    });
  };
  for (const way of [0, 1, 2]) {
    put('home', way, 1);
    put('home', way, 13);
    put('errand', way, 7);
    put('green', way, 19, { seatY: 0.34 });
  }
  put('work', 0, 10);
  put('work', 2, 4);
  put('market', 1, 16);
  put('market', 1, 17);
  return { ways, stations };
}

const GROUND = townGround();
/** Standing by the stalls, so the near tier is where the crowd is. */
const VIEWER = { x: 60 + 44, z: 26 };

interface Walked {
  readonly people: readonly CrowdPerson[][];
  readonly state: CrowdState;
}

/** Steps the town for a while and keeps every frame it looked at. */
function walkTheTown(seed: string, hour: number, steps: number, every = 10): Walked {
  let clock = createClock(3, hour);
  let state = createCrowd(seed, GROUND, clock, 160);
  const people: CrowdPerson[][] = [];
  for (let i = 0; i < steps; i += 1) {
    const previousClock: SimClock = clock;
    const dtSeconds = 1 / 60;
    clock = { day: clock.day, minuteOfDay: clock.minuteOfDay + (dtSeconds / 90) * 60 };
    const stepped = stepCrowd(state, { clock, previousClock, viewer: VIEWER, dtSeconds });
    state = stepped.state;
    if (i % every === 0) people.push([...stepped.snapshot.people]);
  }
  return { people, state };
}

function everybody(walked: Walked): readonly CrowdPerson[] {
  return walked.people.flat();
}

function quantile(values: readonly number[], at: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(at * sorted.length))] ?? 0;
}

/** A plain long route for the pure tests: a straight line with corners in it. */
const ROUTE: readonly { x: number; z: number }[] = [
  { x: 0, z: 0 },
  { x: 30, z: 0 },
  { x: 30, z: 30 },
  { x: 70, z: 30 },
  { x: 70, z: 60 },
];
const ROUTE_LENGTH = 30 + 30 + 40 + 30;

const KIND = CROWD_KINDS[0];
if (KIND === undefined) throw new Error('no crowd kind');
const LOOK = KIND;

describe('the speed a person is drawn at is the ground they really cover', () => {
  /*
   * The one thing underneath all of this. The position along a route is a
   * function of the minute, and the renderer runs the walk cycle off the
   * speed handed to it, so a speed that is not the derivative of that
   * position is a pair of feet skating over the paving — which is most of
   * what "not like real human" looks like from a camera.
   */
  it('matches the position it reports, everywhere along a walk', () => {
    const plan = planWalk('citizen-007', 2, ROUTE, ROUTE_LENGTH, 70);
    const step = 0.02;
    let checked = 0;
    for (let minute = step; minute < plan.minutes - step; minute += 0.25) {
      const before = walkAt(plan, minute - step);
      const after = walkAt(plan, minute + step);
      const here = walkAt(plan, minute);
      /* Both sides inside the same leg, or the derivative is not defined. */
      if (before.reason !== here.reason || after.reason !== here.reason) continue;
      const measured = (Math.abs(after.metres - before.metres) / (2 * step)) * (60 / 90);
      expect(Math.abs(measured - here.speedMetresPerSecond)).toBeLessThan(0.02);
      checked += 1;
    }
    expect(checked).toBeGreaterThan(100);
  });

  it('never moves anybody backwards in time, or past the end of the route', () => {
    const plan = planWalk('citizen-011', 1, ROUTE, ROUTE_LENGTH, 90);
    let furthest = 0;
    for (let minute = 0; minute <= plan.minutes; minute += 0.1) {
      const at = walkAt(plan, minute);
      expect(at.metres).toBeGreaterThanOrEqual(-0.001);
      expect(at.metres).toBeLessThanOrEqual(ROUTE_LENGTH + 0.001);
      furthest = Math.max(furthest, at.metres);
    }
    /* They get there: the window is the window, and it is spent. */
    expect(furthest).toBeCloseTo(ROUTE_LENGTH, 2);
    expect(walkAt(plan, plan.minutes + 5).metres).toBeCloseTo(ROUTE_LENGTH, 2);
  });
});

describe('nobody on this street is running', () => {
  it('draws no walk faster than a brisk one, anywhere, at any hour', () => {
    /*
     * 2.4 metres a second is already a jog, and this street has nobody
     * jogging on it. The number is a claim about people, not a constant
     * read back: a third of the district's legs used to demand more than
     * 1.65 and the worst of them demanded **13.7**, because the walk was
     * squeezed into seven tenths of the gap however long the route was.
     */
    for (const hour of [8, 13, 18]) {
      for (const person of everybody(walkTheTown('pace', hour, 600))) {
        expect(person.speed).toBeLessThan(2.4);
      }
    }
  });

  it('leaves a leg nobody could walk in the time off the street', () => {
    const citizens = makeCitizens('pace', GROUND, 160);
    let impossible = 0;
    let out = 0;
    for (const citizen of citizens) {
      for (const span of buildDayPlan(citizen, GROUND).spans) {
        if (span.pace <= 2.4) continue;
        impossible += 1;
        /* Every minute of the walk, in the finest weather there is. */
        for (let minute = span.leaveMinute; minute < span.arriveMinute; minute += 1) {
          const clock: SimClock = { day: 3, minuteOfDay: minute };
          if (isOutdoors(citizen, span, true, clock, 1)) out += 1;
        }
      }
    }
    /* There are such legs on this ground, and none of them is ever walked. */
    expect(impossible).toBeGreaterThan(0);
    expect(out).toBe(0);
  });
});

describe('people walk at different paces, and change pace', () => {
  it('spreads the street across more than a fifth of a metre a second', () => {
    /*
     * Measured on the district before this: the middle half of all walking
     * sat between 1.14 and 1.33, a nineteen-centimetre band, which is what
     * a street of one speed looks like in numbers. A real pavement has
     * someone late on it and someone in no hurry.
     */
    const speeds = everybody(walkTheTown('spread', 13, 900))
      .filter((person) => person.activity === 'walking' && person.speed > 0.05)
      .map((person) => person.speed);
    expect(speeds.length).toBeGreaterThan(400);
    expect(quantile(speeds, 0.75) - quantile(speeds, 0.25)).toBeGreaterThan(0.3);
  });

  it('does not hold one speed from door to door', () => {
    /*
     * One person, one walk, read right through it. A walk that comes out at
     * one number however far along it you look is the straight division
     * this replaced.
     */
    const plan = planWalk('citizen-003', 0, ROUTE, ROUTE_LENGTH, 85);
    const moving: number[] = [];
    for (let minute = 0; minute < plan.minutes; minute += 0.5) {
      const at = walkAt(plan, minute);
      if (at.reason === null && at.speedMetresPerSecond > 0.05) {
        moving.push(at.speedMetresPerSecond);
      }
    }
    expect(moving.length).toBeGreaterThan(20);
    expect(Math.max(...moving) / Math.min(...moving)).toBeGreaterThan(1.2);
  });

  it('is not the same walk for two different people', () => {
    const one = planWalk('citizen-004', 0, ROUTE, ROUTE_LENGTH, 85);
    const two = planWalk('citizen-005', 0, ROUTE, ROUTE_LENGTH, 85);
    expect(JSON.stringify(one)).not.toBe(JSON.stringify(two));
  });

  it('is the same walk on every machine', () => {
    const once = planWalk('citizen-004', 0, ROUTE, ROUTE_LENGTH, 85);
    const twice = planWalk('citizen-004', 0, ROUTE, ROUTE_LENGTH, 85);
    expect(JSON.stringify(twice)).toBe(JSON.stringify(once));
  });
});

describe('somebody standing still is standing there for a reason', () => {
  it('never stops anybody on their way somewhere without one', () => {
    /*
     * `docs/FEEL.md`: stillness with a reason reads as alive and stillness
     * without one reads as broken. The pair of invariants: a stop carries
     * why, and a reason means they really are not moving.
     */
    const seen = new Set<PauseReason>();
    for (const person of everybody(walkTheTown('reasons', 13, 900))) {
      if (person.reason !== null) {
        expect(person.speed).toBeLessThan(0.0001);
        seen.add(person.reason);
      }
    }
    /* More than one kind of reason is actually in use on this street. */
    expect(seen.size).toBeGreaterThan(1);
  });

  it('has some of the pavement stopped and most of it walking', () => {
    /*
     * The share of people who are on their way somewhere and are standing
     * still. One in fifty is a street nobody ever pauses on; one in four is
     * a street nobody is getting anywhere on. Measured on the first attempt
     * at this file, with stops of a minute and a half: **one in sixty**.
     */
    const enRoute = everybody(walkTheTown('stopping', 13, 900)).filter(
      (person) => person.activity === 'walking' || person.reason !== null,
    );
    expect(enRoute.length).toBeGreaterThan(400);
    /*
     * Counted without the ones standing at the door they were walking to:
     * a stop on the pavement is the one a player sees, and it is the one
     * that was missing. Measured here: about one in nine mid-route, and one
     * in six once the arrivals waiting at a door are counted in.
     */
    const onThePavement =
      enRoute.filter((person) => person.reason !== null && person.reason !== 'waiting').length /
      enRoute.length;
    /*
     * One in thirteen since the commuters joined (16 December): somebody
     * with a train to catch does not stop to look in a window, and that
     * is the point of them. Still several times the one in sixty.
     */
    expect(onThePavement).toBeGreaterThan(0.06);
    expect(onThePavement).toBeLessThan(0.2);
    const anywhere = enRoute.filter((person) => person.reason !== null).length / enRoute.length;
    expect(anywhere).toBeLessThan(0.3);
  });

  it('sets some of them off with time in hand and some of them exactly on time', () => {
    /*
     * The other half of a pace spread, and the thing that pays for a stop.
     * A walk given exactly the minutes it takes at the walker's own pace
     * cannot afford a glance in a window, so with nobody leaving early the
     * stops above are planned and then cancelled, every one of them.
     * Read off each leg: the pace it demands against the pace that person
     * walks at.
     */
    const citizens = makeCitizens('slack', GROUND, 160);
    let dawdling = 0;
    let onTime = 0;
    let spans = 0;
    for (const citizen of citizens) {
      for (const span of buildDayPlan(citizen, GROUND).spans) {
        spans += 1;
        const demanded = span.pace / citizen.pace;
        if (demanded < 0.8) dawdling += 1;
        if (demanded > 0.95) onTime += 1;
      }
    }
    expect(spans).toBeGreaterThan(300);
    expect(dawdling / spans).toBeGreaterThan(0.15);
    expect(onTime / spans).toBeGreaterThan(0.15);
  });

  it('turns somebody who stopped to look at something off their walking line', () => {
    /*
     * A figure frozen mid-stride facing straight down the pavement is the
     * complaint itself. Read off the plan: the way they face at a window is
     * not the way they were walking.
     */
    const citizens = makeCitizens('turning', GROUND, 160);
    let turned = 0;
    let windows = 0;
    for (const citizen of citizens) {
      for (const span of buildDayPlan(citizen, GROUND).spans) {
        for (const leg of span.walk.legs) {
          if (leg.reason !== 'window') continue;
          windows += 1;
          const minutes = span.walk.legs
            .slice(0, span.walk.legs.indexOf(leg))
            .reduce((total, earlier) => total + earlier.minutes, 0);
          /*
           * Against the way the pavement runs at that exact metre, not
           * against the step before it: a stop is taken at a corner, and
           * the pavement has already turned by then.
           */
          const line = poseAlong(span.path, leg.fromMetres).facing;
          const stood = poseFacing(citizen, span, minutes + leg.minutes / 2);
          const away = Math.abs(Math.atan2(Math.sin(stood - line), Math.cos(stood - line)));
          if (away > 0.6) turned += 1;
        }
      }
    }
    expect(windows).toBeGreaterThan(5);
    expect(turned).toBe(windows);
  });
});

/** Which way a citizen faces this many minutes into one of their walks. */
function poseFacing(citizen: Citizen, span: RoutineSpan, intoMinutes: number): number {
  return poseInSpan(citizen, span, true, span.leaveMinute + Math.max(0, intoMinutes)).facing;
}

describe('people change their mind', () => {
  it('turns a few of them round, and not many', () => {
    const citizens = makeCitizens('minds', GROUND, 160);
    let spans = 0;
    let turners = 0;
    for (const citizen of citizens) {
      for (const span of buildDayPlan(citizen, GROUND).spans) {
        spans += 1;
        if (span.walk.legs.some((leg) => leg.toMetres < leg.fromMetres - 0.01)) turners += 1;
      }
    }
    expect(spans).toBeGreaterThan(300);
    /* Somebody does it. It is not a street of people pacing back and forth. */
    expect(turners).toBeGreaterThan(0);
    expect(turners / spans).toBeLessThan(0.1);
  });
});

describe('two people at a narrow point give way', () => {
  function walker(id: string, x: number, z: number, speed: number): CrowdPerson {
    return {
      id,
      index: Number(id.slice(-1)),
      tier: 'middle',
      x,
      z,
      facing: 0,
      speed,
      activity: 'walking',
      look: {
        kind: LOOK,
        fur: '#6b4330',
        hair: '#2f2119',
        coat: '#c86f52',
        height: 1,
        girth: 1,
      },
      workwear: null,
      seatY: null,
      reason: null,
    };
  }

  it('moves the one with less claim on the line, not both of them', () => {
    /*
     * Shared evenly — which is what this was — a narrow point came out as
     * two people both sidestepping, which is a shuffle rather than a pass.
     * The brisker walk holds its line and the slower one steps round it.
     */
    const brisk = walker('brisk-1', 0, 0, 1.5);
    const slow = walker('slow-2', 0.7, 0, 0.7);
    const [afterBrisk, afterSlow] = spaceOut([brisk, slow], undefined);
    const briskMoved = Math.hypot((afterBrisk?.x ?? 0) - 0, (afterBrisk?.z ?? 0) - 0);
    const slowMoved = Math.hypot((afterSlow?.x ?? 0) - 0.7, (afterSlow?.z ?? 0) - 0);
    expect(slowMoved).toBeGreaterThan(briskMoved * 4);
  });

  it('does not shove somebody who has stopped for a reason', () => {
    const stopped = { ...walker('stood-1', 0, 0, 0), reason: 'window' as PauseReason };
    /* Inside the passing gap (`CROWD.spacing.passingGapMetres`), so somebody has to step round. */
    const passing = walker('pass-2', 0.4, 0, 1.3);
    const [afterStopped, afterPassing] = spaceOut([stopped, passing], undefined);
    expect(Math.hypot((afterStopped?.x ?? 9) - 0, (afterStopped?.z ?? 9) - 0)).toBeLessThan(0.01);
    expect(Math.hypot((afterPassing?.x ?? 0) - 0.4, (afterPassing?.z ?? 0) - 0)).toBeGreaterThan(
      0.3,
    );
  });

  it('puts them in different places, however fast they met', () => {
    const closing = spaceOut([walker('a-1', 10, 10, 1.6), walker('b-2', 10, 10, 1.6)], undefined);
    const [a, b] = closing;
    expect(Math.hypot((a?.x ?? 0) - (b?.x ?? 0), (a?.z ?? 0) - (b?.z ?? 0))).toBeGreaterThan(0.5);
  });
});

describe('nobody walks through anybody', () => {
  it('never puts two people inside a third of a metre of each other', () => {
    /*
     * Two bodies do not share a third of a metre, however fast they were
     * walking when they met. Measured on the district before the hard
     * floor existed: the closest pair on the street were **zero metres
     * apart**, and a tenth of all close pairs were inside thirty
     * centimetres — the gap people like was opened at nine tenths of a
     * metre a second, which is a centimetre and a half a frame, and two
     * people walking towards each other close four times faster than that.
     */
    let closest = Number.POSITIVE_INFINITY;
    for (const frame of walkTheTown('passing', 13, 1200, 5).people) {
      for (let i = 0; i < frame.length; i += 1) {
        for (let j = i + 1; j < frame.length; j += 1) {
          const a = frame[i];
          const b = frame[j];
          if (a === undefined || b === undefined) continue;
          closest = Math.min(closest, Math.hypot(a.x - b.x, a.z - b.z));
        }
      }
    }
    expect(closest).toBeLessThan(10);
    expect(closest).toBeGreaterThan(0.3);
  });

  it('seats one person to a bench', () => {
    const seats = new Map<string, Set<string>>();
    const walked = walkTheTown('benches', 13, 1800, 20);
    let sat = 0;
    for (const frame of walked.people) {
      for (const person of frame) {
        if (person.activity !== 'sitting') continue;
        sat += 1;
      }
    }
    for (const mind of walked.state.minds) {
      if (mind.activity !== 'sitting' || mind.stationId === null) continue;
      const here = seats.get(mind.stationId) ?? new Set<string>();
      here.add(mind.id);
      seats.set(mind.stationId, here);
    }
    expect(sat).toBeGreaterThan(0);
    for (const sitters of seats.values()) expect(sitters.size).toBe(1);
  });
});

describe('every stop is a place somebody is actually standing', () => {
  it('leaves time at the far end of a walk to be there', () => {
    /*
     * A walk may take the time it needs, and what it may not do is eat the
     * whole gap: a stop nobody is ever standing at is not a stop, and a
     * street whose people only ever walk past the doors is the backdrop
     * this is meant to stop being.
     */
    const citizens = makeCitizens('stays', GROUND, 160);
    let stood = 0;
    let spans = 0;
    for (const citizen of citizens) {
      for (const span of buildDayPlan(citizen, GROUND).spans) {
        spans += 1;
        const stay = (span.untilMinute - span.arriveMinute + 1440) % 1440;
        if (stay > 1) stood += 1;
      }
    }
    expect(spans).toBeGreaterThan(300);
    expect(stood / spans).toBeGreaterThan(0.75);
  });
});

describe('people stop in the same places, so a pavement has knots on it', () => {
  it('turns two people stopped on the same stretch in to face each other', () => {
    /*
     * A stop is taken at one of the route's own corners rather than at a
     * free fraction of it, which is what makes two strangers stop in the
     * same place; `spacing.ts` then turns anybody standing still towards
     * whoever is standing with them. Together that is a pair on an
     * otherwise empty pavement rather than two people stopped fifteen
     * metres apart.
     */
    const citizens = makeCitizens('knots', GROUND, 160);
    const places = new Map<string, number>();
    for (const citizen of citizens) {
      for (const span of buildDayPlan(citizen, GROUND).spans) {
        for (const leg of span.walk.legs) {
          if (leg.reason === null || leg.reason === 'waiting') continue;
          const key = `${span.to.id}:${Math.round(leg.fromMetres)}`;
          places.set(key, (places.get(key) ?? 0) + 1);
        }
      }
    }
    const shared = [...places.values()].filter((count) => count > 1).length;
    expect(places.size).toBeGreaterThan(5);
    /* Most stopping places are used by more than one person. */
    expect(shared / places.size).toBeGreaterThan(0.3);
  });
});

describe('the same journey is not walked along the same line by everybody', () => {
  /*
   * Everybody leaving one pavement for another left it at the single
   * nearest point and walked the same arc, which is how two of the
   * district's twelve pavements came to carry fifty-nine per cent of all
   * the walking on it. Measured since: this does **not** fix that on its
   * own — the stations are where the crowd is, and spreading the crossings
   * moved the district's worst pavement by a percentage point. People
   * crossing where it suits them rather than all at one metre is true
   * either way, and that is what these assert.
   */
  const citizens = makeCitizens('routes', GROUND, 160);
  const spansOf = citizens.map((citizen) => ({
    citizen,
    spans: buildDayPlan(citizen, GROUND).spans,
  }));

  it('crosses the road in more than one place', () => {
    const crossings = new Map<string, Set<string>>();
    for (const { citizen, spans } of spansOf) {
      for (const span of spans) {
        /* The longest leg of the path is the one over the road. */
        let longest = '';
        let furthest = 0;
        for (let i = 1; i < span.path.length; i += 1) {
          const from = span.path[i - 1];
          const to = span.path[i];
          if (from === undefined || to === undefined) continue;
          const leg = Math.hypot(from.x - to.x, from.z - to.z);
          if (leg > furthest) {
            furthest = leg;
            longest = `${from.x.toFixed(1)},${from.z.toFixed(1)}`;
          }
        }
        const key = citizen.stops[span.kind].id;
        const places = crossings.get(key) ?? new Set<string>();
        places.add(longest);
        crossings.set(key, places);
      }
    }
    const most = Math.max(...[...crossings.values()].map((places) => places.size));
    expect(crossings.size).toBeGreaterThan(3);
    expect(most).toBeGreaterThan(8);
  });

  it('sends a few people round the far side of a block, and not most of them', () => {
    /*
     * Against the route the same person would have walked crossing in the
     * same place but keeping to the near side, so what is counted is the
     * detour itself and not the crossing.
     */
    let longer = 0;
    let spans = 0;
    for (const { citizen, spans: theirs } of spansOf) {
      theirs.forEach((span, index) => {
        spans += 1;
        const from = theirs[(index - 1 + theirs.length) % theirs.length]?.to;
        if (from === undefined) return;
        const near = { ...routeVariationFor(citizen.id, index), longWay: false };
        if (span.length > pathLength(routeBetween(GROUND, from, span.to, near)) + 5) longer += 1;
      });
    }
    expect(spans).toBeGreaterThan(300);
    expect(longer).toBeGreaterThan(0);
    /*
     * One leg in seventeen on this ground, and fewer than one in eight is
     * the claim: going round the far side is something a few people do, not
     * a thing the street does. Asking for it on every leg gets one in six
     * past the metre budget, which is what this bound catches.
     */
    expect(longer / spans).toBeLessThan(0.12);
  });

  it('will not walk somebody round a block to save nothing', () => {
    /*
     * The long way round is bounded in metres, not in corners: the far side
     * of a small block is a different way home and the far side of a big
     * one is somebody who has lost their mind.
     */
    const ring = GROUND.ways[0];
    if (ring === undefined) throw new Error('no ring');
    const short = arcPath(ring, 2, 5);
    const asked = arcPath(ring, 2, 5, 200);
    const refused = arcPath(ring, 2, 5, 1);
    expect(pathLength(asked)).toBeGreaterThan(pathLength(short) + 10);
    expect(refused).toEqual(short);
  });

  it('gets some people there early enough to wait at the door', () => {
    let waiting = 0;
    let spans = 0;
    for (const { spans: theirs } of spansOf) {
      for (const span of theirs) {
        spans += 1;
        /*
         * The hold at the very end of the route, which is the only thing an
         * early arrival can be: a stop on the way is never taken in the
         * last tenth of a walk, because a stop there is an arrival.
         */
        const early = span.walk.legs.some(
          (leg) => leg.reason === 'waiting' && leg.fromMetres > span.length - 0.001,
        );
        if (early) waiting += 1;
      }
    }
    expect(waiting / spans).toBeGreaterThan(0.1);
    expect(waiting / spans).toBeLessThan(0.5);
  });
});
