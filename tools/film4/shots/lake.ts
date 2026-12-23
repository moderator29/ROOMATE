/** The Green in winter: the ducks queue for the one hole in the ice, and he queues behind them. */

import type { StillActor } from '../../../apps/client/src/stills/stillStage.ts';
import { ease, glide, onHead, sitting, walk, type ActedShot } from '../shot.ts';

const PAGE = {
  page: 'districts.html',
  query: 'district=green&panel=off&hour=14&minute=40',
} as const;

/** The jetty's boards from the deck to its end, and their height. */
const JETTY = {
  from: [12.08, 15.4],
  to: [12.4, 20.1],
  y: 0.29,
} as const;
/** The Damp Biscuit's floor, and a place at the counter between the customer and the menu. */
const COUNTER = { x: 14.55, z: 2.05, y: 0.42, turn: 130 } as const;

/** The end of the ducks' queue, a place behind the last of them, and the floor there. */
const END = { x: 46.9, z: 44.95, y: 2.9, turn: -135 } as const;

export const LAKE: readonly ActedShot[] = [
  {
    /* Over the ice to the Damp Biscuit, and the bathtubs out sailing round it. */
    id: 'green-above',
    stage: 'acted',
    page: 'districts.html',
    query: 'district=green&panel=off&hour=15&minute=20',
    seconds: 4.8,
    lead: 4,
    at: (t) => ({
      outdoor: true,
      cam: glide(
        { pos: [37, 9.5, 46], look: [7, 1, 0], fov: 46 },
        { pos: [27, 5.6, 36.5], look: [7, 1.2, 1], fov: 44 },
        t,
        -0.6,
        5.4,
      ),
      cast: [],
    }),
  },
  {
    id: 'tub',
    stage: 'acted',
    ...PAGE,
    seconds: 3.5,
    /* From where he and the tub come out past the sign side by side. */
    cut: [0.9, 3.5],
    at: (t) => {
      const s = walk([JETTY.from, JETTY.to], 1.3, t);
      const him: StillActor = {
        id: 'freeloader',
        x: s.x,
        y: JETTY.y,
        z: s.z,
        facing: s.facing,
        speed: s.speed,
        face: 'cheeky',
      };
      return {
        outdoor: true,
        cam: glide(
          { pos: [16.9, 0, 25.6], look: [12.5, 1.2, 17.4], fov: 42 },
          { pos: [14.6, 0.25, 23.2], look: [12.3, 1.2, 19.2], fov: 42 },
          t,
          0,
          3.5,
        ),
        chair: onHead(him),
        cast: [him],
      };
    },
  },
  {
    id: 'queue',
    stage: 'acted',
    ...PAGE,
    seconds: 4,
    at: (t) => {
      const round = ease(t, 2.7, 3.2);
      const { actor, chair } = sitting(END, {
        id: 'freeloader',
        clip: 'seated-phone',
        face: t < 2.9 ? 'deadpan' : 'side-eye',
        look: [END.x - 2 + round * 1.2, END.y + 0.5 + round * 0.4, END.z - 2 + round * 2.6],
      });
      return {
        outdoor: true,
        cam: glide(
          { pos: [40.2, 1.85, 39.5], look: [38, 1.25, 35], fov: 44 },
          { pos: [47.2, 3.95, 48.3], look: [44.6, 3.05, 42.5], fov: 44 },
          t,
          0.1,
          2.6,
        ),
        chair,
        cast: [
          actor,
          {
            id: 'caretaker',
            x: 44.95,
            y: 2.66,
            z: 41.7,
            facing: 31,
            clip: 'hands-hips',
            face: 'suspicious',
            look: [END.x, END.y + 0.5, END.z],
          },
        ],
      };
    },
  },
  {
    id: 'biscuit',
    stage: 'acted',
    ...PAGE,
    seconds: 3.5,
    at: (t) => {
      const { actor, chair } = sitting(COUNTER, {
        id: 'freeloader',
        clip: t < 1.2 ? null : 'sip-mug',
        face: t < 1.2 ? 'hungry' : 'love-struck',
        look: [14.99, 1.6, 0.21],
      });
      return {
        cam: glide(
          { pos: [16.7, 1.75, 3.3], look: [14.6, 1.08, 1.8], fov: 50 },
          { pos: [16.45, 1.6, 3.15], look: [14.75, 1.05, 1.9], fov: 45 },
          t,
          0,
          3.5,
        ),
        chair,
        cast: [actor],
      };
    },
  },
];
