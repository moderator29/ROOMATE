/** The station's name boards keep out of the picture between the lens and him on the platform. */

import { describe, expect, it } from 'vitest';
import { TRAIN_RIDE, TRAIN_RIDE_SHOTS } from '@roomate/content';
import { NAME_POSTS } from './StationNames.tsx';

/** Half a raccoon and half a post, metres. */
const CLEAR_M = 0.45;

const { wait, out, onward } = TRAIN_RIDE.places;
const VIEWS = [
  { name: 'waiting', eye: TRAIN_RIDE_SHOTS.platform.eye, him: wait },
  { name: 'at the door', eye: TRAIN_RIDE_SHOTS.door.eye, him: wait },
  { name: 'stepping out', eye: TRAIN_RIDE_SHOTS.out.eye, him: out },
  { name: 'walking on', eye: TRAIN_RIDE_SHOTS.out.eye, him: onward },
] as const;

describe('the name boards on the platform', () => {
  it.each(VIEWS)('leave him clear $name', ({ eye, him }) => {
    const [ex, , ez] = eye;
    const [dx, dz] = [him[0] - ex, him[1] - ez];
    const along = dx * dx + dz * dz;
    const inTheWay = NAME_POSTS.filter((post) => {
      const t = Math.min(1, Math.max(0, ((post.x - ex) * dx + (post.z - ez) * dz) / along));
      return Math.hypot(post.x - ex - dx * t, post.z - ez - dz * t) < CLEAR_M;
    });
    expect(inTheWay).toEqual([]);
  });
});
