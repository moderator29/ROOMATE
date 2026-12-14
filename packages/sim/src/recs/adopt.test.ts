import { describe, expect, it } from 'vitest';
import {
  EXAMPLE_GATE,
  EXAMPLE_POOL,
  EXAMPLE_ROOF,
  EXAMPLE_THRESHOLD,
  gateFromObject,
  poolFromObject,
  roofDeckFromObject,
  thresholdFromObject,
  type InteriorObjectDef,
  type PlacedObject,
} from '@roomate/content';
import { poolProblems, poolWater } from './pool.js';
import { roofProblems } from './roof.js';
import { terraceBounds, thresholdGeometry, thresholdProblems } from './threshold.js';

const object = (
  id: string,
  x: number,
  z: number,
  width: number,
  depth: number,
  height: number,
  rotation = 0,
): PlacedObject => ({
  id,
  x,
  z,
  width,
  depth,
  height,
  rotation,
});

describe('from an interior object to a module', () => {
  it('takes an InteriorObjectDef as it stands', () => {
    /* A real object of today's union: the fields the mapping reads are all there. */
    const today: InteriorObjectDef = {
      id: 'x',
      kind: 'counter',
      room: 'living',
      x: 1,
      z: 2,
      width: 3,
      depth: 4,
      height: 1.5,
      rotation: 0,
      solid: true,
    };
    expect(poolFromObject(today).width).toBe(3);
  });

  it('rebuilds the example threshold from an object on the wall line', () => {
    const made = thresholdFromObject(object('living-glass', 3.5, 5, 5, 2.6, 2.4, 0), {
      panes: 4,
      open: [1, 2],
    });
    expect(made.from).toEqual(EXAMPLE_THRESHOLD.from);
    expect(made.to).toEqual(EXAMPLE_THRESHOLD.to);
    expect(made.outside).toBe(EXAMPLE_THRESHOLD.outside);
    expect(thresholdProblems(made)).toEqual([]);
    expect(terraceBounds(made)).toEqual(terraceBounds(EXAMPLE_THRESHOLD));
  });

  it('faces outside the way the rotation says, on all four walls', () => {
    const want: readonly (readonly [number, number])[] = [
      [0, 1],
      [1, 0],
      [0, -1],
      [-1, 0],
    ];
    [0, 90, 180, 270].forEach((rotation, index) => {
      const made = thresholdFromObject(object('t', 0, 0, 3, 2, 2.4, rotation));
      const out = thresholdGeometry(made).out;
      expect(out[0]).toBeCloseTo(want[index]?.[0] ?? 9, 6);
      expect(out[1]).toBeCloseTo(want[index]?.[1] ?? 9, 6);
    });
  });

  it('opens straight onto the ground when the object has no depth', () => {
    expect(thresholdFromObject(object('t', 0, 0, 3, 0, 2.4)).terrace).toBeNull();
  });

  it('rebuilds the example pool, and turns one a quarter', () => {
    const made = poolFromObject(object('example-pool', 0, 0, 12, 5, 1.9), 0, {
      infinityEdge: 'north',
      loungers: 4,
    });
    expect(made).toEqual(EXAMPLE_POOL);
    const turned = poolFromObject(object('lap', 0, 0, 12, 5, 1.9, 90));
    expect(poolWater(turned).maxZ - poolWater(turned).minZ).toBe(12);
    expect(poolProblems(turned)).toEqual([]);
  });

  it('rebuilds the example roof and the example gate', () => {
    expect(
      roofDeckFromObject(object('quay-podium-roof', 0, 0, 38, 22, 0), 13.5, { band: 'temperate' }),
    ).toEqual(EXAMPLE_ROOF);
    expect(roofProblems(roofDeckFromObject(object('r', 4, 4, 22, 30, 0, 90), 9))).toEqual([]);
    expect(
      gateFromObject(object('kingswell-gate', 0, 0, 7, 0, 0), 'kingswell', EXAMPLE_GATE.portal),
    ).toEqual(EXAMPLE_GATE);
  });
});
