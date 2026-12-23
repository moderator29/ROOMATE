/** Riverside International: every seat at the gate is taken, but he has brought his own. */

import type { CharacterId } from '../../../packages/content/src/index.ts';
import type { StillActor } from '../../../apps/client/src/stills/stillStage.ts';
import { ease, glide, sitting, type ActedShot } from '../shot.ts';

/** The gap between the gate's two front rows, where a seat might have been: his faces the glass as theirs do. */
const GAP = { x: 33.1, y: 0, z: 18.6, turn: 180 } as const;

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
      const round = ease(t, 1.5, 2);
      const { actor, chair } = sitting(GAP, {
        id: 'freeloader',
        clip: 'seated-phone',
        face: 'smug',
        look: [GAP.x + round * 2, 0.85 + round * 0.1, GAP.z - 3 + round * 3.2],
      });
      return {
        alone: true,
        sun: { from: [200, 26], at: [33, 0.5, 18.6], power: 3, color: '#ffe2b4', reach: 12 },
        light: { fill: 1.6 },
        cam: glide(
          { pos: [33.5, 1.6, 20.75], look: [33.1, 0.85, 17.6], fov: 48 },
          { pos: [33.35, 1.2, 20.2], look: [33.05, 0.72, 18.2], fov: 46 },
          t,
          0,
          3.4,
        ),
        chair,
        cast: [
          actor,
          waiting('banker', 34.3, { clip: 'seated-listen', face: 'frustrated', look: HIM }),
          /* Between them and the glass, the one face that is turned to us, and to the chair. */
          {
            id: 'influencer',
            x: 33.95,
            z: 16.75,
            facing: -25,
            clip: t < 1.2 ? 'listen' : 'laugh',
            face: t < 1.2 ? 'surprised' : 'giggle',
            look: [GAP.x, 0.6, GAP.z],
          },
          waiting('techbro', 35.5, { clip: 'seated-doze', face: 'asleep' }),
          waiting('caretaker', 31.9, { clip: 'seated-argue', face: 'suspicious', look: HIM }),
          waiting('nurse', 31.3, { clip: 'seated-talk', face: 'giggle', look: HIM }),
          waiting('cook', 30.7, { clip: 'seated-doze', face: 'asleep' }),
        ],
      };
    },
  },
];
