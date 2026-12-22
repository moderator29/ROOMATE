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
  pilePoint,
  residentPlace,
  residentWalk,
  residentsOut,
  stepCrowd,
  weekOf,
  whereIs,
  type CrowdPerson,
} from '@roomate/sim';
import { streetHeight } from '@roomate/world';
import { MARKET_ROW_LAYOUT as LAYOUT } from '../marketRowLayout.ts';
import { marketRowFrontage } from '../marketRowSolid.ts';
import { districtRoads } from '../road/districtRoads.ts';
import { pedCrossings } from '../road/pedCrossings.ts';
import { streetGround } from './streetGround.ts';

/* The street as the game draws it, not as the generator first lays it: its benches are the road kit's. */
const FRONTAGE = marketRowFrontage();
const GROUND = streetGround(
  LAYOUT,
  MARKET_ROW_MARKET,
  pedCrossings(districtRoads(LAYOUT)),
  FRONTAGE,
);
const CAST = createResidentCast(GROUND);

describe('residents on Market Row', () => {
  it('finds the real thing every spot hangs off', () => {
    const missing = RESIDENT_SPOTS.filter((spot) => !CAST.stations.has(spot.id));
    expect(missing.map((spot) => spot.id)).toEqual([]);
    expect(CAST.walkers).toHaveLength(RESIDENTS.length);
  });

  it('follows a shop that moves, and never settles for the one next door', () => {
    /* The Market Hall as the street plan is about to have it: 2.87 m west, its stalls with it. */
    const moved = {
      ...GROUND,
      stations: GROUND.stations.map((station) =>
        /market-hall|^stall-/.test(station.id) ? { ...station, x: station.x - 2.87 } : station,
      ),
    };
    const after = createResidentCast(moved);
    for (const id of ['in-hall', 'hall-coffee', 'hall-produce'])
      expect((after.stations.get(id)?.x ?? 0) - (CAST.stations.get(id)?.x ?? 0), id).toBeCloseTo(
        -2.87,
      );
    /* And where the timetable thinks a spot is, for the walks' minutes, is where it is. */
    for (const spot of RESIDENT_SPOTS) {
      const at = CAST.stations.get(spot.id);
      if (at === undefined) continue;
      expect(Math.hypot(at.x - spot.near.x, at.z - spot.near.z), spot.id).toBeLessThan(4);
    }
  });

  it('gives everybody who sits a seat that is drawn', () => {
    for (const walker of CAST.walkers)
      for (const stop of weekOf(walker.def)) {
        if (stop.spot.indoors || !['sit', 'nap'].includes(stop.doing)) continue;
        expect(CAST.stations.get(stop.spot.id)?.seatY, stop.spot.id).toBeGreaterThan(0.3);
      }
  });

  it('has paving under everybody, a seat a seat’s height above it, and room for the pile', () => {
    const height = streetHeight(districtRoads(LAYOUT), LAYOUT);
    const faults: string[] = [];
    for (const spot of RESIDENT_SPOTS) {
      const at = CAST.stations.get(spot.id);
      if (spot.indoors || at === undefined) continue;
      const ground = height(at.x, at.z);
      /* A dropped kerb outside a door is low, and still pavement. */
      if (ground <= 0) faults.push(`${spot.id}: on the road`);
      if (at.seatY !== undefined && (at.seatY - ground < 0.25 || at.seatY - ground > 0.6))
        faults.push(`${spot.id}: a seat ${(at.seatY - ground).toFixed(2)} m up`);
    }
    for (const { def } of CAST.walkers)
      for (const stop of weekOf(def)) {
        if (stop.doing !== 'sweep') continue;
        const pile = pilePoint(residentPlace(CAST, def, stop));
        if (height(pile.x, pile.z) < 0.1) faults.push(`${stop.spot.id}: the pile is in the road`);
        for (const b of [...LAYOUT.obstacles.boxes, ...FRONTAGE.blocks])
          if (pile.x > b.minX && pile.x < b.maxX && pile.z > b.minZ && pile.z < b.maxZ)
            faults.push(`${stop.spot.id}: the pile is inside something`);
      }
    expect(faults).toEqual([]);
  });

  it('stands nobody in a stall, a parked car or a building', () => {
    const faults: string[] = [];
    for (const spot of RESIDENT_SPOTS) {
      if (spot.indoors) continue;
      const at = CAST.stations.get(spot.id);
      if (at === undefined) continue;
      const clear = outOfBlocks(GROUND.blocks, at.x, at.z);
      if (Math.hypot(clear.x - at.x, clear.z - at.z) > 0.01) faults.push(`${spot.id}: in a block`);
      /* Crates, boards, planters and lockers; somebody on a chair is at its table. */
      if (at.seatY === undefined)
        for (const b of FRONTAGE.blocks)
          if (
            at.x > b.minX - 0.2 &&
            at.x < b.maxX + 0.2 &&
            at.z > b.minZ - 0.2 &&
            at.z < b.maxZ + 0.2
          )
            faults.push(`${spot.id}: in the shop's things`);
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
            `${walker.def.id} ${before.spot.id} to ${stop.spot.id}: ${walk.length.toFixed(0)} m at ${pace.toFixed(2)}`,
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
        expect(drawn !== undefined, `${walker.def.id} at ${now.stop.spot.id}`).toBe(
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
    const viewer = { x: -7, z: 6 };
    for (let i = 0; i < 40; i += 1) {
      const stepped = stepCrowd(state, { clock, previousClock: clock, viewer, dtSeconds: 0.05 });
      state = stepped.state;
      const ids = stepped.snapshot.people.map((person) => person.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids).toEqual(expect.arrayContaining(['resident-caretaker', 'resident-server']));
    }
  });

  it('leaves a resident their corner: nobody else stands about in it', () => {
    const clock = createClock(1, 13);
    let state = createCrowd(MARKET_ROW.seed, GROUND, clock);
    const viewer = { x: -3.4, z: 4 };
    let last: readonly CrowdPerson[] = [];
    for (let i = 0; i < 200; i += 1) {
      const stepped = stepCrowd(state, { clock, previousClock: clock, viewer, dtSeconds: 0.05 });
      state = stepped.state;
      last = stepped.snapshot.people;
    }
    const loitering = last.filter(
      (person) =>
        person.resident === undefined &&
        !person.id.startsWith('keeper-') &&
        person.speed === 0 &&
        person.reason === null &&
        Math.hypot(person.x + 7, person.z) < 7,
    );
    expect(loitering.map((person) => person.id)).toEqual([]);
  });

  it('keeps the raccoon the player is off the street', () => {
    const clock = createClock(1, 13);
    const state = createCrowd(MARKET_ROW.seed, GROUND, clock, CROWD.population, {}, 'caretaker');
    expect(state.residents.walkers.map((walker) => walker.def.id)).not.toContain('caretaker');
    expect(state.residents.walkers).toHaveLength(RESIDENTS.length - 1);
  });
});
