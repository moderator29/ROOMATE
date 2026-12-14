import { describe, expect, it } from 'vitest';
import { CROWD } from '@roomate/content';
import { assignPosts, stationArrival, waitArrival, type CrowdPost } from './posts.js';
import type { CrowdGround, CrowdStation } from './ground.js';

/** One straight pavement along +X with a stall on it. */
const stall: CrowdStation = {
  id: 'stall-a',
  kind: 'market',
  x: 20,
  z: 0,
  facing: 0,
  way: 0,
  at: 1,
};
const ground: CrowdGround = {
  ways: [
    {
      id: 'row',
      points: [
        { x: 0, z: 0 },
        { x: 20, z: 0 },
        { x: 40, z: 0 },
      ],
    },
  ],
  stations: [stall],
};
const at = (id: string) => stationArrival(ground, id, stall, 'market');

describe('posts', () => {
  it('strings people along the frontage, never on the door, a step apart', () => {
    const { posts } = assignPosts([at('a'), at('b'), at('c')], {});
    const spots = ['a', 'b', 'c'].map((id) => posts[id]);
    for (const spot of spots) {
      expect(spot?.z).toBeCloseTo(0, 6);
      expect(Math.abs((spot?.x ?? 20) - 20)).toBeGreaterThan(1);
    }
    expect(Math.abs((spots[0]?.x ?? 0) - (spots[1]?.x ?? 0))).toBeCloseTo(
      CROWD.posts.spacingMetres,
      6,
    );
  });

  it('sends everybody past the cap inside', () => {
    const cap = CROWD.posts.capacity.market;
    const crowd = Array.from({ length: cap + 3 }, (_, i) => at(`p${i}`));
    const { posts, inside } = assignPosts(crowd, {});
    expect(Object.keys(posts)).toHaveLength(cap);
    expect(inside.size).toBe(3);
  });

  it('never moves somebody already there for somebody arriving', () => {
    const held: Record<string, CrowdPost> = {
      late: { stationId: 'stall-a', slot: 0, x: 18.6, z: 0 },
    };
    const { posts } = assignPosts([at('early'), at('late')], held);
    expect(posts.late).toEqual(held.late);
    expect(posts.early?.slot).toBe(1);
  });

  it('lines kerb waiters up back along the way they came', () => {
    const heading = Math.PI / 2; // walking towards +X
    const wait = (id: string) => waitArrival(ground, id, 10, 5, heading, 'crossing');
    const { posts } = assignPosts([wait('a'), wait('b'), wait('c')], {});
    expect(posts.a?.x).toBeCloseTo(10, 6);
    expect(posts.b?.x).toBeCloseTo(10 - CROWD.posts.waitSpacingMetres, 6);
    expect(posts.c?.x).toBeCloseTo(10 - 2 * CROWD.posts.waitSpacingMetres, 6);
  });

  it('is the same street every time', () => {
    const crowd = Array.from({ length: 9 }, (_, i) => at(`p${i}`));
    expect(assignPosts(crowd, {})).toEqual(assignPosts(crowd, {}));
  });
});
