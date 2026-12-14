import { describe, expect, it } from 'vitest';
import {
  BLUE_HOUR,
  LIGHT_SLOTS,
  LIGHT_TIER_REAL,
  LOT_LIGHT_SETS,
  PLANTER_FILLS,
  PLANTING_BAND,
  RECS_SURFACES,
  REVIEW_LIGHTS,
} from '@roomate/content';
import { blueHourAt, blueHourMinutes, nearestLights } from './blueHour.js';

describe('the blue hour', () => {
  it('lasts about twenty sim minutes between sunset and full night', () => {
    expect(blueHourMinutes(BLUE_HOUR)).toBeGreaterThanOrEqual(18);
    expect(blueHourMinutes(BLUE_HOUR)).toBeLessThanOrEqual(25);
    expect(blueHourAt(BLUE_HOUR.sunsetHour, BLUE_HOUR).progress).toBe(0);
    expect(
      blueHourAt(BLUE_HOUR.sunsetHour + BLUE_HOUR.minutes / 60, BLUE_HOUR).progress,
    ).toBeCloseTo(1, 6);
  });

  it('is nowhere by day and gone by full night', () => {
    expect(blueHourAt(11, BLUE_HOUR)).toMatchObject({ blue: 0, lamps: 0, night: 0 });
    const late = blueHourAt(23, BLUE_HOUR);
    expect(late.blue).toBe(0);
    expect(late.night).toBe(1);
    expect(late.lamps).toBe(1);
  });

  it('holds: the sky stays blue for most of the hour, with every lamp on', () => {
    let held = 0;
    for (let minute = 0; minute <= BLUE_HOUR.minutes; minute += 1) {
      const state = blueHourAt(BLUE_HOUR.sunsetHour + minute / 60, BLUE_HOUR);
      expect(state.lamps).toBe(1);
      if (state.blue > 0.8) held += 1;
    }
    expect(held).toBeGreaterThanOrEqual(BLUE_HOUR.minutes * 0.6);
  });

  it('never jumps: a minute never moves the sky by more than a fifth', () => {
    let last = blueHourAt(18, BLUE_HOUR);
    for (let minute = 1; minute <= 180; minute += 1) {
      const next = blueHourAt(18 + minute / 60, BLUE_HOUR);
      expect(Math.abs(next.blue - last.blue)).toBeLessThan(0.2);
      expect(Math.abs(next.night - last.night)).toBeLessThan(0.2);
      expect(Math.abs(next.lamps - last.lamps)).toBeLessThan(0.2);
      last = next;
    }
  });

  it('is the hour the review harness shoots its dusk frames in', () => {
    const dusk = REVIEW_LIGHTS.find((light) => light.id === 'dusk');
    if (dusk === undefined) throw new Error('no dusk light');
    expect(blueHourAt(dusk.hours, BLUE_HOUR).blue).toBeGreaterThan(0.8);
  });

  it('leaves the lamps on through the night and off again by morning', () => {
    expect(blueHourAt(2, BLUE_HOUR).lamps).toBe(1);
    expect(blueHourAt(8, BLUE_HOUR).lamps).toBe(0);
  });
});

describe('light slots', () => {
  it('draws every kind from surfaces that exist', () => {
    for (const def of Object.values(LIGHT_SLOTS)) {
      expect(RECS_SURFACES[def.glow].kind).toBe('glow');
      expect(RECS_SURFACES[def.card].kind).toBe('card');
    }
    for (const kinds of Object.values(LOT_LIGHT_SETS)) expect(kinds.length).toBeGreaterThan(0);
  });

  it('spends real lights only on the high tier, and only on the nearest', () => {
    expect(LIGHT_TIER_REAL.low).toBe(0);
    expect(LIGHT_TIER_REAL.mid).toBe(0);
    const slots = Array.from({ length: 40 }, (_, i) => ({ x: i * 3, y: 2.6, z: 0 }));
    const viewer = { x: 30, y: 1.6, z: 4 };
    expect(nearestLights(slots, viewer, LIGHT_TIER_REAL.low)).toHaveLength(0);
    const real = nearestLights(slots, viewer, LIGHT_TIER_REAL.high);
    expect(real).toHaveLength(LIGHT_TIER_REAL.high);
    for (const slot of real) expect(Math.abs(slot.x - viewer.x)).toBeLessThanOrEqual(9);
  });
});

describe('planter slots', () => {
  it('has something to grow in every kind of slot in every climate band', () => {
    for (const band of Object.values(PLANTER_FILLS)) {
      for (const fill of Object.values(band)) {
        expect(fill.plants.length).toBeGreaterThanOrEqual(3);
        expect(fill.spacing).toBeGreaterThan(0.3);
      }
    }
    expect(Object.keys(PLANTING_BAND)).toHaveLength(6);
  });
});
