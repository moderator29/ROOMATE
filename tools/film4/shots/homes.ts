/** Fern Close from the air: trees, drives, and one red dot going up a path. */

import type { StillActor } from '../../../apps/client/src/stills/stillStage.ts';
import { glide, onHead, walk, type ActedShot } from '../shot.ts';

export const HOMES: readonly ActedShot[] = [
  {
    id: 'lane',
    stage: 'acted',
    page: 'homes.html',
    query: 'lane=fern-close&view=drone&hour=15&tier=high',
    seconds: 3,
    at: (t) => {
      const s = walk(
        [
          [-4, 6.5],
          [0.4, 5.6],
          [0.6, 0],
        ],
        1.5,
        t,
      );
      const him: StillActor = {
        id: 'freeloader',
        x: s.x,
        y: 0.12,
        z: s.z,
        facing: s.facing,
        speed: s.speed,
      };
      return {
        outdoor: true,
        cam: glide(
          { pos: [-26, 19, 27], look: [0, 0, -4], fov: 46 },
          { pos: [-13, 9, 17], look: [0.6, 0.6, 1], fov: 42 },
          t,
          0,
          3,
        ),
        chair: onHead(him),
        cast: [him],
      };
    },
  },
];
