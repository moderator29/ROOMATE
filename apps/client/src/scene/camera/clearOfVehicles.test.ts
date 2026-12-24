/** The street's lens is never in a van, nor behind one. */

import { describe, expect, it } from 'vitest';
import { solidBox } from './clearance.ts';
import { clearOfVehicles, newAside, stepAside, type StreetAsk } from './streetThings.ts';

/** A van up Z, its near flank a metre to his side. */
const VAN = solidBox(2, 0, 1, 2.7, 0, 0, 2.3);
const CAR = solidBox(3.2, 0, 0.9, 2.1, 0, 0, 1.45);
const EYE = { x: 5, y: 2.4, z: 0 };

describe('the way from him to the lens', () => {
  it('stops short of a van', () => {
    const share = clearOfVehicles([VAN], 0, 0.55, 0, EYE);
    expect(share).toBeGreaterThan(0);
    expect(EYE.x * share).toBeLessThan(1);
  });

  it('goes over a car that is low enough, and past one that is not in it', () => {
    expect(clearOfVehicles([CAR], 0, 0.55, 0, { ...EYE, y: 3.4 })).toBe(1);
    expect(clearOfVehicles([VAN], 0, 0.55, 0, { x: -5, y: 2.4, z: 0 })).toBe(1);
    expect(clearOfVehicles([], 0, 0.55, 0, EYE)).toBe(1);
  });

  it('lets the lens be while he is still inside the one he is getting out of', () => {
    const own = solidBox(0.03, 0, 0.9, 2.1, 0, 0, 1.45);
    expect(clearOfVehicles([own], 0, 0.55, 0, { x: 0.2, y: 2.7, z: 5.2 })).toBe(1);
  });

  it('is still somewhere with him right against the flank', () => {
    expect(clearOfVehicles([VAN], 0.98, 0.55, 0, EYE)).toBeGreaterThan(0);
  });
});

describe('put down with a van between him and where the lens would be', () => {
  /* It goes round as far as it may, then comes as near as it must: both, as the rig does them. */
  const lens = (gap: number): { away: number; x: number; z: number } => {
    const van = solidBox(gap + 1, 0, 1, 2.7, 0, 0, 2.3);
    const ask: StreetAsk = {
      ...{ x: 0, y: 0, z: 0, lookX: 0, lookY: 0.6, lookZ: 0 },
      ...{ offsetX: 5, offsetY: 1.8, offsetZ: 0, eyeX: 5, eyeZ: 0 },
      ...{ halfWide: 0.33, halfTall: 0.7, his: false, seconds: 1 / 60, placed: true },
    };
    const state = newAside();
    stepAside(state, [], [], ask, [van]);
    const { x, y, z } = state.offset;
    const share = clearOfVehicles([van], 0, 0.55, 0, { x, y: 0.6 + y, z });
    return { away: Math.hypot(x, z) * share, x: x * share, z: z * share };
  };

  it('is on his side of it', () => {
    for (const gap of [0.5, 1, 1.6, 2.4]) {
      const { x, z } = lens(gap);
      expect(x < gap || Math.abs(z) > 2.7, `${gap}`).toBe(true);
    }
  });

  it('still sees the whole of him from beyond what he gets out clear of', () => {
    expect(lens(2.4).away).toBeGreaterThan(1.9);
  });
});

it('comes to his side of a car that has stopped beside him, half over the lens', () => {
  /* 24 December, at (-31, 23.7): the red car in the lane, its flank against him, its tail at the lens. */
  const car = solidBox(-0.85, 3.2, 0.93, 2.1, 0, 0, 1.5);
  const ask: StreetAsk = {
    ...{ x: 0, y: 0, z: 0, lookX: 0, lookY: 0.6, lookZ: 0 },
    ...{ offsetX: 0, offsetY: 1.6, offsetZ: 4.9, eyeX: 0, eyeZ: 4.9 },
    ...{ halfWide: 0.33, halfTall: 0.7, his: false, seconds: 1 / 60, placed: true },
  };
  const state = newAside();
  stepAside(state, [], [], ask, [car]);
  const { x, y, z } = state.offset;
  expect(clearOfVehicles([car], 0, 0.55, 0, { x, y: 0.6 + y, z })).toBe(1);
  /* The car is all to the left of the line from him to the lens. */
  expect(x).toBeGreaterThan(1.2);
});
