import { expect, it } from 'vitest';
import { AFTER_DOOR, AIRPORT_CROWD } from '@roomate/content';
import { arrivalOrder } from './arrivalOrder.ts';

const row = (metres: readonly number[]) => metres.map((x) => ({ id: `at ${String(x)}`, x, z: 0 }));

it('has the two beside him there when the door opens, and the rest in turn, nearest first', () => {
  const turns = arrivalOrder(row([30, 3, 12, 1, 5]), { x: 0, z: 0 });
  expect(turns.has('at 1')).toBe(false);
  expect(turns.has('at 3')).toBe(false);
  expect([...turns]).toEqual([
    ['at 5', 0],
    ['at 12', 1],
    ['at 30', 2],
  ]);
});

it('waits for nobody who is far off, even where nobody is near', () => {
  const far = AFTER_DOOR.besideMetres + 1;
  expect(arrivalOrder(row([far]), { x: 0, z: 0 }).get(`at ${String(far)}`)).toBe(0);
});

it('leaves the airport door waiting for two people at most', () => {
  const { posted } = AIRPORT_CROWD;
  const turns = arrivalOrder(posted, { x: 7, z: 27.6 });
  expect(posted.length - turns.size).toBeLessThanOrEqual(AFTER_DOOR.peopleBeside);
});
