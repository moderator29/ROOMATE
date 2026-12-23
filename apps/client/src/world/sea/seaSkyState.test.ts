import { describe, expect, it } from 'vitest';
import { SEA_SHORE, SEA_WATER_KEYS } from '@roomate/content';
import { outdoorSun } from '../../scene/lighting/outdoorSun.ts';
import { citySkyAt } from '../city/citySky.ts';
import { seaSkyAt, swashPhase, swashReachAt } from './seaSkyState.ts';

describe('seaSkyAt', () => {
  it.each([7, 12, 15, 18, 22])('is the light and the sky of Market Row at %i', (hour) => {
    const [sea, sun, city] = [seaSkyAt(hour), outdoorSun(hour), citySkyAt(hour, true)];
    expect(sea.keyIntensity).toBeCloseTo(sun.strength * 2, 6);
    expect(sea.fill).toBeCloseTo(sun.fill, 6);
    expect(sea.keyColour.getHex()).toBe(sun.colour.getHex());
    expect(sea.keyDirection.y).toBeCloseTo(sun.toLight[1], 6);
    expect(sea.keyDirection.length()).toBeCloseTo(1, 6);
    expect(sea.zenith.getHex()).toBe(city.zenith.getHex());
    expect(sea.horizon.getHex()).toBe(city.horizon.getHex());
  });

  it('is under the same cloud as Market Row in the rain', () => {
    const [sea, sun, city] = [seaSkyAt(12, 1), outdoorSun(12, 1), citySkyAt(12, false)];
    expect(sea.keyIntensity).toBeCloseTo(sun.strength * 2, 6);
    expect(sea.keyIntensity).toBeLessThan(seaSkyAt(12).keyIntensity / 2);
    expect(sea.fill).toBeGreaterThan(seaSkyAt(12).fill);
    expect(sea.horizon.getHex()).toBe(city.horizon.getHex());
  });

  it('sets the sun over the sea, which lies at -Z, and brings it up over the land', () => {
    const evening = seaSkyAt(18);
    expect(evening.sunElevation).toBeGreaterThan(3);
    expect(evening.sunElevation).toBeLessThan(14);
    expect(evening.sunDirection.z).toBeLessThan(-0.9);
    expect(seaSkyAt(7).sunDirection.z).toBeGreaterThan(0.8);
  });

  it('lands on the water of each key at its hour, and goes on round midnight', () => {
    for (const key of SEA_WATER_KEYS)
      expect(seaSkyAt(key.hour).waterDeep.getHexString()).toBe(key.deep.slice(1));
    expect(seaSkyAt(-1).waterDeep.getHex()).toBe(seaSkyAt(23).waterDeep.getHex());
  });

  it('keeps the night as dark under cloud, so the lamps still show', () => {
    expect(seaSkyAt(23).night).toBe(1);
    expect(seaSkyAt(23, 1).night).toBe(1);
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
