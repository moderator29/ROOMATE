import { describe, expect, it } from 'vitest';
import { STORY_SHOTS, STORY_WALK } from '@roomate/content';
import { shotHeading, shotPose } from './shotPose.ts';
import { steerToward, walkable } from './steer.ts';
import { arcPoints } from './arc.ts';

const RACCOON = { x: 0, y: 0, z: 0, facing: 0 };

describe('the story camera shots', () => {
  it('stands the walk shot low and behind, looking down the street ahead', () => {
    const { position, look } = shotPose(STORY_SHOTS.walk, RACCOON);
    /* Facing +Z, so behind is -Z and ahead is +Z. */
    expect(position[2]).toBeLessThan(0);
    expect(look[2]).toBeGreaterThan(0);
    /* Low: the lens is under two and a half metres, an eye-height street shot. */
    expect(position[1]).toBeLessThan(2.5);
    expect(position[1]).toBeGreaterThan(look[1]);
    /* Slightly beside: off the centre line, never a wall of back. */
    expect(Math.abs(position[0])).toBeGreaterThan(0.5);
  });

  it('points where the story is going, not where the raccoon happens to face', () => {
    expect(shotHeading(RACCOON, { x: 10, z: 0 })).toBeCloseTo(Math.PI / 2);
    const { look } = shotPose(STORY_SHOTS.walk, RACCOON, { x: 10, z: 0 });
    expect(look[0]).toBeGreaterThan(0);
    expect(Math.abs(look[2])).toBeLessThan(0.01);
  });

  it('keeps every shot low and close enough to be a street shot', () => {
    for (const shot of Object.values(STORY_SHOTS)) {
      expect(shot.pitchDeg).toBeLessThanOrEqual(20);
      expect(shot.distance).toBeLessThanOrEqual(8);
    }
  });
});

describe('the raccoon walking itself', () => {
  it('walks towards the landing, runs a long way, and stops when it is there', () => {
    const far = steerToward({ x: 0, z: 0 }, { x: 0, z: 20 });
    expect(far).toEqual({ x: 0, z: 1, run: true });
    const near = steerToward({ x: 0, z: 0 }, { x: 3, z: 0 });
    expect(near).toEqual({ x: 1, z: 0, run: false });
    expect(steerToward({ x: 0, z: 0 }, { x: STORY_WALK.stopM / 2, z: 0 })).toBeNull();
  });

  it('does not walk to a place out of sight', () => {
    expect(walkable({ x: 0, z: 0 }, { x: STORY_WALK.maxM + 1, z: 0 })).toBe(false);
    expect(steerToward({ x: 0, z: 0 }, { x: STORY_WALK.maxM + 1, z: 0 })).toBeNull();
  });
});

describe('the thrown arc', () => {
  it('rises between the two ends and lands on the ground at both', () => {
    const [start, end, mid] = arcPoints({ x: 0, z: 0 }, { x: 10, z: 0 });
    expect(start[1]).toBeCloseTo(end[1]);
    expect(mid[1]).toBeGreaterThan(start[1] + 1);
    expect(mid[0]).toBeCloseTo(5);
  });
});
