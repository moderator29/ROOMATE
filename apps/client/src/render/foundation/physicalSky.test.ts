import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { PHYSICAL_SKY } from '@roomate/content';
import { marchNoise, sunInEcef, worldToEcef } from './physicalSky.ts';

describe('the game world on the globe', () => {
  const frame = worldToEcef();
  const origin = new Vector3().setFromMatrixPosition(frame);
  const up = origin.clone().normalize();

  it('stands on the ground at a mid latitude, with no place named', () => {
    expect(origin.length()).toBeGreaterThan(6.35e6);
    expect(origin.length()).toBeLessThan(6.38e6);
    const latitude = (Math.asin(origin.z / origin.length()) * 180) / Math.PI;
    expect(Math.abs(latitude - PHYSICAL_SKY.latitude)).toBeLessThan(0.5);
  });

  it("keeps the world's up as the sky's up, so the horizon is level", () => {
    const worldUp = sunInEcef([0, 1, 0], frame);
    expect(worldUp.dot(up)).toBeGreaterThan(0.995);
  });

  it('puts a sun on the horizon on the horizon, and a high sun high', () => {
    expect(Math.abs(sunInEcef([1, 0, 0], frame).dot(up))).toBeLessThan(0.01);
    expect(Math.abs(sunInEcef([0, 0, 1], frame).dot(up))).toBeLessThan(0.01);
    expect(sunInEcef([0.3, 1, 0.2], frame).dot(up)).toBeGreaterThan(0.9);
  });
});

describe('the clouds’ march noise', () => {
  it('is made here, fills its range and changes slice to slice', () => {
    const noise = marchNoise(16, 4);
    const data = noise.image.data;
    if (!(data instanceof Uint8Array)) throw new Error('noise is not bytes');
    expect(data.length).toBe(16 * 16 * 4);
    expect(Math.min(...data)).toBeLessThan(20);
    expect(Math.max(...data)).toBeGreaterThan(235);
    const slice = 16 * 16;
    let differ = 0;
    for (let i = 0; i < slice; i += 1) if (data[i] !== data[i + slice]) differ += 1;
    expect(differ).toBeGreaterThan(slice * 0.8);
  });
});
