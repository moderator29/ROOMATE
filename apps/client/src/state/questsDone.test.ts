import { afterEach, describe, expect, it } from 'vitest';
import { parseQuestsDone, useQuestsDone } from './questsDone.ts';

describe('finished jobs', () => {
  afterEach(() => {
    useQuestsDone.getState().reset();
  });

  it('remembers each job once', () => {
    useQuestsDone.getState().note(['meet', 'fed']);
    useQuestsDone.getState().note(['fed']);
    expect(useQuestsDone.getState().done).toEqual(['meet', 'fed']);
  });

  it('reads a damaged save as nothing finished', () => {
    expect(parseQuestsDone({ nope: true })).toEqual([]);
    expect(parseQuestsDone(['a', 'b'])).toEqual(['a', 'b']);
  });
});
