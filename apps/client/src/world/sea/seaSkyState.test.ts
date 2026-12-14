import { describe, expect, it } from 'vitest';
import { SEA_SHORE, SEA_SKY_KEYS, SEA_SOLAR_ARC } from '@roomate/content';
import {
  keySegment,
  moonArc,
  seaSkyAt,
  sunArc,
  swashPhase,
  swashReachAt,
  wrapHour,
} from './seaSkyState.ts';

describe('seaSkyAt', () => {
  it('lands exactly on a key at its hour', () => {
    for (const key of SEA_SKY_KEYS) {
      const sky = seaSkyAt(key.hour);
      expect(sky.zenith.getHexString()).toBe(key.zenith.slice(1));
      expect(sky.cloudCover).toBeCloseTo(key.cloudCover, 6);
    }
  });

  it('wraps round midnight without running backwards', () => {
    const late = keySegment(23.5);
    const early = keySegment(0.0);
    expect(late.t).toBeGreaterThan(0);
    expect(late.t).toBeLessThan(1);
    expect(early.from.hour).toBe(0);
    expect(wrapHour(-1)).toBe(23);
  });

  it('puts the sun low over the sea at the golden hour of the reference', () => {
    const sky = seaSkyAt(18.9);
    expect(sky.sunElevation).toBeGreaterThan(3);
    expect(sky.sunElevation).toBeLessThan(14);
    // Seaward is -Z in the review scene, so the setting sun has a negative z.
    expect(sky.sunDirection.z).toBeLessThan(-0.9);
    expect(sky.keyIsSun).toBe(1);
    expect(sky.keyIntensity).toBeGreaterThan(1);
  });

  it('sets the sun at the end of its arc and hands the key light to the moon', () => {
    expect(sunArc(SEA_SOLAR_ARC.set).elevation).toBeCloseTo(0, 5);
    const night = seaSkyAt(23);
    expect(night.sunElevation).toBeLessThan(0);
    expect(night.moonElevation).toBeGreaterThan(10);
    expect(night.keyIsSun).toBe(0);
    expect(night.keyIntensity).toBeGreaterThan(0);
    expect(night.night).toBe(1);
  });

  it('keeps the moon down at noon', () => {
    expect(moonArc(12.5).elevation).toBeLessThan(0);
    expect(seaSkyAt(12.5).sunElevation).toBeGreaterThan(55);
  });

  it('never gives a key light brighter than the brightest key', () => {
    const max = Math.max(...SEA_SKY_KEYS.map((k) => k.sunIntensity));
    for (let h = 0; h < 24; h += 0.25) {
      const sky = seaSkyAt(h);
      expect(sky.keyIntensity).toBeLessThanOrEqual(max);
      expect(sky.keyIntensity).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('the swash clock', () => {
  it('cycles once a period', () => {
    expect(swashPhase(0)).toBe(0);
    expect(swashPhase(SEA_SHORE.period * 2.5)).toBeCloseTo(0.5, 6);
  });

  it('runs up to the full reach and back to the waterline', () => {
    expect(swashReachAt(0)).toBeCloseTo(0, 6);
    expect(swashReachAt(SEA_SHORE.runUpShare)).toBeCloseTo(SEA_SHORE.swashReach, 6);
    expect(swashReachAt(0.999)).toBeLessThan(0.01);
  });
});
