import { expect, it } from 'vitest';
import { nextFor } from './nextFor.ts';

const at = (id: string, x: number, z: number) => ({ id, object: { x, z } });

it('brings the nearest first, and of two as near the one he is heading for', () => {
  const rooms = [at('far', 9, 0), at('behind', 0, -3), at('ahead', 0, 3), at('beside him', 0.5, 0)];
  const ids = nextFor(rooms, { x: 0, z: 0 }, 0).map(({ id }) => id);
  expect(ids).toEqual(['beside him', 'ahead', 'behind', 'far']);
  expect(nextFor(rooms, { x: 0, z: 0 }, Math.PI)[1]?.id).toBe('behind');
});
