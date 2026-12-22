import { describe, expect, it } from 'vitest';
import { LOOP_ROUTE } from '@roomate/content';
import { flagsOf, panelFaces, postsOf } from './kerbPosts.ts';

const { stops } = LOOP_ROUTE;

describe('the stops’ posts', () => {
  it('are one shape for every stop, a post standing at each kerb', () => {
    for (const geometry of [postsOf(stops), flagsOf(stops)]) {
      const at = geometry.getAttribute('position');
      for (const stop of stops) {
        const near = Array.from({ length: at.count }, (_, i) =>
          Math.hypot(at.getX(i) - stop.x, at.getZ(i) - stop.z),
        ).filter((away) => away < 1);
        expect(near.length, stop.id).toBe(at.count / stops.length);
      }
    }
  });

  it('are read from both sides of the panel, one shape for the two', () => {
    const facing = panelFaces().getAttribute('normal');
    const sides = new Set(
      Array.from({ length: facing.count }, (_, i) => Math.round(facing.getX(i))),
    );
    expect([...sides].sort()).toEqual([-1, 1]);
  });
});
