import { afterEach, expect, it, vi } from 'vitest';
import { buildSome, type Build } from './buildInTurn.ts';

afterEach(() => {
  vi.restoreAllMocks();
});

/** Things whose shaders each take this long to ask for. */
function things(count: number, ms: number) {
  let clock = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => clock);
  const order: number[] = [];
  const queue: Build[] = Array.from({ length: count }, (_, i) => () => {
    order.push(i);
    clock += ms;
    return Promise.resolve();
  });
  return { queue, order };
}

it('asks for one slow thing a frame, in order, and says when there is no more', () => {
  const { queue, order } = things(3, 9);
  const asked: Promise<void>[] = [];
  expect(buildSome(queue, asked, performance.now(), false)).toBe(false);
  expect(order).toEqual([0]);
  expect(buildSome(queue, asked, performance.now(), false)).toBe(false);
  expect(buildSome(queue, asked, performance.now(), false)).toBe(true);
  expect(order).toEqual([0, 1, 2]);
  expect(asked).toHaveLength(3);
});

it('asks for everything at once behind a door', () => {
  const { queue, order } = things(3, 9);
  expect(buildSome(queue, [], performance.now(), true)).toBe(true);
  expect(order).toHaveLength(3);
});
