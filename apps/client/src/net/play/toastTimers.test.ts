import { describe, expect, it } from 'vitest';
import { timerWork } from './toastTimers.ts';

describe('timerWork', () => {
  it('starts a timer for every toast when none are running', () => {
    const work = timerWork([], [{ id: 1 }, { id: 2 }]);
    expect(work.start).toEqual([1, 2]);
    expect(work.forget).toEqual([]);
  });

  it('leaves a running toast alone when a new one arrives', () => {
    const work = timerWork([1], [{ id: 1 }, { id: 2 }]);
    expect(work.start).toEqual([2]);
    expect(work.forget).toEqual([]);
  });

  it('keeps the countdown of the older toast across several arrivals', () => {
    const first = timerWork([], [{ id: 1 }]);
    const second = timerWork(first.start, [{ id: 1 }, { id: 2 }]);
    const third = timerWork([...first.start, ...second.start], [{ id: 1 }, { id: 2 }, { id: 3 }]);
    expect(third.start).toEqual([3]);
  });

  it('forgets the timer of a toast that has gone', () => {
    const work = timerWork([1, 2], [{ id: 2 }]);
    expect(work.start).toEqual([]);
    expect(work.forget).toEqual([1]);
  });

  it('asks for nothing when the timers already match the toasts', () => {
    const work = timerWork([1, 2], [{ id: 1 }, { id: 2 }]);
    expect(work.start).toEqual([]);
    expect(work.forget).toEqual([]);
  });
});
