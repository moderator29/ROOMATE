/**
 * The passers-by round the camera, on Market Row outside Number 14: a busy
 * pavement in the frame at the rush, both ways, in groups, stopping at
 * windows; quiet but alive at three in the morning; nobody arriving or
 * leaving in plain sight, and nobody inside a stall or a parked car.
 */

import { describe, expect, it } from 'vitest';
import { CITY_PASSERS, MARKET_ROW, MARKET_ROW_MARKET, SNOW_CREW, WEATHERS } from '@roomate/content';
import { outOfBlocks, type CrowdPerson } from '@roomate/sim';
import { crowdGroundFor, generateDistrict } from '@roomate/world';
import { createPassers, roundPlayer } from './passers.ts';

const layout = generateDistrict(MARKET_ROW);
const ground = crowdGroundFor(layout, MARKET_ROW_MARKET);
const viewer = { x: -18, z: 18 };
const DT = 1 / 30;

const BRIGHT = { density: 1, pace: 1 };

function walk(
  hour: number,
  seconds: number,
  look: (people: readonly CrowdPerson[], t: number) => void,
  weather: { readonly density: number; readonly pace: number } = BRIGHT,
  snow = false,
  wet = false,
): void {
  const passers = createPassers(MARKET_ROW.seed, ground);
  for (let t = 0; t < seconds; t += DT) {
    passers.step({ dt: DT, hour, viewer, vehicles: [], cast: [], weather, snow, wet });
    look(passers.people, t);
  }
}

const within = (people: readonly CrowdPerson[], metres: number): CrowdPerson[] =>
  people.filter((p) => Math.hypot(p.x - viewer.x, p.z - viewer.z) <= metres);

describe('passers-by at the evening rush', () => {
  const seen = { near: 0, frames: 0, groups: 0, windows: 0, ways: new Set<number>() };
  const appeared: number[] = [];
  const vanished: number[] = [];
  let inBlocks = 0;
  let before = new Map<string, CrowdPerson>();
  walk(18, 60, (people, t) => {
    seen.near += within(people, 30).length;
    seen.frames += 1;
    const now = new Map(people.map((p) => [p.id, { ...p }]));
    if (t > 0) {
      for (const [id, p] of now) {
        if (!before.has(id)) appeared.push(Math.hypot(p.x - viewer.x, p.z - viewer.z));
      }
      for (const [id, p] of before) {
        if (!now.has(id)) vanished.push(Math.hypot(p.x - viewer.x, p.z - viewer.z));
      }
    }
    before = now;
    for (const p of people) {
      if (p.talk !== undefined) seen.groups += 1;
      if (p.reason === 'window') seen.windows += 1;
      if (p.speed > 0) seen.ways.add(Math.round(((p.facing + Math.PI) / Math.PI) * 2) % 4);
      const out = outOfBlocks(ground.blocks, p.x, p.z);
      if (Math.hypot(out.x - p.x, out.z - p.z) > 0.05) inBlocks += 1;
    }
  });

  it('fills the frame: dozens within thirty metres of the camera', () => {
    expect(seen.near / seen.frames).toBeGreaterThan(25);
  });

  it('walks both ways, and stops at windows in talking groups', () => {
    expect(seen.ways.size).toBeGreaterThanOrEqual(2);
    expect(seen.windows).toBeGreaterThan(0);
    expect(seen.groups).toBeGreaterThan(0);
  });

  it('only ever arrives and leaves out at the edge, never in sight', () => {
    expect(Math.min(...appeared)).toBeGreaterThan(CITY_PASSERS.spawnM.min - 2);
    expect(Math.min(...vanished)).toBeGreaterThan(CITY_PASSERS.releaseM - 2);
  });

  it('never stands in a stall or a parked car', () => {
    expect(inBlocks).toBe(0);
  });
});

describe('passers-by at three in the morning', () => {
  it('are few, and never none', () => {
    let total = 0;
    let frames = 0;
    walk(3, 120, (people) => {
      total += people.length;
      frames += 1;
    });
    const mean = total / frames;
    expect(mean).toBeGreaterThan(0.5);
    expect(mean).toBeLessThan(CITY_PASSERS.groups * 0.5);
  });
});

describe('passers-by in the weather', () => {
  const meanAt = (weather: { readonly density: number; readonly pace: number }): number => {
    let total = 0;
    let frames = 0;
    walk(
      13,
      60,
      (people, t) => {
        if (t < 30) return;
        total += people.length;
        frames += 1;
      },
      weather,
    );
    return total / frames;
  };

  it('are out in numbers on a bright day and fewer in the rain', () => {
    const rain = WEATHERS.find((w) => w.id === 'rain');
    if (rain === undefined) throw new Error('no rain');
    expect(meanAt(BRIGHT)).toBeGreaterThan(meanAt(rain) * 1.3);
  });

  it('puts the grit crew out in the snow, in hi-vis, pushing a bin', () => {
    const gritters = new Set<string>();
    walk(
      13,
      20,
      (people) => {
        for (const p of people) {
          if (p.carry === 'grit') {
            expect(p.workwear).toBe(SNOW_CREW.workwear);
            gritters.add(p.id);
          }
        }
      },
      BRIGHT,
      true,
    );
    expect(gritters.size).toBeGreaterThan(0);
  });

  /** How far in from the pavement's middle line towards the shop fronts, metres; negative is the kerb side. */
  const inFromMiddle = (p: { readonly x: number; readonly z: number }): number => {
    let best = Infinity;
    let signed = 0;
    for (const way of ground.ways) {
      const pts = way.points;
      const cx = pts.reduce((sum, q) => sum + q.x, 0) / pts.length;
      const cz = pts.reduce((sum, q) => sum + q.z, 0) / pts.length;
      for (let i = 0; i < pts.length; i += 1) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        if (a === undefined || b === undefined) continue;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const len2 = dx * dx + dz * dz;
        const k =
          len2 > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / len2)) : 0;
        const qx = a.x + dx * k;
        const qz = a.z + dz * k;
        const d = Math.hypot(p.x - qx, p.z - qz);
        if (d < best) {
          best = d;
          signed = (p.x - qx) * (cx - qx) + (p.z - qz) * (cz - qz) > 0 ? d : -d;
        }
      }
    }
    return signed;
  };

  it('hurries in under the awnings in the rain, and stops at no windows', () => {
    const rain = WEATHERS.find((w) => w.id === 'rain');
    if (rain === undefined) throw new Error('no rain');
    const meanIn = (wet: boolean): { inward: number; windows: number } => {
      let total = 0;
      let count = 0;
      let windows = 0;
      walk(
        13,
        30,
        (people, t) => {
          if (t < 10) return;
          for (const p of people) {
            if (p.carry === 'grit') continue;
            total += inFromMiddle(p);
            count += 1;
            if (p.reason === 'window') windows += 1;
          }
        },
        wet ? rain : BRIGHT,
        false,
        wet,
      );
      return { inward: total / Math.max(1, count), windows };
    };
    const dry = meanIn(false);
    const wet = meanIn(true);
    expect(wet.windows).toBe(0);
    expect(wet.inward).toBeGreaterThan(dry.inward + CITY_PASSERS.rainInM * 0.5);
  }, 30_000);
});

describe('the player on the pavement', () => {
  it('is walked round, by somebody coming straight at him as well', () => {
    const player = { x: 0, z: 0 };
    let before: { readonly x: number; readonly z: number } | null = null;
    for (let x = -4; x <= 4; x += 0.05) {
      const at = roundPlayer(player, x, 0.1, 1, 0);
      expect(Math.hypot(at.x, at.z)).toBeGreaterThan(0.7);
      /* Eased: never a sideways jump. */
      if (before !== null) expect(Math.abs(at.z - before.z)).toBeLessThan(0.06);
      before = at;
    }
  });

  it('has people on his own street at ten at night', () => {
    let near = 0;
    let frames = 0;
    walk(22, 20, (people) => {
      near += people.filter(
        (p) => Math.abs(p.z - viewer.z) < 18 && Math.abs(p.x - viewer.x) < 45,
      ).length;
      frames += 1;
    });
    expect(near / frames).toBeGreaterThan(8);
  });

  it('has somebody walking on his own pavement the moment he arrives, even at three in the morning', () => {
    for (const hour of [3, 12, 22]) {
      let first = -1;
      walk(hour, 0.1, (people) => {
        if (first >= 0) return;
        first = people.filter((p) => {
          const along = Math.abs(p.x - viewer.x);
          return Math.abs(p.z - viewer.z) < 4 && along > 5 && along < 28 && p.speed > 0;
        }).length;
      });
      expect(first, `at ${String(hour)}`).toBeGreaterThan(1);
    }
  });

  /* From 20 to 100 seconds behind the card: a fast phone, a slow one, and the first load. */
  it.each([20, 35, 50, 65, 80, 100])(
    'has them coming home in front of him when the loading card lifts after %i seconds',
    (hidden) => {
      const passers = createPassers(MARKET_ROW.seed, ground);
      const step = (shown: boolean): void => {
        passers.step({
          dt: DT,
          shown,
          look: { x: -1, z: 0 },
          hour: 22,
          viewer,
          vehicles: [],
          cast: [],
          weather: BRIGHT,
          snow: true,
        });
      };
      for (let t = 0; t < hidden; t += DT) step(false);
      step(true);
      const ahead = passers.people.filter(
        (p) =>
          p.speed > 0 &&
          Math.abs(p.z - viewer.z) < 4 &&
          p.x < viewer.x - 2 &&
          p.x > viewer.x - 25 &&
          (p.carry === 'phone' || p.carry === 'shopping'),
      );
      expect(ahead.length).toBeGreaterThanOrEqual(2);
      expect(Math.min(...ahead.map((p) => viewer.x - p.x))).toBeLessThan(12);
      /* They walk on: nobody is put back a second time, from metres away. */
      const before = new Map(passers.people.map((p) => [p.id, { x: p.x, z: p.z }]));
      step(true);
      for (const p of passers.people) {
        const was = before.get(p.id);
        if (was !== undefined) expect(Math.hypot(p.x - was.x, p.z - was.z)).toBeLessThan(2);
      }
    },
  );
});
