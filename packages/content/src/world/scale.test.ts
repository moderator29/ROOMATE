import { describe, expect, it } from 'vitest';
import { SCALE, STOREYS, buildingHeight } from './scale.js';

describe('the scale table', () => {
  it('builds doors 2.2 m, well over the tallest raccoon', () => {
    expect(SCALE.door.height).toBe(2.2);
    expect(SCALE.door.height / SCALE.person.tallest).toBeGreaterThan(1.4);
  });

  it('keeps every door and window head under its ceiling', () => {
    for (const ceiling of Object.values(SCALE.ceiling)) {
      expect(SCALE.door.height).toBeLessThan(ceiling);
      expect(SCALE.window.head).toBeLessThan(ceiling);
    }
    expect(SCALE.door.entranceHeight).toBeLessThan(SCALE.ceiling.shopGround);
  });

  it('leaves a slab between each ceiling and the storey above', () => {
    for (const use of ['residential', 'office', 'shopGround'] as const) {
      const slab = SCALE.storey[use] - SCALE.ceiling[use];
      expect(slab, use).toBeGreaterThanOrEqual(0.3);
      expect(slab, use).toBeLessThanOrEqual(0.8);
    }
  });

  it('holds the storeys the founder ruled', () => {
    expect(SCALE.storey).toEqual({ residential: 3.0, office: 3.5, shopGround: 4.5 });
  });

  it('puts a counter at a raccoon chest and a seat a child can climb onto', () => {
    expect(SCALE.counter / SCALE.person.height).toBeGreaterThan(0.6);
    expect(SCALE.counter).toBeLessThan(SCALE.person.shortest);
    expect(SCALE.seat).toBeLessThan(SCALE.person.young * 0.6);
    expect(SCALE.table).toBeGreaterThan(SCALE.seat);
    expect(SCALE.bar).toBeGreaterThan(SCALE.counter);
  });

  it('makes a stair a person can climb: two risers and a going near 0.63 m', () => {
    const stride = 2 * SCALE.step.rise + SCALE.step.going;
    expect(stride).toBeGreaterThan(0.55);
    expect(stride).toBeLessThan(0.7);
  });

  it('makes even the shortest block taller than nine raccoons', () => {
    const block = buildingHeight(STOREYS.block.min, 'residential', true);
    expect(block / SCALE.person.height).toBeGreaterThan(9);
    expect(buildingHeight(STOREYS.tower.min, 'office', true)).toBeGreaterThan(60);
    expect(buildingHeight(0, 'office', false)).toBe(0);
  });
});
