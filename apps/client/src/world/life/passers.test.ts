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
import { createPassers } from './passers.ts';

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
): void {
  const passers = createPassers(MARKET_ROW.seed, ground);
  for (let t = 0; t < seconds; t += DT) {
    passers.step({ dt: DT, hour, viewer, vehicles: [], cast: [], weather, snow });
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
    expect(seen.ways.size).toBeGreaterThanOrEqual(3);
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
});
