/**
 * A plan and a stack have to be told apart, because one of them cannot be
 * drawn from above.
 */

import { describe, expect, it } from 'vitest';
import type { MapPlace } from '@roomate/content';
import { isStack } from './stacked.ts';

function place(
  id: string,
  rect: { x: [number, number]; z: [number, number] } | null,
): MapPlace {
  return {
    id,
    kind: 'floor',
    level: 'building',
    parentId: 'number-14',
    name: id,
    line: '',
    reachable: true,
    rect,
    at: rect === null ? { x: 0, z: 0 } : null,
    hasInside: false,
  };
}

const FLOOR = { x: [0, 16] as [number, number], z: [0, 6] as [number, number] };

describe('telling a stack from a plan', () => {
  it('calls three floors on the same ground a stack', () => {
    expect(isStack([place('f0', FLOOR), place('f3', FLOOR), place('f5', FLOOR)])).toBe(true);
  });

  it('calls rooms side by side a plan', () => {
    expect(
      isStack([
        place('kitchen', { x: [0, 4], z: [0, 4] }),
        place('hall', { x: [4, 8], z: [0, 4] }),
      ]),
    ).toBe(false);
  });

  it('calls a single place a plan, because one room is a plan with one room', () => {
    expect(isStack([place('f0', FLOOR)])).toBe(false);
  });

  it('is not fooled by a shared wall', () => {
    expect(
      isStack([
        place('kitchen', { x: [0, 4], z: [0, 4] }),
        place('hall', { x: [3.9, 8], z: [0, 4] }),
      ]),
    ).toBe(false);
  });

  it('refuses to call places with no footprint a stack', () => {
    expect(isStack([place('a', null), place('b', null)])).toBe(false);
  });
});
