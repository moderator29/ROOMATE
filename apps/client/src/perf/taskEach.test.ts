import { describe, expect, it } from 'vitest';
import { taskEach } from './taskEach.ts';

describe('taskEach', () => {
  it('does nothing at once, then one job a task, in order', () => {
    const tasks: (() => void)[] = [];
    const done: string[] = [];
    taskEach(
      ['a', 'b', 'c'].map((name) => () => void done.push(name)),
      (job) => void tasks.push(job),
    );
    expect(done).toEqual([]);
    const seen: number[] = [];
    while (tasks.length > 0) {
      tasks.shift()?.();
      seen.push(done.length);
    }
    expect(seen).toEqual([1, 2, 3]);
    expect(done).toEqual(['a', 'b', 'c']);
  });

  it('carries on past a job that fails', () => {
    const tasks: (() => void)[] = [];
    const done: string[] = [];
    taskEach(
      [
        () => {
          throw new Error('no');
        },
        () => void done.push('b'),
      ],
      (job) => void tasks.push(job),
    );
    expect(() => tasks.shift()?.()).toThrow('no');
    tasks.shift()?.();
    expect(done).toEqual(['b']);
  });

  it('books nothing for an empty list', () => {
    const tasks: (() => void)[] = [];
    taskEach([], (job) => void tasks.push(job));
    expect(tasks).toHaveLength(0);
  });
});
