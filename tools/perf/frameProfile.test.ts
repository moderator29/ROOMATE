import { describe, expect, it } from 'vitest';
import {
  spreadOf,
  stallsIn,
  summariseProfile,
  workBetween,
  type CpuProfile,
} from './frameProfile.ts';

const node = (id: number, functionName: string, children: readonly number[] = []) => ({
  id,
  callFrame: { functionName, url: 'http://127.0.0.1:5201/src/Walk.tsx?t=1', lineNumber: id },
  children,
});

/** `step` calls `turn`; the machine idles first. */
const PROFILE: CpuProfile = {
  nodes: [node(1, '(root)', [2, 3]), node(2, '(idle)'), node(3, 'step', [4]), node(4, 'turn')],
  samples: [2, 3, 4, 4],
  timeDeltas: [9000, 1000, 2000, 3000],
};

describe('summariseProfile', () => {
  it('counts script a frame and leaves the idle time out', () => {
    expect(summariseProfile(PROFILE, 2).scriptMs).toBe(3);
  });

  it('charges a function with what it called, dearest first, by file and line', () => {
    expect(summariseProfile(PROFILE, 1).rows).toEqual([
      { where: 'Walk.tsx:4 step', totalMs: 6, selfMs: 1 },
      { where: 'Walk.tsx:5 turn', totalMs: 5, selfMs: 5 },
    ]);
  });

  it('counts a function that calls itself once', () => {
    const own = { ...node(4, 'step'), callFrame: node(3, 'step').callFrame };
    const again: CpuProfile = {
      ...PROFILE,
      nodes: [node(1, '(root)', [2, 3]), node(2, '(idle)'), node(3, 'step', [4]), own],
    };
    expect(summariseProfile(again, 1).rows).toEqual([
      { where: 'Walk.tsx:4 step', totalMs: 6, selfMs: 6 },
    ]);
  });
});

describe('spreadOf', () => {
  it('gives the least, the middle and the most, whatever the order', () => {
    expect(spreadOf([101, 88, 90])).toEqual({ low: 88, middle: 90, high: 101 });
  });

  it('is all zero when no frame was drawn', () => {
    expect(spreadOf([])).toEqual({ low: 0, middle: 0, high: 0 });
  });
});

describe('stallsIn', () => {
  const node = (id: number, functionName: string, children: readonly number[] = []) => ({
    id,
    callFrame: { functionName, url: functionName.startsWith('(') ? '' : 'a.js', lineNumber: 0 },
    children,
  });
  const profile = {
    nodes: [
      node(1, '(root)', [2, 3, 5]),
      node(2, '(idle)'),
      node(3, 'load', [4]),
      node(4, 'parse'),
      node(5, 'step'),
    ],
    samples: [2, 3, 4, 2, 5, 2],
    timeDeltas: [0, 5_000, 20_000, 60_000, 5_000, 8_000],
  };

  it('finds the stretch with no rest in it, and what it was spent in', () => {
    const [worst, ...others] = stallsIn(profile, 50);
    expect(others).toEqual([]);
    expect(worst?.ms).toBe(80);
    expect(worst?.in).toEqual([
      { where: 'a.js:1 load', ms: 80 },
      { where: 'a.js:1 parse', ms: 60 },
    ]);
  });

  it('counts short work as no stall', () => {
    expect(stallsIn(profile, 100)).toEqual([]);
  });

  it('says what one frame was spent in, and leaves out the frames either side', () => {
    expect(workBetween(profile, 20, 90)).toEqual([
      { where: 'a.js:1 parse', totalMs: 60, selfMs: 60 },
      { where: 'a.js:1 load', totalMs: 60, selfMs: 0 },
    ]);
  });
});
