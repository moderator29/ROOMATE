import { describe, expect, it } from 'vitest';
import { parseResidentMemory, useResidentMemory } from './residentMemory.ts';
import { wipeSave } from './wipe.ts';

const met = { hellos: 2, lastHello: 900, bumps: 0, lastBump: -1e9 };

describe('what the residents remember, read back', () => {
  it('keeps a good record and drops anybody who does not live here', () => {
    expect(parseResidentMemory({ caretaker: met, nobody: met })).toEqual({ caretaker: met });
  });

  it('takes anything unreadable as strangers', () => {
    for (const bad of [null, 'x', { caretaker: { hellos: 'two' } }, []])
      expect(parseResidentMemory(bad)).toEqual({});
  });

  it('starts a new raccoon as a stranger', () => {
    useResidentMemory.getState().remember({ caretaker: met });
    expect(useResidentMemory.getState().memory).toEqual({ caretaker: met });
    wipeSave();
    expect(useResidentMemory.getState().memory).toEqual({});
  });
});
