import { describe, expect, it } from 'vitest';
import {
  CHARACTERS,
  CLOCK,
  CORNER_SHOP,
  CROWD_MODEL_IDS,
  FLATMATES,
  GROCER,
  HOME_BUILDING,
  RESIDENTS,
  RESIDENT_CHATS,
  RESIDENT_DARK,
  RESIDENT_MUTTER,
  RESIDENT_SPOTS,
  RESIDENT_TRAVEL,
  SEED_PLACES,
  getCharacter,
  residentName,
} from '@roomate/content';
import { createClock } from '../clock/clock.js';
import {
  placeOpenAt,
  residentsAt,
  weekMinute,
  weekOf,
  whereAtWeekMinute,
  whereIs,
} from './timetable.js';

const WEEK = CLOCK.minutesPerDay * 7;
const STEP = 5;
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const said = (minute: number): string =>
  `${String(DAYS[Math.floor(minute / 1440)])} ${String(Math.floor((minute % 1440) / 60))}:${String(minute % 60).padStart(2, '0')}`;

function everyStep(visit: (minute: number) => void): void {
  for (let minute = 0; minute < WEEK; minute += STEP) visit(minute);
}

describe('the residents, every five minutes of the week', () => {
  it('gives each of them seven whole days', () => {
    for (const resident of RESIDENTS) {
      const days = resident.week.flatMap((day) => [...day.days]).sort();
      expect(days, residentName(resident)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    }
  });

  it('has them only at places that exist and are open', () => {
    const open = new Set(SEED_PLACES.filter((p) => p.status === 'open').map((p) => p.id));
    for (const spot of RESIDENT_SPOTS) expect(open.has(spot.place), spot.id).toBe(true);
    const faults = new Set<string>();
    everyStep((minute) => {
      for (const resident of RESIDENTS) {
        const now = whereAtWeekMinute(resident, minute);
        if (
          now.kind === 'at' &&
          now.stop.doing !== 'home' &&
          !placeOpenAt(now.stop.spot.place, minute)
        )
          faults.add(
            `${residentName(resident)} at ${now.stop.spot.id}, shut, ${said(minute - (minute % 60))}`,
          );
      }
    });
    expect([...faults]).toEqual([]);
  });

  it('leaves time for every walk, and a stay at the end of it', () => {
    for (const resident of RESIDENTS) {
      const week = weekOf(resident);
      week.forEach((stop, i) => {
        const before = week[(i - 1 + week.length) % week.length];
        if (before === undefined) return;
        const gap = (((stop.from - before.from) % WEEK) + WEEK) % WEEK;
        expect(
          gap - stop.leg,
          `${residentName(resident)}, ${before.spot.id} to ${stop.spot.id} at ${said(stop.from)}: ${String(gap)} for ${String(stop.leg)}`,
        ).toBeGreaterThanOrEqual(RESIDENT_TRAVEL.leastStayMinutes);
      });
    }
  });

  it('never fills a spot past what it holds', () => {
    const faults = new Set<string>();
    everyStep((minute) => {
      const at = new Map<string, string[]>();
      for (const resident of RESIDENTS) {
        const now = whereAtWeekMinute(resident, minute);
        if (now.kind !== 'at') continue;
        at.set(now.stop.spot.id, [...(at.get(now.stop.spot.id) ?? []), residentName(resident)]);
      }
      for (const spot of RESIDENT_SPOTS) {
        const names = at.get(spot.id) ?? [];
        if (names.length > spot.holds)
          faults.add(`${spot.id}: ${names.join(', ')}, ${said(minute)}`);
      }
    });
    expect([...faults].slice(0, 12)).toEqual([]);
  });

  it('has nobody idling in the dark: after nightfall they are indoors or by a light', () => {
    const faults = new Set<string>();
    everyStep((minute) => {
      const hour = (minute % 1440) / 60;
      if (hour >= RESIDENT_DARK.to && hour < RESIDENT_DARK.from) return;
      for (const resident of RESIDENTS) {
        const now = whereAtWeekMinute(resident, minute);
        if (now.kind === 'at' && !now.stop.spot.indoors && now.stop.spot.lit !== true)
          faults.add(`${residentName(resident)} at ${now.stop.spot.id}, ${said(minute)}`);
      }
    });
    expect([...faults].slice(0, 12)).toEqual([]);
  });

  it('never has anybody talking to somebody who is not there for long', () => {
    for (const resident of RESIDENTS) {
      for (const stop of weekOf(resident)) {
        expect(stop.with !== null, `${residentName(resident)} at ${stop.spot.id}`).toBe(
          stop.doing === 'chat',
        );
        if (stop.with === null) continue;
        const other = RESIDENTS.find((one) => one.id === stop.with);
        expect(other).toBeDefined();
        if (other === undefined) continue;
        const theirs = whereAtWeekMinute(other, stop.from + 1);
        expect(theirs.kind === 'at' && theirs.stop.with, `${residentName(resident)}`).toBe(
          resident.id,
        );
        /* At one spot, or across one table. */
        const near = theirs.kind === 'at' ? theirs.stop.spot.near : { x: 1e9, z: 0 };
        expect(Math.hypot(near.x - stop.spot.near.x, near.z - stop.spot.near.z)).toBeLessThan(1.5);
        expect(RESIDENT_CHATS[[resident.id, other.id].sort().join('+')]).toBeDefined();
      }
    }
  });

  it('answers the same from a clock as from the week, on any week', () => {
    const [first] = RESIDENTS;
    if (first === undefined) throw new Error('no residents');
    for (const day of [1, 8, 71]) {
      const clock = createClock(day, 13);
      expect(whereIs(first, clock)).toEqual(whereAtWeekMinute(first, weekMinute(clock)));
      expect(whereIs(first, clock)).toEqual(whereIs(first, createClock(1, 13)));
    }
  });
});

describe('who they are', () => {
  it('calls each by the approved name in characters.ts, and nothing else', () => {
    for (const resident of RESIDENTS) {
      expect(residentName(resident)).toBe(getCharacter(resident.id).name);
      expect(Object.keys(resident), resident.id).not.toContain('name');
    }
    const names = new Set(CHARACTERS.map((character) => character.name));
    const places = [...new Set(RESIDENT_SPOTS.map((spot) => spot.place))];
    for (let hour = 0; hour < 24 * 7; hour += 1) {
      const clock = createClock(1 + Math.floor(hour / 24), hour % 24);
      for (const person of places.flatMap((place) => residentsAt(place, clock)))
        if (RESIDENTS.some((one) => one.id === person.id)) expect(names).toContain(person.name);
    }
  });

  it('has nobody from 3B among them, and nobody twice', () => {
    const flat = new Set<string>(FLATMATES.map((mate) => mate.id));
    expect(flat.size).toBeGreaterThanOrEqual(3);
    const ids = RESIDENTS.map((resident) => resident.id);
    expect(ids.filter((id) => flat.has(id))).toEqual([]);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(CROWD_MODEL_IDS).toContain(id);
  });

  it('never puts the raccoon the player is anywhere on the map', () => {
    const friday = createClock(1, 13);
    expect(residentsAt(GROCER, friday, 'caretaker').map((one) => one.id)).not.toContain(
      'caretaker',
    );
  });

  it('keeps every line to twelve words', () => {
    const lines = [
      ...RESIDENTS.flatMap(({ known, lines: says }) => [
        known,
        ...says.hello,
        ...says.known,
        ...says.object,
        ...says.wary,
      ]),
      ...Object.values(RESIDENT_CHATS).flat(),
      ...Object.values(RESIDENT_MUTTER).flat(),
    ];
    for (const said of lines) {
      const line = typeof said === 'string' ? said : said.say;
      expect(line.split(/\s+/).length, line).toBeLessThanOrEqual(12);
    }
  });
});

describe('who is at a place', () => {
  it('names the people outside the grocer at one on a Friday, and the keeper of an open shop', () => {
    const friday = createClock(1, 13);
    const names = residentsAt(GROCER, friday).map((person) => person.name);
    expect(names).toEqual(
      expect.arrayContaining(['The Caretaker', 'The Banker', 'The Server', 'The Shopkeeper']),
    );
    expect(residentsAt(CORNER_SHOP, friday).map((person) => person.name)).toContain('Mirek');
  });

  it('never says who is at home', () => {
    const night = createClock(3, 3);
    expect(residentsAt(HOME_BUILDING, night)).toEqual([]);
  });

  it('has nobody at two places at once', () => {
    const places = [...new Set(RESIDENT_SPOTS.map((spot) => spot.place))];
    for (let hour = 0; hour < 24 * 7; hour += 1) {
      const clock = createClock(1 + Math.floor(hour / 24), hour % 24);
      const ids = places.flatMap((place) => residentsAt(place, clock).map((person) => person.id));
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
});
