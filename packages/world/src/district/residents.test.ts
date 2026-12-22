/**
 * The residents on the real street: every spot is there, every walk can be
 * walked, and the crowd draws each of them once, where the timetable says.
 */

import { describe, expect, it } from 'vitest';
import {
  CLOCK,
  CROWD,
  CROWD_MOTION,
  MARKET_ROW,
  MARKET_ROW_MARKET,
  RESIDENTS,
  RESIDENT_SPOTS,
} from '@roomate/content';
import {
  RESIDENT_PREFIX,
  createClock,
  createCrowd,
  createResidentCast,
  outOfBlocks,
  residentPlace,
  residentWalk,
  residentsOut,
  stepCrowd,
  weekOf,
  whereIs,
  type CrowdPerson,
} from '@roomate/sim';
import { crowdGroundFor } from './crowdGround.js';
import { generateDistrict } from './generate.js';

const LAYOUT = generateDistrict(MARKET_ROW);
const GROUND = crowdGroundFor(LAYOUT, MARKET_ROW_MARKET);
const CAST = createResidentCast(GROUND);

describe('residents on Market Row', () => {
  it('finds the real thing every spot hangs off', () => {
    const missing = RESIDENT_SPOTS.filter((spot) => !CAST.stations.has(spot.id));
    expect(missing.map((spot) => spot.id)).toEqual([]);
    expect(CAST.walkers).toHaveLength(RESIDENTS.length);
  });

  it('stands nobody in a stall, a parked car or a building', () => {
    const faults: string[] = [];
    for (const spot of RESIDENT_SPOTS) {
      if (spot.indoors) continue;
      const at = CAST.stations.get(spot.id);
      if (at === undefined) continue;
      const clear = outOfBlocks(GROUND.blocks, at.x, at.z);
      if (Math.hypot(clear.x - at.x, clear.z - at.z) > 0.01) faults.push(`${spot.id}: in a block`);
      for (const b of LAYOUT.buildings) {
        const turned = b.facing % 2 === 1;
        const halfX = (turned ? b.depth : b.width) / 2;
        const halfZ = (turned ? b.width : b.depth) / 2;
        if (Math.abs(at.x - b.x) < halfX && Math.abs(at.z - b.z) < halfZ)
          faults.push(`${spot.id}: inside ${b.id}`);
      }
    }
    expect(faults).toEqual([]);
  });

  it('walks every leg of every week at a pace somebody walks', () => {
    const faults: string[] = [];
    for (const walker of CAST.walkers) {
      const week = weekOf(walker.def);
      week.forEach((stop, i) => {
        const before = week[(i - 1 + week.length) % week.length];
        if (before === undefined || before.spot.id === stop.spot.id) return;
        if (before.spot.away === true && stop.spot.away === true) return;
        const walk = residentWalk(CAST, walker, before, stop);
        const pace = (walk.length / walk.minutes) * (60 / CLOCK.secondsPerSimHour);
        if (pace > CROWD_MOTION.maxPaceMetresPerSecond || walk.path.length < 2)
          faults.push(
            `${walker.def.name} ${before.spot.id} to ${stop.spot.id}: ${walk.length.toFixed(0)} m at ${pace.toFixed(2)}`,
          );
      });
    }
    expect([...new Set(faults)]).toEqual([]);
  });

  it('draws somebody where the timetable has them, every hour of the week', () => {
    for (let hour = 0; hour < 24 * 7; hour += 1) {
      const clock = createClock(1 + Math.floor(hour / 24), hour % 24);
      const out = new Map(residentsOut(CAST, clock).map((person) => [person.id, person]));
      for (const walker of CAST.walkers) {
        const now = whereIs(walker.def, clock);
        const drawn = out.get(`${RESIDENT_PREFIX}${walker.def.id}`);
        if (now.kind === 'on-the-way') continue;
        expect(drawn !== undefined, `${walker.def.name} at ${now.stop.spot.id}`).toBe(
          !now.stop.spot.indoors,
        );
        if (drawn === undefined) continue;
        const place = residentPlace(CAST, walker.def, now.stop);
        expect(Math.hypot(drawn.x - place.x, drawn.z - place.z)).toBeLessThan(0.01);
      }
    }
  });

  it('never jumps anybody: each step is one somebody could walk', () => {
    let previous = new Map<string, CrowdPerson>();
    const step = 1;
    const most = (CROWD_MOTION.maxPaceMetresPerSecond * 1.5 * CLOCK.secondsPerSimHour * step) / 60;
    for (let minute = 0; minute < 1440 * 2; minute += step) {
      const clock = { day: 1 + Math.floor(minute / 1440), minuteOfDay: minute % 1440 };
      const now = new Map(residentsOut(CAST, clock).map((person) => [person.id, person]));
      for (const [id, person] of now) {
        const was = previous.get(id);
        if (was === undefined) continue;
        expect(
          Math.hypot(person.x - was.x, person.z - was.z),
          `${id} at minute ${String(minute)}`,
        ).toBeLessThanOrEqual(most);
      }
      previous = now;
    }
  });

  it('takes places in the crowd rather than adding to it, and draws each once', () => {
    const clock = createClock(1, 13);
    let state = createCrowd(MARKET_ROW.seed, GROUND, clock);
    expect(state.citizens.length + state.residents.walkers.length).toBe(CROWD.population);
    const viewer = { x: -26, z: 19 };
    for (let i = 0; i < 40; i += 1) {
      const stepped = stepCrowd(state, { clock, previousClock: clock, viewer, dtSeconds: 0.05 });
      state = stepped.state;
      const ids = stepped.snapshot.people.map((person) => person.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids).toEqual(expect.arrayContaining(['resident-basil', 'resident-hetty']));
    }
  });
});
