import { describe, expect, it } from 'vitest';
import { walkFaults, type WalkFrame } from './walkBudget.ts';

const still: WalkFrame = {
  t: 0,
  ms: 17,
  at: 'to the kitchen',
  open: true,
  programs: [],
  pictures: 0,
  pictureBytes: 0,
  shapeBytes: 0,
  waited: 0,
  task: 0,
};

describe('a walk after the door has opened', () => {
  it('has nothing wrong with it when nothing is built and little is sent', () => {
    expect(walkFaults([still, { ...still, shapeBytes: 4_000_000 }])).toEqual([]);
  });

  it('may not build a single shader', () => {
    const [fault] = walkFaults([still, { ...still, programs: ['calathea'] }]);
    expect(fault).toContain('1 shaders built');
    expect(fault).toContain('calathea (to the kitchen)');
  });

  it('may not send a room of pictures in one frame', () => {
    expect(walkFaults([{ ...still, pictureBytes: 31_000_000 }])).toHaveLength(1);
  });

  it('is not held to what was done behind the door', () => {
    const behind = { ...still, open: false, programs: ['all of them'], pictureBytes: 90e6 };
    expect(walkFaults([behind])).toEqual([]);
  });
});
