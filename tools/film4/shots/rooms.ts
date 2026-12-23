/**
 * Rooms of the map with somebody in them: the market hall, the hotel, a
 * tower studio, the showroom, and two homes on Fern Close. Everybody stands
 * by the room's own plan (`interiorAt`), in its own metres.
 */

import type { StillActor } from '../../../apps/client/src/stills/stillStage.ts';
import { ease, glide, sitting, walk, type ActedShot } from '../shot.ts';

const ROW = 'mainland/riverside/market-row';

const room = (place: string, hour: number): Pick<ActedShot, 'stage' | 'page' | 'query'> => ({
  stage: 'acted',
  page: 'index.html',
  query: `play&at=place:${place}&debug=1&hour=${String(hour)}`,
});

export const ROOMS: readonly ActedShot[] = [
  {
    /* Fish in front, bread behind it, and everybody with a bag of their own. */
    id: 'market-hall',
    ...room(`${ROW}/block-b/market-hall`, 10.5),
    seconds: 4.6,
    at: (t) => {
      const late = walk(
        [
          [1, 10.4],
          [3, 11],
        ],
        0.95,
        t,
        -0.4,
      );
      const passer: StillActor = {
        id: 'musician',
        x: late.x,
        z: late.z,
        facing: late.facing,
        speed: late.speed,
        face: 'hungry',
      };
      return {
        contact: true,
        light: { fill: 0.9 },
        cam: glide(
          { pos: [9.3, 1.5, 12.2], look: [4.9, 0.95, 7.9], fov: 44 },
          { pos: [8.3, 1.35, 12.1], look: [4.8, 0.85, 8.4], fov: 42 },
          t,
          0,
          4.6,
        ),
        cast: [
          {
            id: 'server',
            x: 5.7,
            z: 7.05,
            facing: 15,
            clip: 'talk',
            face: 'cheeky',
            look: [5, 1, 9.4],
          },
          {
            id: 'nurse',
            x: 5.25,
            z: 9.4,
            facing: -20,
            clip: 'talk',
            face: 'happy',
            look: [4.4, 1, 10.4],
          },
          {
            id: 'caretaker',
            x: 4.35,
            z: 10.35,
            facing: 110,
            clip: 'listen',
            face: 'suspicious',
            look: [5.3, 1, 9.4],
          },
          {
            id: 'influencer',
            x: 7.75,
            z: 8.5,
            facing: 20,
            clip: 'phone',
            face: 'smug',
          },
          {
            id: 'meterreader',
            x: 3,
            z: 7.6,
            facing: 60,
            clip: 'hands-hips',
            face: 'hungry',
            look: [5.5, 0.9, 8.2],
          },
          passer,
        ],
      };
    },
  },
  {
    /* The Mend's desk, from the nurse's side of it: a line, and everybody in it quite well. */
    id: 'reception',
    ...room(`${ROW}/block-i/the-mend`, 11),
    seconds: 3.4,
    at: (t) => ({
      contact: true,
      light: { fill: 0.9 },
      cam: glide(
        { pos: [7.7, 1.45, 1.5], look: [4.4, 0.8, 3.2], fov: 44 },
        { pos: [7.2, 1.4, 1.5], look: [4.3, 0.8, 3.2], fov: 42 },
        t,
        0,
        3.4,
      ),
      cast: [
        {
          id: 'billpayer',
          x: 4.75,
          z: 3.05,
          facing: 135,
          clip: 'talk',
          face: 'frustrated',
          look: [5.4, 1.1, 0.95],
        },
        { id: 'influencer', x: 4.35, z: 4.15, facing: 150, clip: 'phone', face: 'deadpan' },
        {
          id: 'meterreader',
          x: 2.7,
          z: 3.9,
          facing: 100,
          clip: 'hands-hips',
          face: 'suspicious',
          look: [4.4, 1, 3.4],
        },
        {
          id: 'student',
          x: 7.5,
          z: 4.6,
          facing: 210,
          clip: 'listen',
          face: 'sleepy',
          look: [4.6, 1, 2.6],
        },
      ],
    }),
  },
  {
    /* The Gym Bro on the edge of the couch, one arm up to show the nurse where the jar got him. */
    id: 'ward',
    ...room(`${ROW}/block-i/the-mend`, 11),
    seconds: 3.4,
    at: (t) => ({
      contact: true,
      light: { fill: 0.9 },
      cam: glide(
        { pos: [11.9, 1.35, 11.5], look: [13.3, 0.95, 8.3], fov: 42 },
        { pos: [12.3, 1.3, 10.9], look: [13.3, 0.95, 8.3], fov: 40 },
        t,
        0,
        3.4,
      ),
      cast: [
        {
          id: 'gymbro',
          x: 13.82,
          z: 8.62,
          facing: -14,
          seat: 0.72,
          clip: 'seated-argue',
          face: t < 2.2 ? 'proud' : 'nervous',
          look: t < 2.2 ? [12.3, 1.2, 10.9] : [12.4, 1.05, 8.9],
        },
        {
          id: 'nurse',
          x: 12.25,
          z: 8.7,
          facing: 85,
          clip: 'hands-hips',
          face: 'deadpan',
          look: [13.8, 1.2, 8.7],
        },
      ],
    }),
  },
  {
    /* The desk, the bell nobody rings twice, and two who have just come in. */
    id: 'hotel-lobby',
    ...room(`${ROW}/block-j/the-overnight/f0`, 12),
    seconds: 4.6,
    at: (t) => ({
      contact: true,
      light: { fill: 0.9 },
      cam: glide(
        { pos: [8.4, 1.55, 6.4], look: [3.6, 0.9, 1.6], fov: 46 },
        { pos: [7.1, 1.4, 5.9], look: [3.9, 0.85, 1.7], fov: 44 },
        t,
        0,
        4.6,
      ),
      cast: [
        {
          id: 'banker',
          x: 4.75,
          z: 2.75,
          facing: 160,
          clip: 'talk',
          face: 'proud',
          look: [4.4, 0.9, 1],
        },
        {
          id: 'influencer',
          x: 6.6,
          z: 2.6,
          facing: 25,
          clip: 'phone',
          face: 'happy',
        },
        {
          id: 'student',
          x: 2.5,
          z: 3.3,
          facing: 75,
          clip: 'look-around',
          face: 'surprised',
        },
      ],
    }),
  },
  {
    /* He, the minibar, and the bill for the two of them. */
    id: 'hotel-room',
    ...room(`${ROW}/block-j/the-overnight/f9/room-904`, 12.5),
    seconds: 4,
    at: (t) => {
      const { actor, chair } = sitting(
        { x: 4.15, y: 0, z: 1.75, turn: 40 },
        {
          id: 'freeloader',
          clip: t < 2.4 ? 'seated-sip' : 'seated-listen',
          face: t < 2.4 ? 'happy' : 'guilty',
          look: t < 2.4 ? [6.2, 0.9, 2.6] : [5.7, 1.05, 2],
        },
      );
      return {
        contact: true,
        light: { fill: 1 },
        cam: glide(
          { pos: [5.6, 1.45, 5.1], look: [4.8, 0.72, 1.6], fov: 48 },
          { pos: [5.4, 1.3, 4.6], look: [4.8, 0.74, 1.6], fov: 44 },
          t,
          0,
          4,
        ),
        chair,
        food: [
          { id: 'cold-pizza', x: 4.95, y: 0.01, z: 2.45, turn: 30 },
          { id: 'noodle-bowl', x: 4.6, y: 0.01, z: 2.75 },
          { id: 'bread-loaf', x: 5.2, y: 0.57, z: 0.45, turn: 80 },
        ],
        cast: [
          actor,
          {
            id: 'server',
            x: 5.75,
            z: 1.65,
            facing: -78,
            clip: t < 1.6 ? 'hands-hips' : 'argue-point',
            face: 'frustrated',
            look: [4.2, 0.85, 1.8],
          },
        ],
      };
    },
  },
  {
    /* The Night Owl at a friend's, twelve floors up: a sofa, a laptop, and the river past the glass. */
    id: 'studio',
    ...room('mainland/riverside/tower-quay/block-a/tern-house/f12/12a', 15.4),
    seconds: 6,
    at: (t) => ({
      contact: true,
      light: { fill: 0.9 },
      cam: glide(
        { pos: [4.7, 1.55, 6.1], look: [2.5, 0.95, 1.8], fov: 58 },
        { pos: [3.5, 1.45, 5.95], look: [2.5, 0.85, 1.9], fov: 52 },
        t,
        0,
        6,
      ),
      cast: [
        {
          id: 'techbro',
          x: 3.95,
          z: 1.35,
          facing: -30,
          clip: 'sip-mug',
          face: 'happy',
        },
        {
          id: 'nightowl',
          x: 2.45,
          z: 3.35,
          facing: 25,
          clip: t < 3.4 ? 'talk' : 'cheer',
          face: 'happy',
          look: [3.6, 1.2, 5.6],
        },
      ],
    }),
  },
  {
    /* He sat in one while it turned. He would like the room to stop as well. */
    id: 'dealer',
    ...room('mainland/riverside/glasswharf/motor-row/keyturn-motors', 15.8),
    seconds: 4.6,
    at: (t) => ({
      alone: true,
      contact: true,
      light: { fill: 0.7 },
      cam: glide(
        { pos: [14.6, 1.5, 12.2], look: [10.4, 0.95, 7.6], fov: 46 },
        { pos: [13.6, 1.3, 11.2], look: [10.6, 0.85, 7.4], fov: 42 },
        t,
        0,
        4.6,
      ),
      cast: [
        {
          id: 'gymbro',
          x: 12,
          z: 8.55,
          facing: 40 + Math.sin(t * 2.4) * 9,
          clip: 'facepalm',
          face: 'nervous',
        },
        {
          id: 'banker',
          x: 9.6,
          z: 8.75,
          facing: 85,
          clip: 'laugh',
          face: 'giggle',
          look: [12, 0.9, 8.5],
        },
      ],
    }),
  },
  {
    /* Eight kitchens, sixty chairs, and he has brought a better one. */
    id: 'forkyard',
    stage: 'acted',
    page: 'index.html',
    query: 'play&at=forkyard&debug=1&hour=15.6',
    seconds: 4.8,
    lead: 2,
    at: (t) => {
      const { actor, chair } = sitting(
        { x: 14.5, y: 0, z: 12.6, turn: -62 },
        {
          id: 'freeloader',
          clip: 'seated-sip',
          face: 'smug',
          look: t < 3 ? [13.2, 0.7, 13] : [12.4, 1, 13],
        },
      );
      return {
        alone: true,
        contact: true,
        light: { fill: 0.9 },
        cam: glide(
          { pos: [14.2, 1.65, 16.6], look: [13.3, 0.85, 12.2], fov: 46 },
          { pos: [13.8, 1.45, 15.9], look: [13.3, 0.8, 12.3], fov: 42 },
          t,
          0,
          4.8,
        ),
        chair,
        food: [
          { id: 'noodle-bowl', x: 13.1, y: 0.57, z: 12.5 },
          { id: 'cold-pizza', x: 13.75, y: 0.57, z: 12.45, turn: 40 },
        ],
        cast: [
          actor,
          {
            id: 'gymbro',
            x: 12.15,
            z: 13,
            facing: 75,
            clip: 'argue-point',
            face: 'frustrated',
            look: [14.4, 0.9, 12.6],
          },
          {
            id: 'influencer',
            x: 13.05,
            z: 11.95,
            facing: 0,
            seat: 0.3,
            clip: 'seated-argue',
            face: 'surprised',
            look: [12.2, 1.1, 13],
          },
          {
            id: 'student',
            x: 13.75,
            z: 11.95,
            facing: 0,
            seat: 0.3,
            clip: 'seated-listen',
            face: 'side-eye',
            look: [14.5, 0.9, 12.7],
          },
          {
            id: 'cook',
            x: 15.5,
            z: 11.6,
            facing: -50,
            clip: 'shrug',
            face: 'deadpan',
            look: [14.4, 0.9, 12.6],
          },
        ],
      };
    },
  },
  {
    /* The Landlord looks up from his ledger. */
    id: 'number-nine',
    stage: 'acted',
    page: 'stills.html',
    query: 'set=flat&home=number-9&hour=18.6&outside=winter',
    seconds: 6.4,
    at: (t) => {
      const up = ease(t, 4, 4.5);
      return {
        contact: true,
        light: { fill: 0.9 },
        cam: glide(
          { pos: [5.7, 1.5, 7.6], look: [3.9, 0.74, 4.1], fov: 44 },
          { pos: [5.5, 1.3, 7], look: [4.2, 0.86, 4.4], fov: 42 },
          t,
          0,
          5.6,
        ),
        cast: [
          {
            id: 'landlord',
            x: 4.75,
            z: 4.95,
            facing: 170 - up * 150,
            clip: t < 4 ? 'desk-type' : 'hands-hips',
            face: t < 4.2 ? 'deadpan' : 'suspicious',
            look: t < 4 ? [4.8, 0.75, 4.1] : [5.5, 1.3, 7],
          },
        ],
      };
    },
  },
  {
    /* Six chairs, all the same, and somebody who is very proud of it. */
    id: 'number-four',
    stage: 'acted',
    page: 'stills.html',
    query: 'set=flat&home=number-4&hour=18.8&outside=winter',
    seconds: 4,
    at: (t) => ({
      contact: true,
      light: { fill: 0.9 },
      cam: glide(
        { pos: [3, 1.55, 5], look: [5.1, 0.45, 7], fov: 50 },
        { pos: [3.3, 1.4, 5.2], look: [5.4, 0.55, 7], fov: 46 },
        t,
        0,
        4,
      ),
      cast: [
        {
          id: 'shopkeeper',
          x: 6.3,
          z: 6.85,
          facing: -90,
          clip: t < 2 ? 'wipe-counter' : 'hands-hips',
          face: 'proud',
          look: t < 2 ? [5.4, 0.8, 6.8] : [3.3, 1.2, 5.6],
        },
      ],
    }),
  },
];
