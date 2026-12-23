import { describe, expect, it } from 'vitest';
import { OUTDOOR_SUN, STREET_GLOW } from '@roomate/content';
import { coldOfAir, outdoorSun, streetGlow } from './outdoorSun.ts';

const everyHour = Array.from({ length: 24 * 20 }, (_, i) => i / 20);
/** How many times its own height a thing's shadow is long. */
const shadow = (hour: number): number => {
  const [x, y, z] = outdoorSun(hour).toLight;
  return Math.hypot(x, z) / y;
};
const flat = (v: { readonly x: number; readonly z: number }): number => Math.hypot(v.x, v.z);

describe('the sun out of doors', () => {
  it('throws long shadows at dawn and at sunset, and short ones at noon', () => {
    expect(shadow(7)).toBeGreaterThan(6);
    expect(shadow(7)).toBeLessThan(9);
    expect(shadow(18)).toBeGreaterThan(6);
    expect(shadow(12)).toBeLessThan(1.2);
  });

  it('rakes along the streets that run across the map at both ends of the day', () => {
    for (const hour of [6.5, 7, 18, 18.5]) {
      const [x, , z] = outdoorSun(hour).toLight;
      expect(Math.abs(x) / Math.hypot(x, z), `hour ${hour}`).toBeGreaterThan(0.99);
    }
    expect(outdoorSun(7).toLight[0]).toBeGreaterThan(0);
    expect(outdoorSun(18).toLight[0]).toBeLessThan(0);
  });

  it('changes from moon to sun and back only while neither gives any light', () => {
    for (const hour of everyHour) {
      const now = outdoorSun(hour);
      const next = outdoorSun(hour + 0.05);
      const turned = Math.acos(
        Math.min(
          1,
          now.toLight.reduce((sum, v, i) => sum + v * (next.toLight[i] ?? 0), 0),
        ),
      );
      if (turned > 0.1)
        expect(Math.min(now.strength, next.strength), `hour ${hour}`).toBeLessThan(0.05);
    }
  });

  it('draws the sun in the sky where the light comes from, for as long as it is up', () => {
    for (const hour of everyHour) {
      const { sun, sunElevation, toLight } = outdoorSun(hour);
      if (sunElevation < 3.5) continue;
      expect(sun.toArray(), `hour ${hour}`).toEqual([...toLight]);
    }
  });

  it('sinks under the horizon at the end of the street it set at, and rises at the other', () => {
    expect(outdoorSun(20.5).sunElevation).toBeLessThan(0);
    expect(outdoorSun(0).sunElevation).toBeLessThan(-15);
    const dusk = outdoorSun(20).sun;
    expect(dusk.x / flat(dusk)).toBeLessThan(-0.99);
    const dawn = outdoorSun(5).sun;
    expect(dawn.x / flat(dawn)).toBeGreaterThan(0.99);
    for (const hour of everyHour)
      expect(
        Math.abs(outdoorSun(hour).sunElevation - outdoorSun(hour + 0.05).sunElevation),
        `hour ${hour}`,
      ).toBeLessThan(1.5);
  });

  it('never puts the light on the ground, where every shadow is endless', () => {
    for (const key of OUTDOOR_SUN) expect(key.elevation).toBeGreaterThanOrEqual(3.5);
  });

  it('takes the cold off the air while the sun is low, and gives it back at noon and at night', () => {
    expect(coldOfAir(7)).toBeLessThan(0.6);
    expect(coldOfAir(18)).toBeLessThan(0.6);
    expect(coldOfAir(12)).toBe(1);
    expect(coldOfAir(23)).toBe(1);
    for (const hour of everyHour)
      expect(Math.abs(coldOfAir(hour) - coldOfAir(hour + 0.05)), `hour ${hour}`).toBeLessThan(0.06);
  });
});

describe('what the lit street gives back at night', () => {
  const full = Math.max(...STREET_GLOW.hours.map(({ strength }) => strength));

  it('is on whoever is out from the evening to first light, and none of it by day', () => {
    for (const hour of [20, 21.5, 23.9, 0, 3, 5]) expect(streetGlow(hour), `${hour}`).toBe(full);
    for (const hour of [7, 12, 17.5]) expect(streetGlow(hour), `${hour}`).toBe(0);
  });

  it('takes over as the sky goes: nobody is left in the dark between the two', () => {
    for (const hour of everyHour) {
      /* The light on somebody's side: half of what is over him and half of what is under. */
      const side = outdoorSun(hour).fill + streetGlow(hour) / 2;
      expect(side, `hour ${hour}`).toBeGreaterThan(0.6);
    }
  });

  it('comes and goes without a jump', () => {
    for (const hour of everyHour)
      expect(Math.abs(streetGlow(hour + 0.05) - streetGlow(hour))).toBeLessThan(full * 0.05);
  });
});
