/** Market Row: a chair going along the street above the ploughed snow, all by itself. Then him. */

import type { StillActor } from '../../../apps/client/src/stills/stillStage.ts';
import { crane, glide, onHead, sitting, walk, type ActedShot } from '../shot.ts';

/** The pavement outside the shops, and its height. */
const PAVEMENT = { z: 18.35, y: 0.14 } as const;

const NIGHT = {
  page: 'index.html',
  query: 'play&at=home-kerb&debug=1&hour=23.8&weather=bright',
} as const;

/** The street's winter air is milky: real darks again, evenly over the whole frame. */
const GRADE = { curve: '0/0 0.22/0.05 0.6/0.52 0.9/0.93 1/1', saturation: 1.18 } as const;

export const ROW: readonly ActedShot[] = [
  {
    id: 'ridge',
    stage: 'acted',
    grade: GRADE,
    page: 'index.html',
    query: 'play&at=home-kerb&debug=1&hour=9.6&weather=bright',
    seconds: 4.5,
    at: (t) => {
      const s = walk(
        [
          [-35.2, PAVEMENT.z],
          [-22, PAVEMENT.z],
        ],
        1.1,
        t,
        -0.6,
      );
      const him: StillActor = {
        id: 'freeloader',
        x: s.x,
        y: PAVEMENT.y,
        z: s.z,
        facing: s.facing,
        speed: s.speed,
        face: 'cheeky',
      };
      const seen = [s.x, 1.75, s.z] as const;
      return {
        outdoor: true,
        /* Whoever happens to pass that day stands in the lens as often as not. */
        alone: true,
        without: ['street-traffic'],
        light: { haze: 0.0015, fill: 0, room: 0.55 },
        sun: {
          from: [58, 24],
          at: [-29, 0.5, 20],
          power: 3.2,
          color: '#ffc890',
          reach: 14,
          shadow: false,
        },
        /* Over the snow and down on its other side: first only the chair, then all of him. */
        cam: crane(
          { pos: [s.x + 3.6, 0.85, 26.4], look: [s.x, 1.85, 18.4], fov: 20 },
          [s.x + 3.8, 3.4, 23],
          { pos: [s.x + 3.3, 1.5, 20.9], look: [s.x + 0.15, 1.02, 18.3], fov: 42 },
          t,
          1.1,
          3.1,
        ),
        banks: [
          { x: -30.4, y: 0, z: 22.6, width: 15, depth: 1.7, height: 1.2, round: 0.5, seed: 4 },
        ],
        chair: onHead(him),
        cast: [
          him,
          {
            id: 'shopkeeper',
            x: -30.5,
            y: PAVEMENT.y,
            z: 17.55,
            facing: 25,
            face: 'surprised',
            look: seen,
          },
          {
            id: 'nurse',
            x: -28.4,
            y: PAVEMENT.y,
            z: 17.55,
            facing: -15,
            face: t < 2.6 ? 'gasp' : 'giggle',
            look: seen,
          },
        ],
      };
    },
  },
  {
    /* The Late Shelf would like a word about his tab. He has brought a seat for it. */
    id: 'corner-shop',
    stage: 'acted',
    grade: GRADE,
    page: 'index.html',
    query: 'play&at=home-kerb&debug=1&hour=10.8&weather=bright',
    seconds: 5.4,
    at: (t) => {
      const { actor, chair } = sitting(
        { x: -31.5, y: PAVEMENT.y, z: 18.3, turn: 55 },
        {
          id: 'freeloader',
          clip: t < 3.6 ? 'seated-sip' : 'seated-listen',
          face: t < 3.6 ? 'happy' : 'side-eye',
          look: t < 3.6 ? [-28.6, 1, 19.4] : [-30.1, 1.05, 17.9],
        },
      );
      const him = [-31.4, 0.95, 18.35] as const;
      return {
        outdoor: true,
        alone: true,
        without: ['street-traffic'],
        light: { haze: 0.0015, fill: 0.6, room: 0.6 },
        sun: {
          from: [58, 24],
          at: [-30, 0.5, 18.4],
          power: 3,
          color: '#ffc890',
          reach: 12,
          shadow: false,
        },
        cam: glide(
          { pos: [-29.6, 1.35, 22], look: [-30.4, 0.95, 18], fov: 46 },
          { pos: [-29.8, 1.2, 21.3], look: [-30.6, 0.88, 18], fov: 42 },
          t,
          0,
          5.4,
        ),
        chair,
        cast: [
          actor,
          {
            id: 'shopkeeper',
            x: -30.1,
            y: PAVEMENT.y,
            z: 17.75,
            facing: -65,
            clip: t < 3 ? 'argue-point' : 'hands-hips',
            face: 'frustrated',
            look: him,
          },
          /* The queue behind the tab, which is long, as is the queue. */
          {
            id: 'student',
            x: -29,
            y: PAVEMENT.y,
            z: 17.7,
            facing: -70,
            clip: 'phone',
            face: 'deadpan',
          },
          {
            id: 'caretaker',
            x: -28.1,
            y: PAVEMENT.y,
            z: 17.75,
            facing: -60,
            clip: 'eye-roll',
            face: 'suspicious',
            look: him,
          },
        ],
      };
    },
  },
  {
    /* The street the film began on, asleep: one red chair going home. */
    id: 'row-night',
    stage: 'acted',
    grade: { curve: '0/0 0.1/0.13 0.4/0.52 0.8/0.9 1/1', saturation: 1.1 },
    ...NIGHT,
    seconds: 3,
    at: (t) => {
      const s = walk(
        [
          [-31.5, PAVEMENT.z],
          [-24, PAVEMENT.z],
        ],
        1.2,
        t,
        -0.5,
      );
      const him: StillActor = {
        id: 'freeloader',
        x: s.x,
        y: PAVEMENT.y,
        z: s.z,
        facing: s.facing,
        speed: s.speed,
        face: 'sleepy',
      };
      return {
        outdoor: true,
        without: ['street-traffic'],
        cam: glide(
          { pos: [-24.6, 2.4, 24.6], look: [-29.3, 1.3, 18.4], fov: 46 },
          { pos: [-23.9, 1.6, 22.9], look: [-27.6, 1, 18.4], fov: 42 },
          t,
          0,
          3,
        ),
        chair: onHead(him),
        cast: [him],
      };
    },
  },
  {
    /* Fairlight Square before noon: the Night Owl with a mug, up early or up late, and the club behind him. */
    id: 'square',
    stage: 'acted',
    grade: GRADE,
    page: 'index.html',
    query: 'play&at=square&debug=1&hour=9.8&weather=bright',
    seconds: 4.6,
    at: (t) => {
      const s = walk(
        [
          [-94.4, -5.6],
          [-88, -5.2],
        ],
        1.05,
        t,
        -0.8,
      );
      return {
        outdoor: true,
        light: { haze: 0.0015, fill: 0.4 },
        cam: glide(
          { pos: [-93.4, 1.75, 5.2], look: [-89, 1.35, -8], fov: 46 },
          { pos: [-92.7, 1.5, 3.7], look: [-89, 1.25, -8], fov: 44 },
          t,
          0,
          4.6,
        ),
        cast: [
          {
            id: 'nightowl',
            x: -91.05,
            z: 0.35,
            facing: -24,
            clip: 'sip-mug',
            face: 'smug',
            look: [-92.9, 1.4, 4],
          },
          {
            id: 'techbro',
            x: -92.7,
            z: -3.1,
            facing: 80,
            clip: 'talk',
            face: 'happy',
            look: [-91.6, 1, -3],
          },
          {
            id: 'shopkeeper',
            x: -91.7,
            z: -3,
            facing: -85,
            clip: 'laugh',
            face: 'happy',
            look: [-92.7, 1, -3.1],
          },
          {
            id: 'rider',
            x: s.x,
            z: s.z,
            facing: s.facing,
            speed: s.speed,
            face: 'cheeky',
          },
        ],
      };
    },
  },
];
