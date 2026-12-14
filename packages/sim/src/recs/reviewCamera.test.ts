import { describe, expect, it } from 'vitest';
import { REVIEW_SHOTS, REVIEW_BOARD, REVIEW_TARGETS, reviewTargetFor } from '@roomate/content';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  clearReviewCamera,
  reviewCamera,
  reviewRange,
  sightBlocked,
  type ReviewDoor,
} from './reviewCamera.js';

const door: ReviewDoor = { x: 10, z: -4, outX: 0, outZ: 1 };
const REPO = fileURLToPath(new URL('../../../..', import.meta.url));

describe('the review harness camera', () => {
  it('stands at the named distance from the door for every outdoor shot', () => {
    for (const shot of REVIEW_SHOTS) {
      if (shot.id === 'interior') continue;
      const range = reviewRange(door, reviewCamera(door, shot));
      expect(Math.abs(range - shot.distance) / shot.distance, shot.id).toBeLessThan(0.06);
    }
  });

  it('never stands behind the front', () => {
    for (const shot of REVIEW_SHOTS) {
      if (shot.id === 'interior') continue;
      const camera = reviewCamera(door, shot);
      expect(camera.position[2], shot.id).toBeGreaterThan(door.z);
    }
  });

  it('gets nearer with every shot', () => {
    const ranges = REVIEW_SHOTS.filter((shot) => shot.id !== 'interior').map((shot) =>
      reviewRange(door, reviewCamera(door, shot)),
    );
    expect([...ranges].sort((a, b) => b - a)).toEqual(ranges);
  });
});

describe('a blocked street frame', () => {
  const street = REVIEW_SHOTS.find((shot) => shot.id === 'street');
  it('moves to the side of the door that can see it', () => {
    if (street === undefined) throw new Error('no street shot');
    const right = reviewCamera(door, street, 1);
    /* A block standing on the right-hand camera and most of its sight line. */
    const block = {
      minX: Math.min(right.position[0], door.x + 8) - 1,
      maxX: Math.max(right.position[0], door.x + 8) + 1,
      minZ: door.z - 2,
      maxZ: door.z + 12,
    };
    expect(sightBlocked(door, right, [block])).toBeGreaterThan(0.5);
    const chosen = clearReviewCamera(door, street, [block]);
    expect(sightBlocked(door, chosen, [block])).toBe(0);
  });
});

describe('the review board', () => {
  it('names only frames that are in the repository', () => {
    for (const frames of Object.values(REVIEW_BOARD)) {
      for (const path of [frames.day, frames.dusk, frames.interior]) {
        expect(existsSync(`${REPO}/${path}`), path).toBe(true);
      }
    }
  });

  it('gives every target a file-safe tag of its own', () => {
    const tags = REVIEW_TARGETS.map((target) => target.tag);
    expect(new Set(tags).size).toBe(tags.length);
    for (const tag of tags) expect(tag).toMatch(/^[a-z0-9-]+$/);
  });

  it('shoots any registry place, listed or not', () => {
    const target = reviewTargetFor('mainland/riverside/market-row/block-g/long-room');
    expect(target.kind).toBe('district');
    expect(target.tag).toBe('long-room');
  });
});
