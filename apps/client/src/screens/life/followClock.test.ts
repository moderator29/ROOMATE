import { afterEach, describe, expect, it, vi } from 'vitest';
import { useGameStore } from '../../game/store.ts';
import { followClock, useLife } from './lifeStore.ts';

const at = (day: number, minuteOfDay: number): void => {
  useGameStore.setState((s) => ({ clock: { ...s.clock, day, minuteOfDay } }));
};

describe('a Spell following the clock', () => {
  const tick = useLife.getState().tick;
  let stop: (() => void) | null = null;
  afterEach(() => {
    stop?.();
    useLife.setState({ tick });
  });

  it('steps once a sim minute, however often the clock is published', () => {
    const stepped = vi.fn();
    useLife.setState({ tick: stepped });
    at(1, 600);
    stop = followClock();
    expect(stepped).toHaveBeenCalledTimes(1);
    for (let i = 1; i < 60; i += 1) at(1, 600 + i / 60);
    expect(stepped).toHaveBeenCalledTimes(1);
    at(1, 601);
    expect(stepped).toHaveBeenCalledTimes(2);
  });

  it('steps when only the day has turned, and stops when told', () => {
    const stepped = vi.fn();
    useLife.setState({ tick: stepped });
    at(1, 600);
    stop = followClock();
    at(2, 600);
    expect(stepped).toHaveBeenCalledTimes(2);
    stop();
    at(3, 600);
    expect(stepped).toHaveBeenCalledTimes(2);
  });
});
