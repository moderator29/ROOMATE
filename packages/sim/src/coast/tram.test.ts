import { describe, expect, it } from 'vitest';
import { COAST_CROSSING, COAST_LAYOUT, RAIL_REAL_SECONDS_PER_SIM_MINUTE } from '@roomate/content';
import {
  COAST_TRAM_LENGTH,
  coastCrossingState,
  coastCrossingWindow,
  coastOffsetAt,
  coastSecondsAt,
  coastTramPose,
} from './tram.js';

const DAY = 1440;
const STEP = 0.25 / RAIL_REAL_SECONDS_PER_SIM_MINUTE;

function span(pose: ReturnType<typeof coastTramPose>): [number, number] {
  const tail = pose.frontX - pose.heading * COAST_TRAM_LENGTH;
  return [Math.min(pose.frontX, tail), Math.max(pose.frontX, tail)];
}

describe('the seafront tram', () => {
  it('moves forward only, and the offset inverts', () => {
    let last = -Infinity;
    for (let s = -80; s <= 60; s += 0.1) {
      const off = coastOffsetAt(s);
      expect(off).toBeGreaterThanOrEqual(last - 1e-9);
      last = off;
    }
    for (const off of [-300, -95, -40, -1, 5, 60, 200]) {
      expect(coastOffsetAt(coastSecondsAt(off))).toBeCloseTo(off, 6);
    }
  });

  it('stands at the halt with its doors open before the departure minute', () => {
    const minute = DAY + 300 + 9 - 4 / RAIL_REAL_SECONDS_PER_SIM_MINUTE;
    const pose = coastTramPose(0, minute);
    expect(pose.phase).toBe('board');
    expect(pose.doors).toBe(1);
    const [lo, hi] = span(pose);
    expect(lo).toBeGreaterThanOrEqual(COAST_LAYOUT.platform.fromX);
    expect(hi).toBeLessThanOrEqual(COAST_LAYOUT.platform.toX);
  });

  it('never has two trams on the single track in sight at once, over a whole day', () => {
    for (let m = DAY; m < 2 * DAY; m += STEP) {
      const a = coastTramPose(0, m);
      const b = coastTramPose(1, m);
      expect(a.phase === 'away' || b.phase === 'away').toBe(true);
    }
  });

  it('stops for both directions inside the platform', () => {
    for (const direction of [0, 1] as const) {
      const anchor = direction === 0 ? 309 : 369;
      const pose = coastTramPose(direction, DAY + anchor - 2);
      const [lo, hi] = span(pose);
      expect(pose.speed).toBe(0);
      expect(lo).toBeGreaterThanOrEqual(COAST_LAYOUT.platform.fromX);
      expect(hi).toBeLessThanOrEqual(COAST_LAYOUT.platform.toX);
    }
  });
});

describe('the level crossing', () => {
  const c = COAST_LAYOUT.crossing;
  const road: [number, number] = [c.centreX - c.roadWidth / 2, c.centreX + c.roadWidth / 2];

  it('has its arms fully down whenever any tram is on the road', () => {
    let occupied = 0;
    for (let m = DAY + 290; m < DAY + 700; m += STEP) {
      for (const direction of [0, 1] as const) {
        const pose = coastTramPose(direction, m);
        if (pose.phase === 'away') continue;
        const [lo, hi] = span(pose);
        if (hi >= road[0] && lo <= road[1]) {
          occupied += 1;
          expect(coastCrossingState(m).arms).toBe(1);
        }
      }
    }
    expect(occupied).toBeGreaterThan(10);
  });

  it('warns long enough before a tram arrives, and is up between trams', () => {
    for (const heading of [1, -1] as const) {
      const w = coastCrossingWindow(heading);
      expect(w.leave).toBeGreaterThan(w.enter);
      expect(COAST_CROSSING.armsDelaySeconds + COAST_CROSSING.armsLowerSeconds).toBeLessThan(
        COAST_CROSSING.warnSeconds,
      );
    }
    const quiet = coastCrossingState(DAY + 300 + 9 + 30);
    expect(quiet.warning).toBe(false);
    expect(quiet.arms).toBe(0);
  });
});
