import { describe, expect, it } from 'vitest';
import {
  GLASSHOUSE_PLACE,
  HOME_HOSTS,
  HOST_FEEL,
  MOVEMENT,
  NUMBER_4_GROUND,
  homeOf,
  hostOf,
  interiorAt,
  type HomeHostDef,
  type InteriorDef,
} from '@roomate/content';
import type { Point } from '../ai/navigate.js';
import { restFrameFor } from '../interact/rest.js';
import { isWalkable } from '../world/collision.js';
import { buildObstacles } from '../world/obstacles.js';
import { doorAnswer, guestsNow, stepHost, welcomeHost, type HostState } from './host.js';

const STEP = 1 / 30;
const at = (day: number, hour: number): { day: number; minuteOfDay: number } => ({
  day,
  minuteOfDay: hour * 60,
});

function home(host: HomeHostDef): InteriorDef {
  const room = interiorAt(host.home);
  if (room === null) throw new Error(`${host.home} is not built`);
  return room;
}

/** Where the guests who are on their feet stand. */
const standing = (host: HomeHostDef): readonly Point[] =>
  host.guests.flatMap(({ at: spot }) => ('objectId' in spot ? [] : [spot]));

/** Runs a visit, with the visitor wherever `where` puts him. */
function visit(
  host: HomeHostDef,
  seconds: number,
  where: (state: HostState, t: number) => Point,
  start = welcomeHost(host, 'Scrapper', 0),
): HostState[] {
  const states = [start];
  let state = start;
  for (let t = 0; t < seconds; t += STEP) {
    const visitor = where(state, t);
    state = stepHost(state, {
      host,
      room: home(host),
      visitor,
      name: 'Scrapper',
      visits: 0,
      dt: STEP,
    });
    states.push(state);
  }
  return states;
}

/** A visitor who comes in two metres behind him, then stands by the sofa. */
const following =
  (host: HomeHostDef) =>
  (state: HostState): Point => {
    if (state.phase !== 'welcome' && state.phase !== 'lead') return { x: 3.1, z: 4.0 };
    const back = Math.hypot(host.doorway.x - state.x, host.doorway.z - state.z);
    const k = Math.min(1, 2 / Math.max(back, 0.01));
    return {
      x: state.x + (host.doorway.x - state.x) * k,
      z: state.z + (host.doorway.z - state.z) * k,
    };
  };

describe('knocking at the Tech Bro’s', () => {
  const host = hostOf(GLASSHOUSE_PLACE);
  if (host === null) throw new Error('nobody lives at Glasshouse');

  it('is answered in the evening and before work, any day of the week', () => {
    for (let day = 1; day <= 7; day += 1) {
      expect(doorAnswer(host, at(day, 20)), `day ${String(day)} at 20:00`).toBe('in');
      expect(doorAnswer(host, at(day, 7.5)), `day ${String(day)} at 07:30`).toBe('in');
      expect(doorAnswer(host, at(day, 0.67)), `day ${String(day)} at 00:40`).toBe('in');
      expect(doorAnswer(host, at(day, 2.5)), `day ${String(day)} at 02:30`).toBe('in');
    }
  });

  it('is not answered while he is out, or asleep', () => {
    for (let day = 1; day <= 7; day += 1) {
      expect(doorAnswer(host, at(day, 13))).toBe('out');
      expect(doorAnswer(host, at(day, 4))).toBe('asleep');
    }
  });
});

describe.each(HOME_HOSTS)('$who letting a friend in', (host) => {
  it('stands to welcome him off his toes and clear of the furniture', () => {
    const { welcomeAt, doorway, seat } = host;
    const obstacles = buildObstacles(home(host));
    for (const spot of [welcomeAt, seat.from, ...standing(host)]) {
      expect(isWalkable(spot.x, spot.z, MOVEMENT.radius, obstacles)).toBe(true);
    }
    expect(Math.hypot(welcomeAt.x - doorway.x, welcomeAt.z - doorway.z)).toBeGreaterThan(1);
    const sofa = home(host).objects.find(({ id }) => id === seat.objectId);
    if (sofa === undefined) throw new Error('no seat for him');
    const frame = restFrameFor(sofa, 'sit', seat.index);
    if (frame === undefined) throw new Error('that seat is not there');
    const off = (from: Point): number => Math.hypot(frame.head.x - from.x, frame.head.z - from.z);
    const players = sofa.interactAt === undefined ? 1 : off(sofa.interactAt);
    expect(off(seat.from), 'no further off than a player sits down from').toBeLessThan(
      players + 0.05,
    );
  });

  /* A chair and the sofa left nine centimetres to get through, and the player stuck there (22 December). */
  it('has a way from the sofa back to the door with room to spare, so nobody is kept in', () => {
    const obstacles = buildObstacles(home(host));
    const wide = MOVEMENT.radius + 0.1;
    const step = 0.05;
    const key = (i: number, j: number): string => `${String(i)}:${String(j)}`;
    const cell = (at: Point): readonly [number, number] => [
      Math.round(at.x / step),
      Math.round(at.z / step),
    ];
    /* From where he stood up, or as near as somebody this wide can stand. */
    const from = cell(host.seat.from);
    const open = [from];
    const seen = new Set([key(...from)]);
    let out = false;
    for (let next = open.pop(); next !== undefined && !out; next = open.pop()) {
      const [i, j] = next;
      out = Math.hypot(i * step - host.doorway.x, j * step - host.doorway.z) < 0.3;
      for (const [di, dj] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        const at = key(i + di, j + dj);
        if (seen.has(at)) continue;
        seen.add(at);
        const near = Math.hypot((i + di - from[0]) * step, (j + dj - from[1]) * step) < 0.3;
        if (near || isWalkable((i + di) * step, (j + dj) * step, wide, obstacles))
          open.push([i + di, j + dj]);
      }
    }
    expect(out).toBe(true);
  });

  it('greets him by name, leads him in round the furniture, and sits down', () => {
    const states = visit(host, 40, following(host));
    expect(states[0]?.line).toContain('Scrapper');
    const obstacles = buildObstacles(home(host));
    for (const { x, z } of states) {
      for (const guest of standing(host)) {
        expect(Math.hypot(guest.x - x, guest.z - z)).toBeGreaterThan(HOST_FEEL.elbow);
      }
      expect(isWalkable(x, z, MOVEMENT.radius * 0.8, obstacles), `${x}, ${z}`).toBe(true);
    }
    const last = states[states.length - 1];
    expect(last).toMatchObject({ phase: 'settled', seated: true });
    const talked = new Set(states.filter(({ seated }) => seated).map(({ line }) => line));
    expect(talked.size, 'things he says once they are sat').toBeGreaterThan(2);
  });

  it('waits for a visitor who dawdles', () => {
    const far = { x: host.doorway.x, z: host.doorway.z };
    const states = visit(host, 30, () => far);
    const furthest = Math.max(...states.map(({ x, z }) => Math.hypot(x - far.x, z - far.z)));
    expect(furthest).toBeLessThan(HOST_FEEL.waitBeyond + 0.1);
  });

  it('never walks into him', () => {
    const states = visit(host, 30, () => host.seat.from);
    const nearest = Math.min(
      ...states.map(({ x, z }) => Math.hypot(x - host.seat.from.x, z - host.seat.from.z)),
    );
    expect(nearest).toBeGreaterThan(HOST_FEEL.elbow - 0.05);
  });

  /* The player stood in his way to the sofa, then went: he was left waiting by it, and nobody said goodbye. */
  it('sees him out too when he leaves before anybody has sat down', () => {
    const inHisWay = (_: HostState, t: number): Point => (t < 12 ? host.seat.from : host.doorway);
    const states = visit(host, 26, inHisWay);
    expect(states.some(({ seated }) => seated)).toBe(false);
    expect(states.find(({ phase }) => phase === 'goodbye')?.line).toContain('Scrapper');
  });

  it('does not say goodbye to somebody who has only just stepped in', () => {
    const states = visit(host, 20, () => host.doorway);
    expect(states.some(({ phase }) => phase === 'goodbye' || phase === 'see-out')).toBe(false);
  });

  it('gets up to say goodbye when he goes to the door', () => {
    const sat = visit(host, 40, following(host));
    const start = sat[sat.length - 1];
    if (start === undefined) throw new Error('no visit');
    const states = visit(host, 12, () => host.doorway, start);
    const bye = states.find(({ phase }) => phase === 'goodbye');
    expect(bye?.line).toContain('Scrapper');
    expect(bye?.seated).toBe(false);
  });
});

it('fills the table at Number 4 by ten, and never with somebody who is at work', () => {
  const host = hostOf(NUMBER_4_GROUND);
  if (host === null) throw new Error('nobody lives at Number 4');
  for (let day = 1; day <= 7; day += 1) {
    const who = (hour: number): string[] => guestsNow(host, at(day, hour)).map((one) => one.who);
    expect(who(22), `day ${String(day)}`).toEqual(['banker', 'caretaker', 'student', 'cook']);
    expect(who(20.5), 'the Cook cooks until half past nine').not.toContain('cook');
    expect(who(12)).toEqual([]);
  }
});

it('says where the street’s people live, once', () => {
  expect(homeOf('techbro')).toBe(GLASSHOUSE_PLACE);
  expect(homeOf('rider')).toBeNull();
});

it('gives every guest a seat of his own', () => {
  for (const host of HOME_HOSTS) {
    const taken = [host.seat, ...host.guests.flatMap(({ at: s }) => ('objectId' in s ? [s] : []))];
    const keys = taken.map(({ objectId, index }) => `${objectId}/${String(index)}`);
    expect(new Set(keys).size).toBe(keys.length);
    for (const { objectId, index } of taken) {
      const object = home(host).objects.find(({ id }) => id === objectId);
      expect(object && restFrameFor(object, 'sit', index), objectId).toBeDefined();
    }
  }
});

it('keeps every line to twelve words', () => {
  for (const { lines, guests } of HOME_HOSTS) {
    for (const line of [...Object.values(lines).flat(), ...guests.map((one) => one.line)]) {
      expect(line.split(/\s+/).length, line).toBeLessThanOrEqual(12);
    }
  }
});
