/** Riverside International: every seat at the gate is taken, but he has brought his own. */

import type { CharacterId } from '../../../packages/content/src/index.ts';
import type { StillActor } from '../../../apps/client/src/stills/stillStage.ts';
import { glide, sitting, type ActedShot } from '../shot.ts';

/** The gap between the gate's two front rows, where a seat might have been. */
const GAP = { x: 33.1, y: 0, z: 18.6, turn: 38 } as const;

/** Somebody in the front row, facing the glass as the seats do. */
function waiting(id: CharacterId, x: number, rest: Partial<StillActor> = {}): StillActor {
  return { id, x, z: 18.48, facing: 180, seat: 0.3, ...rest };
}

const HIM = [GAP.x, 0.75, GAP.z] as const;

export const AIRPORT: readonly ActedShot[] = [
  {
    id: 'gate',
    stage: 'acted',
    page: 'airport.html',
    query: 'view=gate&panel=off&people=1&hour=12',
    seconds: 3.5,
    at: (t) => {
      const { actor, chair } = sitting(GAP, {
        id: 'freeloader',
        clip: 'seated-phone',
        face: 'smug',
      });
      return {
        sun: { from: [200, 26], at: [33, 0.5, 18.6], power: 3, color: '#ffe2b4', reach: 12 },
        light: { fill: 1.6 },
        cam: glide(
          { pos: [36.4, 1.35, 20.2], look: [32.6, 0.85, 17.9], fov: 50 },
          { pos: [34.9, 0.95, 20.05], look: [32.9, 0.7, 18.3], fov: 46 },
          t,
          0,
          3.4,
        ),
        chair,
        cast: [
          actor,
          waiting('banker', 34.3, { clip: 'seated-listen', face: 'frustrated', look: HIM }),
          waiting('influencer', 34.9, { clip: 'seated-phone' }),
          waiting('techbro', 35.5, { clip: 'seated-doze', face: 'asleep' }),
          waiting('caretaker', 31.9, { clip: 'seated-argue', face: 'suspicious', look: HIM }),
          waiting('nurse', 31.3, { clip: 'seated-talk', face: 'giggle', look: HIM }),
          waiting('cook', 30.7, { clip: 'seated-doze', face: 'asleep' }),
        ],
      };
    },
  },
];
