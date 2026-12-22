import { describe, expect, it } from 'vitest';
import { resolveDrive, type DriveQuestion } from './drive.ts';

const STILL = { x: 0, z: 0, run: false };
const PUSH = { x: 0.7, z: 0, run: false };
const WALK = { x: 0, z: 1, run: false };
const base: DriveQuestion = {
  own: STILL,
  held: false,
  approach: null,
  story: null,
  cancelTilt: 0.35,
};

describe('who is driving', () => {
  it('is nobody when nothing asks him to move', () => {
    expect(resolveDrive(base)).toEqual({ input: STILL, driver: 'nobody', dropApproach: false });
  });

  it('is the player when he pushes', () => {
    expect(resolveDrive({ ...base, own: PUSH })).toMatchObject({ input: PUSH, driver: 'player' });
  });

  it('is the approach while one runs and the stick is quiet', () => {
    expect(resolveDrive({ ...base, approach: WALK })).toMatchObject({
      input: WALK,
      driver: 'approach',
    });
  });

  it('lets a brush of the stick pass without dropping the approach', () => {
    const answer = resolveDrive({ ...base, own: { x: 0.1, z: 0, run: false }, approach: WALK });
    expect(answer).toMatchObject({ input: WALK, driver: 'approach', dropApproach: false });
  });

  it('gives a real push the raccoon back and drops the approach', () => {
    const answer = resolveDrive({ ...base, own: PUSH, approach: WALK });
    expect(answer).toEqual({ input: PUSH, driver: 'player', dropApproach: true });
  });

  it('walks a journey only while the player is not pushing', () => {
    expect(resolveDrive({ ...base, story: WALK }).driver).toBe('story');
    expect(resolveDrive({ ...base, own: PUSH, story: WALK })).toMatchObject({
      input: PUSH,
      driver: 'player',
    });
  });

  it('holds him still against everything while a scene has him', () => {
    const answer = resolveDrive({
      own: PUSH,
      held: true,
      approach: WALK,
      story: WALK,
      cancelTilt: 0.35,
    });
    expect(answer).toEqual({ input: STILL, driver: 'held', dropApproach: false });
  });

  it('never moves him when nobody and nothing is asking', () => {
    for (const held of [true, false]) {
      const { input } = resolveDrive({ ...base, held });
      expect(Math.hypot(input.x, input.z)).toBe(0);
    }
  });
});
