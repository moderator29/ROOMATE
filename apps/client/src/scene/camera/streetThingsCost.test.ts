import { describe, expect, it } from 'vitest';
import { CAMERA_STREET } from '@roomate/content';
import { MARKET_ROW_CAMERA_BLOCKERS } from '../../world/marketRow.ts';
import { STREET_THINGS } from './streetWalk.testkit.ts';
import { newAside, stepAside } from './streetThings.ts';

/*
 * The street has fifteen hundred things on it and the lens plans many times a
 * second. What is counted is the weighing, which no slow machine can change:
 * a thing's turn is read only when it is weighed against him.
 */
describe('what the street lens costs', () => {
  it('weighs only what is near, and only when it plans', () => {
    const weighed = new Set<number>();
    const things = STREET_THINGS.map((thing, i) => ({
      ...thing,
      get cos(): number {
        weighed.add(i);
        return thing.cos;
      },
    }));
    const state = newAside();
    const step = 0.06;
    let most = 0;
    let frames = 0;
    let planned = 0;
    for (let x = -110; x < 110; x += step) {
      weighed.clear();
      stepAside(state, things, MARKET_ROW_CAMERA_BLOCKERS, {
        x,
        y: 0.14,
        z: 18.8,
        offsetX: -4.65,
        offsetY: 0.85,
        offsetZ: 0,
        lookX: x,
        lookY: 1.13,
        lookZ: 18.8,
        eyeX: x + state.offset.x,
        eyeZ: 18.8 + state.offset.z,
        halfWide: 1.13,
        halfTall: 0.52,
        his: false,
        seconds: 1 / 60,
        placed: false,
      });
      frames += 1;
      if (weighed.size > 0) planned += 1;
      most = Math.max(most, weighed.size);
    }
    expect(things.length).toBeGreaterThan(1000);
    expect(most).toBeGreaterThan(0);
    expect(most).toBeLessThan(40);
    expect(planned / frames).toBeLessThan(1 / 60 / CAMERA_STREET.things.stepS + 0.02);
  });
});
